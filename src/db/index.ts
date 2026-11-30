import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { withDbRetry } from './errors.ts';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

function extractSqlText(queryTextOrConfig: unknown): string {
  if (typeof queryTextOrConfig === 'string') return queryTextOrConfig;
  if (
    queryTextOrConfig &&
    typeof queryTextOrConfig === 'object' &&
    'text' in queryTextOrConfig &&
    typeof (queryTextOrConfig as { text?: unknown }).text === 'string'
  ) {
    return (queryTextOrConfig as { text: string }).text;
  }
  return '';
}

function isSafeRetryableReadQuery(sqlText: string): boolean {
  const normalized = sqlText.trim().toLowerCase();
  if (!normalized) return false;
  if (normalized.startsWith('select ')) {
    return !/\bfor\s+(?:no\s+key\s+)?(?:update|share)\b/i.test(normalized);
  }
  if (normalized.startsWith('with ')) {
    return !/\b(?:insert\s+into|delete\s+from|update\s+["\w]+\s+set|for\s+(?:no\s+key\s+)?(?:update|share))\b/i.test(
      normalized,
    );
  }
  return false;
}

function attachTransientPoolRetries(pool: Pool): void {
  const marker = '__transientRetryWrapped';
  const tagged = pool as unknown as Record<string, unknown>;
  if (tagged[marker]) return;
  tagged[marker] = true;

  const originalQuery = pool.query.bind(pool) as (...args: unknown[]) => unknown;
  const originalConnect = pool.connect.bind(pool) as (...args: unknown[]) => unknown;

  tagged.query = (...args: unknown[]) => {
    const lastArg = args[args.length - 1];
    if (typeof lastArg === 'function') {
      return originalQuery(...args);
    }
    const sqlText = extractSqlText(args[0]);
    if (!isSafeRetryableReadQuery(sqlText)) {
      return originalQuery(...args);
    }
    return withDbRetry(() => originalQuery(...args) as Promise<unknown>);
  };

  tagged.connect = (...args: unknown[]) => {
    const lastArg = args[args.length - 1];
    if (typeof lastArg === 'function') {
      return originalConnect(...args);
    }
    return withDbRetry(() => originalConnect(...args) as Promise<unknown>);
  };
}

export const createPool = () => {
  if (!global._postgresPool) {
    const sqlHost = process.env.SQL_HOST;
    const isUnixSocket = Boolean(sqlHost && sqlHost.startsWith('/'));

    global._postgresPool = new Pool({
      host: sqlHost,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 10,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 15000,
      ...(isUnixSocket
        ? {}
        : {
            keepAlive: true,
            keepAliveInitialDelayMillis: 10000,
          }),
    });

    // Prevent unhandled pool-level errors from crashing the application
    global._postgresPool.on('error', (err: Error & { code?: string }) => {
      const msg = err?.message || '';
      const code = err?.code || '';
      const isExpectedIdleDisconnect =
        msg.includes('Connection terminated') ||
        msg.includes('Client has encountered a connection error') ||
        msg.includes('server closed the connection unexpectedly') ||
        msg.includes('timeout exceeded when trying to connect') ||
        msg.includes('broken pipe') ||
        msg.includes('.s.PGSQL.') ||
        code === 'ENOENT' ||
        code === 'ECONNREFUSED' ||
        code === 'ECONNRESET' ||
        code === 'EPIPE' ||
        code === 'ETIMEDOUT' ||
        code === 'EAI_AGAIN' ||
        code === 'ENOTFOUND' ||
        code === '53300' ||
        code === '57P01' ||
        code === '57P02' ||
        code === '57P03' ||
        code === '57P04' ||
        code === '08000' ||
        code === '08001' ||
        code === '08003' ||
        code === '08004' ||
        code === '08006';

      if (isExpectedIdleDisconnect) {
        // pg.Pool automatically evicts the dead idle client and opens a fresh one on next query
        return;
      }

      console.error('SQL pool error:', msg || 'Unknown error');
    });
  }

  attachTransientPoolRetries(global._postgresPool);
  return global._postgresPool;
};

type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;

function createMockDrizzleDb(): DrizzleDb {
  console.warn('[AI Studio] Database not connected — using mock');

  const tables = new Map<unknown, Array<Record<string, unknown>>>();
  let autoSeq = 1;

  const getRows = (table: unknown): Array<Record<string, unknown>> => {
    let rows = tables.get(table);
    if (!rows) {
      rows = [];
      tables.set(table, rows);
    }
    return rows;
  };

  const buildColNameMap = (table: unknown): Map<string, string> => {
    const map = new Map<string, string>();
    if (table && typeof table === 'object') {
      for (const [jsProp, col] of Object.entries(table as Record<string, unknown>)) {
        if (col && typeof col === 'object' && 'name' in col) {
          const sqlName = (col as { name?: unknown }).name;
          if (typeof sqlName === 'string') {
            map.set(sqlName, jsProp);
          }
        }
      }
    }
    return map;
  };

  const matchesWhere = (
    row: Record<string, unknown>,
    cond: unknown,
    colMap: Map<string, string>,
  ): boolean => {
    if (!cond || typeof cond !== 'object') return true;
    try {
      const chunks = (cond as { queryChunks?: unknown[] }).queryChunks;
      if (!Array.isArray(chunks) || chunks.length === 0) return true;

      // Compound SQL (and / or)
      const nestedSql = chunks.filter(
        (c) => c && typeof c === 'object' && 'queryChunks' in c,
      );
      if (nestedSql.length > 0 && !chunks.some((c) => c && typeof c === 'object' && 'name' in c)) {
        const joinText = chunks
          .map((c) => {
            if (c && typeof c === 'object' && 'value' in c && Array.isArray((c as { value?: unknown }).value)) {
              return ((c as { value: string[] }).value || []).join('');
            }
            return '';
          })
          .join(' ')
          .toLowerCase();
        if (joinText.includes(' or ')) {
          return nestedSql.some((sub) => matchesWhere(row, sub, colMap));
        }
        return nestedSql.every((sub) => matchesWhere(row, sub, colMap));
      }

      // Simple column predicate: [StringChunk, Column, StringChunk(' = ' | ' in ' | ...), Param, ...]
      const colChunk = chunks.find(
        (c) => c && typeof c === 'object' && 'name' in c && typeof (c as { name?: unknown }).name === 'string',
      ) as { name: string } | undefined;
      if (!colChunk) return true;

      const jsKey = colMap.get(colChunk.name) ?? colChunk.name;
      const opText = chunks
        .filter((c) => c && typeof c === 'object' && 'value' in c && Array.isArray((c as { value?: unknown }).value))
        .map((c) => ((c as { value: string[] }).value || []).join(''))
        .join('')
        .toLowerCase();
      const paramChunk = chunks.find(
        (c) =>
          c &&
          typeof c === 'object' &&
          'value' in c &&
          !Array.isArray((c as { value?: unknown }).value),
      ) as { value?: unknown } | undefined;

      const rowVal = row[jsKey];
      if (opText.includes('is null')) {
        return rowVal === null || rowVal === undefined;
      }
      if (opText.includes('is not null')) {
        return rowVal !== null && rowVal !== undefined;
      }
      if (opText.includes(' in ')) {
        const arr = Array.isArray(paramChunk?.value) ? paramChunk.value : [];
        return arr.includes(rowVal);
      }
      if (opText.includes('!=') || opText.includes('<>')) {
        if (!paramChunk) {
          const literalMatch = opText.match(/(?:!=|<>)\s*'([^']*)'/);
          if (literalMatch) {
            return rowVal !== literalMatch[1];
          }
        }
        return rowVal !== paramChunk?.value;
      }
      if (opText.includes('=')) {
        return rowVal === paramChunk?.value;
      }
      return true;
    } catch {
      return false;
    }
  };

  const normalizeRow = (
    table: unknown,
    raw: Record<string, unknown>,
  ): Record<string, unknown> => {
    const now = new Date();
    const row: Record<string, unknown> = { ...raw };
    if (table && typeof table === 'object') {
      for (const [jsProp, col] of Object.entries(table as Record<string, unknown>)) {
        if (!col || typeof col !== 'object') continue;
        if (row[jsProp] === undefined) {
          const typedCol = col as {
            hasDefault?: boolean;
            default?: unknown;
            dataType?: string;
            columnType?: string;
          };
          const def = typedCol.default;
          const isSqlDefault =
            def !== null && typeof def === 'object' && 'queryChunks' in def;
          if (typedCol.columnType === 'PgSerial' && jsProp === 'id') {
            row[jsProp] = autoSeq++;
          } else if (
            jsProp === 'createdAt' ||
            jsProp === 'updatedAt' ||
            (typedCol.dataType === 'date' && isSqlDefault)
          ) {
            row[jsProp] = now;
          } else if (def !== undefined && !isSqlDefault) {
            row[jsProp] = def;
          }
        }
      }
    }
    return row;
  };

  const makeThenable = <T,>(exec: () => Promise<T>) => {
    const chain: Record<string, unknown> = {
      then(onFulfilled?: (v: T) => unknown, onRejected?: (e: unknown) => unknown) {
        return exec().then(onFulfilled, onRejected);
      },
      catch(onRejected?: (e: unknown) => unknown) {
        return exec().catch(onRejected);
      },
      finally(onFinally?: () => void) {
        return exec().finally(onFinally);
      },
    };
    return chain;
  };

  const mockDb = {
    select(fields?: Record<string, unknown>) {
      let targetTable: unknown = null;
      const joins: Array<{
        type: 'inner' | 'left';
        table: unknown;
        cond: unknown;
      }> = [];
      let whereCond: unknown = null;
      let limitVal: number | null = null;
      let offsetVal = 0;

      const extractJoinColumns = (
        cond: unknown,
      ): Array<{ name: string; table: unknown }> => {
        if (!cond || typeof cond !== 'object') return [];
        const chunks = (cond as { queryChunks?: unknown[] }).queryChunks;
        if (!Array.isArray(chunks)) return [];
        const cols: Array<{ name: string; table: unknown }> = [];
        for (const c of chunks) {
          if (
            c &&
            typeof c === 'object' &&
            'name' in c &&
            'table' in c &&
            typeof (c as { name?: unknown }).name === 'string'
          ) {
            cols.push(c as { name: string; table: unknown });
          }
        }
        return cols;
      };

      const builder = makeThenable(async () => {
        if (!targetTable) return [];
        const colMap = buildColNameMap(targetTable);
        let baseRows = getRows(targetTable).filter((r) =>
          matchesWhere(r, whereCond, colMap),
        );

        const joinedRecords: Array<{
          base: Record<string, unknown>;
          byTable: Map<unknown, Record<string, unknown> | null>;
        }> = [];

        for (const r of baseRows) {
          const byTable = new Map<unknown, Record<string, unknown> | null>();
          byTable.set(targetTable, r);
          let keep = true;

          for (const j of joins) {
            const jRows = getRows(j.table);
            const jColMap = buildColNameMap(j.table);
            const cols = extractJoinColumns(j.cond);
            let matched: Record<string, unknown> | null = null;

            if (cols.length >= 2) {
              const jCol = cols.find((c) => c.table === j.table);
              const otherCol = cols.find((c) => c.table !== j.table);
              if (jCol && otherCol) {
                const otherRow = byTable.get(otherCol.table);
                const otherMap = buildColNameMap(otherCol.table);
                const otherKey = otherMap.get(otherCol.name) ?? otherCol.name;
                const jKey = jColMap.get(jCol.name) ?? jCol.name;
                const targetVal = otherRow?.[otherKey];
                matched = jRows.find((jr) => jr[jKey] === targetVal) ?? null;
              }
            }

            if (!matched && j.type === 'inner') {
              keep = false;
              break;
            }
            byTable.set(j.table, matched);
          }

          if (keep) {
            joinedRecords.push({ base: r, byTable });
          }
        }

        let sliced = joinedRecords;
        if (offsetVal > 0) sliced = sliced.slice(offsetVal);
        if (limitVal !== null) sliced = sliced.slice(0, limitVal);

        if (fields && typeof fields === 'object') {
          const keys = Object.keys(fields);
          if (
            keys.length === 1 &&
            keys[0] === 'count' &&
            fields.count &&
            typeof fields.count === 'object' &&
            'queryChunks' in (fields.count as Record<string, unknown>)
          ) {
            return [{ count: sliced.length }];
          }
          return sliced.map(({ base, byTable }) => {
            const out: Record<string, unknown> = {};
            for (const k of keys) {
              const fieldSpec = fields[k];
              if (fieldSpec && typeof fieldSpec === 'object') {
                if (byTable.has(fieldSpec)) {
                  const tblRow = byTable.get(fieldSpec);
                  out[k] = tblRow ? { ...tblRow } : null;
                  continue;
                }
                if (
                  'name' in fieldSpec &&
                  'table' in fieldSpec &&
                  typeof (fieldSpec as { name?: unknown }).name === 'string'
                ) {
                  const colSpec = fieldSpec as { name: string; table: unknown };
                  const tblRow = byTable.get(colSpec.table) ?? base;
                  const tblMap = buildColNameMap(colSpec.table);
                  const jsProp = tblMap.get(colSpec.name) ?? colSpec.name;
                  out[k] = tblRow ? tblRow[jsProp] : undefined;
                  continue;
                }
              }
              out[k] = base[k];
            }
            return out;
          });
        }
        return sliced.map(({ base }) => ({ ...base }));
      });

      Object.assign(builder, {
        from(table: unknown) {
          targetTable = table;
          return builder;
        },
        where(cond: unknown) {
          whereCond = cond;
          return builder;
        },
        orderBy() {
          return builder;
        },
        limit(n: number) {
          limitVal = n;
          return builder;
        },
        offset(n: number) {
          offsetVal = n;
          return builder;
        },
        for() {
          return builder;
        },
        innerJoin(table: unknown, cond: unknown) {
          joins.push({ type: 'inner', table, cond });
          return builder;
        },
        leftJoin(table: unknown, cond: unknown) {
          joins.push({ type: 'left', table, cond });
          return builder;
        },
        groupBy() {
          return builder;
        },
      });
      return builder;
    },

    selectDistinct(fields?: Record<string, unknown>) {
      return mockDb.select(fields);
    },

    insert(table: unknown) {
      let pendingValues: Array<Record<string, unknown>> = [];
      let conflictMode: 'none' | 'nothing' | 'update' = 'none';
      let conflictSet: Record<string, unknown> | null = null;
      let conflictTargetKey: string | null = null;

      const execInsert = async () => {
        const rows = getRows(table);
        const colMap = buildColNameMap(table);
        const result: Array<Record<string, unknown>> = [];

        for (const raw of pendingValues) {
          const normalized = normalizeRow(table, raw);
          const pkKey =
            conflictTargetKey ??
            ('uid' in normalized
              ? 'uid'
              : 'id' in normalized
                ? 'id'
                : 'referenceId' in normalized
                  ? 'referenceId'
                  : null);
          const existingIdx =
            pkKey && normalized[pkKey] !== undefined
              ? rows.findIndex((r) => r[pkKey] === normalized[pkKey])
              : -1;

          if (existingIdx >= 0) {
            if (conflictMode === 'nothing') {
              continue;
            }
            if (conflictMode === 'update' && conflictSet) {
              rows[existingIdx] = { ...rows[existingIdx], ...conflictSet };
              result.push({ ...rows[existingIdx] });
              continue;
            }
            if (conflictMode === 'none') {
              const targetProp =
                pkKey ? (colMap.get(pkKey) ?? pkKey) : null;
              if (targetProp && rows[existingIdx][targetProp] !== undefined) {
                rows[existingIdx] = normalized;
                result.push({ ...normalized });
                continue;
              }
            }
          }

          rows.push(normalized);
          result.push({ ...normalized });
        }
        return result;
      };

      const builder = makeThenable(execInsert);
      Object.assign(builder, {
        values(vals: Record<string, unknown> | Array<Record<string, unknown>>) {
          pendingValues = Array.isArray(vals) ? vals : [vals];
          return builder;
        },
        onConflictDoNothing(opts?: { target?: { name?: string } }) {
          conflictMode = 'nothing';
          conflictTargetKey = opts?.target?.name ?? null;
          return builder;
        },
        onConflictDoUpdate(opts?: {
          target?: { name?: string };
          set?: Record<string, unknown>;
        }) {
          conflictMode = 'update';
          conflictTargetKey = opts?.target?.name ?? null;
          conflictSet = opts?.set ?? null;
          return builder;
        },
        returning() {
          return builder;
        },
      });
      return builder;
    },

    update(table: unknown) {
      let setValues: Record<string, unknown> = {};
      let whereCond: unknown = null;

      const builder = makeThenable(async () => {
        const rows = getRows(table);
        const colMap = buildColNameMap(table);
        const updated: Array<Record<string, unknown>> = [];
        for (let i = 0; i < rows.length; i += 1) {
          if (matchesWhere(rows[i], whereCond, colMap)) {
            rows[i] = { ...rows[i], ...setValues };
            updated.push({ ...rows[i] });
          }
        }
        return updated;
      });

      Object.assign(builder, {
        set(vals: Record<string, unknown>) {
          setValues = vals;
          return builder;
        },
        where(cond: unknown) {
          whereCond = cond;
          return builder;
        },
        returning() {
          return builder;
        },
      });
      return builder;
    },

    delete(table: unknown) {
      let whereCond: unknown = null;

      const builder = makeThenable(async () => {
        const rows = getRows(table);
        const colMap = buildColNameMap(table);
        const kept: Array<Record<string, unknown>> = [];
        const deleted: Array<Record<string, unknown>> = [];
        for (const row of rows) {
          if (matchesWhere(row, whereCond, colMap)) {
            deleted.push({ ...row });
          } else {
            kept.push(row);
          }
        }
        tables.set(table, kept);
        return deleted;
      });

      Object.assign(builder, {
        where(cond: unknown) {
          whereCond = cond;
          return builder;
        },
        returning() {
          return builder;
        },
      });
      return builder;
    },

    async transaction<T>(fn: (tx: DrizzleDb) => Promise<T>): Promise<T> {
      return fn(mockDb as unknown as DrizzleDb);
    },

    async execute() {
      return { rows: [] };
    },
  };

  return mockDb as unknown as DrizzleDb;
}

const hasSqlConfig = Boolean(process.env.SQL_HOST && process.env.SQL_DB_NAME);

let db: DrizzleDb;
if (hasSqlConfig) {
  try {
    const pool = createPool();
    db = drizzle(pool, { schema });
  } catch {
    db = createMockDrizzleDb();
  }
} else {
  db = createMockDrizzleDb();
}

export { db };
