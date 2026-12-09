import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildThemeTokenStyleText,
  canAccessTheme,
  FEMININE_THEME,
  getAccessibleThemes,
  getDefaultThemeIdForTier,
  getThemeCatalogStatus,
  isSafeCssValue,
  isThemeActivatable,
  PAPER_THEME,
  PLUS_THEME,
  PRO_THEME,
  resolveActiveTheme,
  STARTER_THEME,
  THEME_CATALOG,
  THEME_REGISTRY,
  toSemanticCssVariables,
  validateThemeDefinition,
  type ThemeDefinition,
} from '@/src/theme';

function cloneTheme(
  base: ThemeDefinition,
  overrides: Partial<ThemeDefinition> = {},
): ThemeDefinition {
  return {
    ...base,
    ...overrides,
    tokens: {
      light: { ...base.tokens.light, ...(overrides.tokens?.light ?? {}) },
      dark: { ...base.tokens.dark, ...(overrides.tokens?.dark ?? {}) },
    },
  };
}

test('all built-in registry themes pass schema validation', () => {
  assert.equal(THEME_REGISTRY.length, 4);
  for (const theme of THEME_REGISTRY) {
    const result = validateThemeDefinition(theme);
    assert.equal(
      result.valid,
      true,
      `Expected built-in theme "${theme.id}" to be valid, got: ${result.errors.join(', ')}`,
    );
  }
});

test('isSafeCssValue rejects dangerous CSS patterns and delimiters', () => {
  assert.equal(isSafeCssValue('#047857'), true);
  assert.equal(isSafeCssValue('0 4px 16px rgba(15, 60, 42, 0.055)'), true);
  assert.equal(isSafeCssValue('cubic-bezier(0.16, 1, 0.3, 1)'), true);

  assert.equal(isSafeCssValue(''), false);
  assert.equal(isSafeCssValue('javascript:alert(1)'), false);
  assert.equal(isSafeCssValue('expression(alert(1))'), false);
  assert.equal(isSafeCssValue('@import "https://evil.test/x.css"'), false);
  assert.equal(isSafeCssValue('<script>alert(1)</script>'), false);
  assert.equal(isSafeCssValue('url(https://evil.test/track.png)'), false);
  assert.equal(isSafeCssValue('#fff; background: red'), false);
  assert.equal(isSafeCssValue('#fff } body { display: none'), false);
});

test('validateThemeDefinition rejects malformed metadata and unsafe tokens', () => {
  const invalidSlug = cloneTheme(STARTER_THEME, { id: 'Bad ID!', slug: 'Bad Slug' });
  assert.equal(validateThemeDefinition(invalidSlug).valid, false);

  const invalidVersion = cloneTheme(STARTER_THEME, { version: 0 });
  assert.equal(validateThemeDefinition(invalidVersion).valid, false);

  const injectedToken = cloneTheme(STARTER_THEME);
  injectedToken.tokens.light.colorPrimary = 'red; --evil: url(https://evil.test)';
  const res = validateThemeDefinition(injectedToken);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((err) => err.includes('colorPrimary')));
});

test('tier entitlement and exclusive ownership access control', () => {
  const starterAccessible = getAccessibleThemes({ effectiveTier: 'starter' }).map((t) => t.id);
  assert.deepEqual(starterAccessible, ['starter']);

  const plusAccessible = getAccessibleThemes({ effectiveTier: 'pic' }).map((t) => t.id);
  assert.deepEqual(plusAccessible, ['starter', 'plus']);

  const proAccessible = getAccessibleThemes({ effectiveTier: 'creator' }).map((t) => t.id);
  assert.deepEqual(proAccessible, ['starter', 'plus', 'pro']);

  const businessAccessible = getAccessibleThemes({ effectiveTier: 'agency' }).map((t) => t.id);
  assert.deepEqual(businessAccessible, ['starter', 'plus', 'pro', 'business']);

  const exclusiveTheme = cloneTheme(PLUS_THEME, {
    id: 'paper-editorial',
    slug: 'paper-editorial',
    name: 'Paper Editorial',
    accessType: 'exclusive',
    requiredTier: null,
    priceIdr: 49000,
    status: 'published',
  });

  assert.deepEqual(
    canAccessTheme(exclusiveTheme, { effectiveTier: 'agency' }),
    { allowed: false, reason: 'ownership_required' },
  );
  assert.deepEqual(
    canAccessTheme(exclusiveTheme, {
      effectiveTier: 'starter',
      ownedThemeIds: ['paper-editorial'],
    }),
    { allowed: true, reason: 'owned_exclusive' },
  );
  assert.deepEqual(
    canAccessTheme(exclusiveTheme, {
      effectiveTier: 'starter',
      grantedThemeIds: ['paper-editorial'],
    }),
    { allowed: true, reason: 'admin_granted' },
  );

  const disabledTheme = cloneTheme(exclusiveTheme, { status: 'disabled' });
  assert.deepEqual(
    canAccessTheme(disabledTheme, {
      effectiveTier: 'agency',
      ownedThemeIds: ['paper-editorial'],
      grantedThemeIds: ['paper-editorial'],
    }),
    { allowed: false, reason: 'theme_not_published' },
  );
});

test('resolveActiveTheme uses tier default and safe Starter fallback', () => {
  assert.equal(getDefaultThemeIdForTier('starter'), 'starter');
  assert.equal(getDefaultThemeIdForTier('pic'), 'plus');
  assert.equal(getDefaultThemeIdForTier('creator'), 'pro');
  assert.equal(getDefaultThemeIdForTier('agency'), 'business');

  const defaultForPlus = resolveActiveTheme(null, { effectiveTier: 'pic' }, 'dark');
  assert.equal(defaultForPlus.theme.id, 'plus');
  assert.equal(defaultForPlus.resolvedMode, 'dark');
  assert.equal(defaultForPlus.usedFallback, false);
  assert.equal(defaultForPlus.reason, 'default_for_tier');

  const validSwitch = resolveActiveTheme('starter', { effectiveTier: 'agency' }, 'light');
  assert.equal(validSwitch.theme.id, 'starter');
  assert.equal(validSwitch.usedFallback, false);
  assert.equal(validSwitch.reason, 'active_valid');

  const unknownFallback = resolveActiveTheme('non-existent-theme', { effectiveTier: 'agency' }, 'light');
  assert.equal(unknownFallback.theme.id, 'starter');
  assert.equal(unknownFallback.usedFallback, true);
  assert.equal(unknownFallback.reason, 'fallback_not_found');

  // Expired tier drops user from creator (pro) back to starter -> must fallback safely
  const expiredFallback = resolveActiveTheme('pro', { effectiveTier: 'starter' }, 'dark');
  assert.equal(expiredFallback.theme.id, 'starter');
  assert.equal(expiredFallback.usedFallback, true);
  assert.equal(expiredFallback.reason, 'fallback_unauthorized');

  // Disabled theme in custom registry -> fallback_not_published
  const disabledPro = cloneTheme(PRO_THEME, { status: 'disabled' });
  const disabledFallback = resolveActiveTheme(
    'pro',
    { effectiveTier: 'creator' },
    'light',
    [STARTER_THEME, disabledPro],
  );
  assert.equal(disabledFallback.theme.id, 'starter');
  assert.equal(disabledFallback.usedFallback, true);
  assert.equal(disabledFallback.reason, 'fallback_not_published');

  // Corrupted schema in custom registry -> fallback_schema_invalid
  const corruptedPro = cloneTheme(PRO_THEME);
  corruptedPro.tokens.dark.colorBackground = 'javascript:alert(1)';
  const schemaFallback = resolveActiveTheme(
    'pro',
    { effectiveTier: 'creator' },
    'light',
    [STARTER_THEME, corruptedPro],
  );
  assert.equal(schemaFallback.theme.id, 'starter');
  assert.equal(schemaFallback.usedFallback, true);
  assert.equal(schemaFallback.reason, 'fallback_schema_invalid');
});

test('resolveActiveTheme adjusts unsupported color mode safely', () => {
  const lightOnlyTheme = cloneTheme(PLUS_THEME, {
    id: 'paper-light',
    slug: 'paper-light',
    supportedModes: ['light'],
    accessType: 'default',
    requiredTier: null,
  });

  const result = resolveActiveTheme(
    'paper-light',
    { effectiveTier: 'starter' },
    'dark',
    [STARTER_THEME, lightOnlyTheme],
  );

  assert.equal(result.theme.id, 'paper-light');
  assert.equal(result.resolvedMode, 'light');
  assert.equal(result.modeAdjusted, true);
  assert.equal(result.usedFallback, false);
});

test('buildThemeTokenStyleText scopes semantic variables to internal workspace and omits invalid themes', () => {
  const lightCss = buildThemeTokenStyleText(PLUS_THEME, 'light');
  assert.ok(
    lightCss.startsWith('html[data-forbuz-theme="plus"][data-tier-scope="internal"] {'),
  );
  assert.ok(lightCss.includes(`--theme-color-primary: ${PLUS_THEME.tokens.light.colorPrimary};`));
  assert.ok(lightCss.includes('--theme-card-style: layered;'));

  const darkVars = toSemanticCssVariables(PLUS_THEME.tokens.dark);
  assert.equal(darkVars['--theme-color-background'], PLUS_THEME.tokens.dark.colorBackground);
  assert.equal(darkVars['--theme-motion-normal'], PLUS_THEME.tokens.dark.motionNormal);

  const unsafeTheme = cloneTheme(STARTER_THEME);
  unsafeTheme.tokens.light.colorAccent = 'url(https://evil.example/a.png)';
  assert.equal(buildThemeTokenStyleText(unsafeTheme, 'light'), '');
});

const REQUIRED_SEMANTIC_CSS_VARS = [
  '--theme-color-primary',
  '--theme-color-primary-hover',
  '--theme-color-primary-foreground',
  '--theme-color-secondary',
  '--theme-color-accent',
  '--theme-color-background',
  '--theme-color-surface',
  '--theme-color-surface-subtle',
  '--theme-color-surface-elevated',
  '--theme-color-text',
  '--theme-color-text-secondary',
  '--theme-color-text-muted',
  '--theme-color-border',
  '--theme-color-border-strong',
  '--theme-color-success',
  '--theme-color-warning',
  '--theme-color-danger',
  '--theme-color-info',
  '--theme-color-focus',
  '--theme-font-sans',
  '--theme-font-display',
  '--theme-font-mono',
  '--theme-radius-xs',
  '--theme-radius-sm',
  '--theme-radius-md',
  '--theme-radius-lg',
  '--theme-radius-xl',
  '--theme-shadow-card',
  '--theme-shadow-elevated',
  '--theme-shadow-popover',
  '--theme-border-width',
  '--theme-surface-opacity',
  '--theme-backdrop-blur',
  '--theme-card-style',
  '--theme-motion-fast',
  '--theme-motion-normal',
  '--theme-motion-slow',
  '--theme-easing-standard',
  '--theme-easing-emphasized',
] as const;

test('all registry themes emit complete semantic CSS variables for light and dark modes', () => {
  for (const theme of THEME_REGISTRY) {
    for (const mode of ['light', 'dark'] as const) {
      const vars = toSemanticCssVariables(theme.tokens[mode]);
      for (const cssVar of REQUIRED_SEMANTIC_CSS_VARS) {
        assert.ok(
          typeof vars[cssVar] === 'string' && vars[cssVar].trim().length > 0,
          `Missing or empty "${cssVar}" on theme "${theme.id}" (${mode})`,
        );
      }
      const scopedCss = buildThemeTokenStyleText(theme, mode);
      assert.ok(
        scopedCss.includes(`html[data-forbuz-theme="${theme.id}"][data-tier-scope="internal"]`),
        `Scoped selector missing for "${theme.id}" (${mode})`,
      );
      assert.equal(scopedCss.includes('data-tier-scope="public"'), false);
    }
  }
});

test('arbitrary custom theme renders semantic tokens scoped strictly to internal workspace', () => {
  const customExclusive = cloneTheme(PLUS_THEME, {
    id: 'sunset-editorial',
    slug: 'sunset-editorial',
    name: 'Sunset Editorial',
    accessType: 'exclusive',
    requiredTier: null,
    priceIdr: 79000,
    status: 'published',
    tokens: {
      light: {
        ...PLUS_THEME.tokens.light,
        colorPrimary: '#b45309',
        colorPrimaryHover: '#92400e',
        colorBackground: '#fffbf5',
        colorSurface: '#ffffff',
        radiusMd: '12px',
        cardStyle: 'elevated',
      },
      dark: {
        ...PLUS_THEME.tokens.dark,
        colorPrimary: '#f59e0b',
        colorPrimaryHover: '#d97706',
        colorBackground: '#1c1917',
        colorSurface: '#292524',
        radiusMd: '12px',
        cardStyle: 'elevated',
      },
    },
  });

  const resolved = resolveActiveTheme(
    'sunset-editorial',
    { effectiveTier: 'starter', ownedThemeIds: ['sunset-editorial'] },
    'light',
    [STARTER_THEME, customExclusive],
  );
  assert.equal(resolved.theme.id, 'sunset-editorial');
  assert.equal(resolved.usedFallback, false);

  const cssText = buildThemeTokenStyleText(resolved.theme, 'light');
  assert.ok(cssText.startsWith('html[data-forbuz-theme="sunset-editorial"][data-tier-scope="internal"] {'));
  assert.ok(cssText.includes('--theme-color-primary: #b45309;'));
  assert.ok(cssText.includes('--theme-color-background: #fffbf5;'));
  assert.ok(cssText.includes('--theme-card-style: elevated;'));
});

test('all Phase 3 catalog themes pass schema validation and coming-soon themes block activation', () => {
  assert.equal(THEME_CATALOG.length, 9);
  for (const theme of THEME_CATALOG) {
    const result = validateThemeDefinition(theme);
    assert.equal(
      result.valid,
      true,
      `Expected catalog theme "${theme.id}" to be valid, got: ${result.errors.join(', ')}`,
    );
    assert.equal(theme.status, 'published');
    for (const mode of ['light', 'dark'] as const) {
      const vars = toSemanticCssVariables(theme.tokens[mode]);
      for (const cssVar of REQUIRED_SEMANTIC_CSS_VARS) {
        assert.ok(
          typeof vars[cssVar] === 'string' && vars[cssVar].trim().length > 0,
          `Missing "${cssVar}" on catalog theme "${theme.id}" (${mode})`,
        );
      }
    }
  }

  const readyExclusive = THEME_CATALOG.filter(
    (t) => t.accessType === 'exclusive' && t.isInteractiveReady,
  );
  assert.deepEqual(
    readyExclusive.map((t) => t.id),
    ['feminine', 'paper'],
  );
  assert.equal(isThemeActivatable(FEMININE_THEME), true);
  assert.equal(isThemeActivatable(PAPER_THEME), true);
  assert.equal(
    getThemeCatalogStatus(FEMININE_THEME, { effectiveTier: 'starter' }, 'starter'),
    'unowned',
  );
  assert.equal(
    getThemeCatalogStatus(PAPER_THEME, { effectiveTier: 'starter' }, 'starter'),
    'unowned',
  );
  assert.equal(
    getThemeCatalogStatus(
      FEMININE_THEME,
      { effectiveTier: 'starter', ownedThemeIds: ['feminine'] },
      'starter',
    ),
    'owned',
  );
  assert.equal(
    getThemeCatalogStatus(
      PAPER_THEME,
      { effectiveTier: 'starter', ownedThemeIds: ['paper'] },
      'starter',
    ),
    'owned',
  );
  const feminineResolved = resolveActiveTheme(
    'feminine',
    { effectiveTier: 'starter', ownedThemeIds: ['feminine'] },
    'dark',
    THEME_CATALOG,
  );
  assert.equal(feminineResolved.usedFallback, false);
  assert.equal(feminineResolved.theme.id, 'feminine');
  assert.equal(feminineResolved.resolvedMode, 'dark');
  assert.equal(feminineResolved.reason, 'active_valid');

  const paperResolved = resolveActiveTheme(
    'paper',
    { effectiveTier: 'starter', ownedThemeIds: ['paper'] },
    'light',
    THEME_CATALOG,
  );
  assert.equal(paperResolved.usedFallback, false);
  assert.equal(paperResolved.theme.id, 'paper');
  assert.equal(paperResolved.resolvedMode, 'light');
  assert.equal(paperResolved.reason, 'active_valid');
  assert.equal(paperResolved.theme.tokens.light.colorBackground, '#F5F0E6');
  assert.equal(paperResolved.theme.tokens.light.colorSurface, '#FFFCF5');
  assert.equal(paperResolved.theme.tokens.light.colorPrimary, '#292923');

  const upcomingExclusive = THEME_CATALOG.filter(
    (t) => t.accessType === 'exclusive' && !t.isInteractiveReady,
  );
  assert.equal(upcomingExclusive.length, 3);
  for (const theme of upcomingExclusive) {
    assert.equal(isThemeActivatable(theme), false);
    const resolved = resolveActiveTheme(
      theme.id,
      { effectiveTier: 'agency', ownedThemeIds: [theme.id] },
      'light',
      THEME_CATALOG,
    );
    assert.equal(resolved.usedFallback, true);
    assert.equal(resolved.theme.id, 'starter');
    assert.equal(resolved.reason, 'fallback_not_published');
    assert.equal(
      getThemeCatalogStatus(theme, { effectiveTier: 'agency' }, 'business'),
      'coming_soon',
    );
  }
});

test('getThemeCatalogStatus resolves active, usable, tier_locked, owned, and unowned states accurately', () => {
  assert.equal(
    getThemeCatalogStatus(STARTER_THEME, { effectiveTier: 'starter' }, 'starter'),
    'active',
  );
  assert.equal(
    getThemeCatalogStatus(PLUS_THEME, { effectiveTier: 'starter' }, 'starter'),
    'tier_locked',
  );
  assert.equal(
    getThemeCatalogStatus(PLUS_THEME, { effectiveTier: 'pic' }, 'plus'),
    'active',
  );
  assert.equal(
    getThemeCatalogStatus(STARTER_THEME, { effectiveTier: 'pic' }, 'plus'),
    'usable',
  );

  const readyExclusive = cloneTheme(PLUS_THEME, {
    id: 'paper-ready',
    slug: 'paper-ready',
    name: 'Paper Ready',
    accessType: 'exclusive',
    requiredTier: null,
    priceIdr: null,
    status: 'published',
    isInteractiveReady: true,
  });

  assert.equal(
    getThemeCatalogStatus(readyExclusive, { effectiveTier: 'starter' }, 'starter'),
    'unowned',
  );
  assert.equal(
    getThemeCatalogStatus(
      readyExclusive,
      { effectiveTier: 'starter', ownedThemeIds: ['paper-ready'] },
      'starter',
    ),
    'owned',
  );
  assert.equal(
    getThemeCatalogStatus(
      readyExclusive,
      { effectiveTier: 'starter', ownedThemeIds: ['paper-ready'] },
      'paper-ready',
    ),
    'active',
  );
});
