# FORBUZ — THEME SYSTEM SPECIFICATION

**Dokumen:** `FORBUZ_THEME_SYSTEM_SPECIFICATION.md`  
**Status:** Proposed Architecture & Implementation Specification  
**Produk:** Forbuz  
**Bahasa:** Indonesia  
**Prinsip utama:** Full Theme Replacement  
**Tujuan:** Menjadi acuan tunggal implementasi Theme Engine, katalog tema, hak akses tema, pembelian tema eksklusif, dan penerapan tema lintas halaman.

---

## 1. Ringkasan Eksekutif

Forbuz menggunakan sistem tema yang memisahkan **hak akses produk** dari **identitas visual**.

- **Subscription Tier** menentukan tema bawaan atau tema tier yang dapat diakses.
- **Theme Ownership** menentukan tema eksklusif yang telah dimiliki pengguna.
- **Active Theme** menentukan tema yang sedang diterapkan.
- **Theme Engine** menerapkan satu tema secara menyeluruh pada area aplikasi yang didukung.

Tema tier tidak mengikat pengguna pada identitas visual tier. Pengguna Starter boleh memakai tema eksklusif yang telah dibeli atau diperoleh secara sah. Sebaliknya, pengguna Business juga boleh memilih tema Starter atau tema eksklusif.

Ketika pengguna mengganti tema, tema baru **menggantikan keseluruhan identitas visual** tema sebelumnya. Ini bukan sekadar recolor atau overlay yang mempertahankan identitas tier.

Tema hanya mengubah presentasi visual. Tema tidak boleh mengubah fitur, kuota, role, izin, validasi, data, atau business logic.

### 1.1 Keputusan produk yang dikunci

1. Model visual: **Full Theme Replacement**.
2. Tema tier adalah hak akses/ketersediaan tema, bukan identitas visual wajib.
3. Tema eksklusif dapat digunakan lintas tier.
4. Pembelian tema eksklusif direncanakan sebagai pembelian satu kali (*one-time purchase*).
5. Tema yang sudah dibeli menjadi kepemilikan permanen akun, kecuali ada kebijakan refund/fraud yang berlaku.
6. Pengguna hanya dapat mengaktifkan tema yang memang tersedia baginya.
7. Tema aktif harus konsisten pada seluruh halaman yang termasuk dalam cakupan tema.
8. Tema tidak memberikan keuntungan fitur atau kuota.
9. Seluruh sistem harus menggunakan satu Theme Engine dan satu sumber state tema.
10. Sistem tema tidak boleh merusak atau menghapus implementasi visual yang sudah ada tanpa audit dan persetujuan eksplisit.

---

## 2. Kondisi Teknis Forbuz Saat Ini

Bagian ini merangkum fakta yang tercantum dalam dokumentasi arsitektur, database, dan produk Forbuz. Implementer tetap wajib memeriksa source code terbaru sebelum mengubahnya.

| Area | Kondisi yang terdokumentasi |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4 |
| Provider | `ThemeProvider` sudah terpasang di provider tree |
| Urutan provider | `ErrorBoundary` → `AuthProvider` → `ThemeProvider` → `MaintenanceProvider` → `BrowserRouter` |
| Preferensi tema saat ini | `users.theme_preference`, nilai `light` atau `dark`, default `light` |
| API preferensi | `PATCH /api/users/me/theme` |
| API profil | `GET /api/users/me` dan `POST /api/users/me` |
| Paket/tier internal | `starter`, `pic`, `creator`, `agency` |
| Billing | Paymenku QRIS, dengan transaksi dan verifikasi status server-side |
| Database | PostgreSQL dengan Drizzle ORM |
| Fitur/halaman utama | Dashboard, Form Builder, Form Fill, Live Sheet, Take Item, Recap, Account, dan halaman terkait |

### 2.1 Batas pengetahuan

Dokumentasi saat ini hanya menyatakan preferensi `light/dark`. Dokumentasi tersebut **belum membuktikan** bahwa katalog tema, kepemilikan tema, pembelian tema satu kali, atau Theme Marketplace sudah tersedia.

Karena itu, jangan menganggap tabel, endpoint, komponen, atau mekanisme pembelian tema baru sudah ada. Lakukan audit source code untuk memastikan implementasi aktual sebelum membuat perubahan.

### 2.2 Prinsip kompatibilitas

- Kembangkan `ThemeProvider` yang sudah ada jika struktur aktualnya memungkinkan.
- Jangan membuat `ThemeProvider` kedua atau mekanisme tema paralel.
- Pertahankan kompatibilitas preferensi `light/dark` yang sudah ada.
- Migrasikan data lama secara aman; jangan menghapus nilai lama sebelum ada pengganti dan strategi fallback.
- Jangan mengubah sistem tier, billing Pass, atau kuota yang sudah berjalan sebagai efek samping implementasi tema.

---

## 3. Terminologi dan Model Konseptual

| Istilah | Definisi |
|---|---|
| Theme | Satu paket identitas visual lengkap yang dapat diterapkan ke antarmuka |
| Default Theme | Tema bawaan yang tersedia tanpa pembelian tambahan |
| Tier Theme | Tema yang aksesnya diberikan berdasarkan tier tertentu |
| Exclusive Theme | Tema khusus yang aksesnya diperoleh melalui pembelian atau entitlement khusus |
| Theme Catalog | Katalog tema yang dapat dilihat pengguna |
| Theme Ownership | Catatan bahwa akun memiliki hak permanen atas tema tertentu |
| Active Theme | Tema yang saat ini diterapkan oleh pengguna |
| Theme Engine | Mekanisme pemuatan, validasi, dan penerapan tema |
| Theme Tokens | Variabel visual seperti warna, tipografi, radius, shadow, spacing, dan motion |
| Theme Compatibility | Daftar halaman/komponen yang sudah didukung oleh suatu tema |

**Penting:** Theme Ownership bukan Subscription Tier. Kepemilikan tema tidak boleh disimpulkan dari tier saja, dan pembelian tema tidak boleh otomatis menaikkan tier.

---

## 4. Prinsip Full Theme Replacement

### 4.1 Perilaku penggantian tema

Ketika pengguna mengaktifkan tema baru:

1. Sistem memvalidasi bahwa tema tersedia dan pengguna memiliki entitlement yang sah.
2. Theme Engine memuat konfigurasi tema yang tervalidasi.
3. Tema aktif sebelumnya diganti dengan tema baru.
4. Seluruh komponen dalam cakupan tema menggunakan identitas visual tema baru.
5. Preferensi tema disimpan di server untuk akun pengguna.
6. UI memperbarui tampilan tanpa memuat ulang halaman secara penuh jika memungkinkan.
7. Jika tema gagal dimuat, sistem kembali ke tema aman yang valid dan tidak membuat aplikasi blank.

### 4.2 Bukan overlay tier

Jangan menggabungkan identitas visual tier dengan tema eksklusif secara bersamaan.

Contoh yang benar:
- Starter + Feminine = antarmuka Feminine.
- Pro + Paper = antarmuka Paper.
- Business + Neon Gradient = antarmuka Neon Gradient.

Contoh yang salah:
- Tema Feminine hanya mengubah warna tombol, tetapi seluruh komponen masih mempertahankan visual Pro.
- Tema Paper hanya mengubah background dashboard, sedangkan modal dan tabel masih memakai visual tema lama.

### 4.3 Tier tetap penting

Walaupun tier tidak menentukan identitas visual, tier tetap menentukan entitlement produk seperti:
- batas pembuatan formulir;
- batas respons;
- batas Take Item;
- kapasitas anggota/partner;
- akses Live Sheet Share;
- akses Recap;
- batas upload;
- fitur dan kuota lain sesuai definisi paket aktual.

Theme Engine tidak boleh membaca atau mengubah kuota untuk menentukan tampilan tema, kecuali untuk memvalidasi akses tema tier.

---

## 5. Kategori dan Hak Akses Tema

Sistem harus mendukung setidaknya tiga jenis entitlement:

### 5.1 Default Theme

- Tersedia untuk seluruh akun yang memenuhi syarat menggunakan aplikasi.
- Tidak memerlukan pembelian.
- Menjadi fallback jika preferensi tema tidak ditemukan, tidak valid, atau tema yang dipilih tidak lagi tersedia.

### 5.2 Tier Theme

- Dapat dibuka berdasarkan tier yang ditentukan pada katalog.
- Tier hanya membuka akses tema; tidak memaksakan tema tersebut sebagai tampilan aktif.
- Pengguna dapat memilih tema lain yang juga dimiliki atau dibuka melalui entitlement.
- Jika tier kedaluwarsa, akses tema tier yang mensyaratkan tier tersebut harus dievaluasi kembali di server.
- Jangan mencabut tema yang dibeli permanen hanya karena tier pengguna berubah atau kedaluwarsa.

### 5.3 Exclusive Theme

- Diperoleh melalui pembelian satu kali atau pemberian entitlement khusus oleh admin.
- Dapat digunakan oleh pengguna dari tier mana pun setelah dimiliki.
- Kepemilikan bersifat permanen pada akun, tidak bergantung pada masa aktif Pass.
- Tidak meningkatkan kuota, fitur, atau hak akses produk.
- Status kepemilikan harus diverifikasi oleh backend, bukan dipercaya dari frontend/localStorage.

### 5.4 Aturan akses

Urutan pemeriksaan akses:

1. Tema berstatus aktif/published dan tidak dinonaktifkan.
2. Tema termasuk Default Theme; atau
3. Pengguna memenuhi tier requirement; atau
4. Pengguna memiliki entitlement/purchase valid untuk tema tersebut; atau
5. Admin memberikan entitlement khusus yang tercatat.

Jika tidak ada kondisi yang terpenuhi, aktivasi ditolak oleh server.

---

## 6. Rancangan Katalog Tema

Theme Catalog harus memiliki metadata yang dapat dikelola tanpa mengubah kode komponen aplikasi.

### 6.1 Metadata minimum

| Field | Fungsi |
|---|---|
| `id` | ID stabil tema |
| `slug` | Identifier unik yang ramah URL |
| `name` | Nama yang ditampilkan |
| `description` | Deskripsi tema |
| `category` | Kategori visual |
| `access_type` | `default`, `tier`, atau `exclusive` |
| `required_tier` | Tier minimum/yang diwajibkan bila `access_type=tier` |
| `price_idr` | Harga satu kali dalam Rupiah untuk tema berbayar |
| `preview_image` | Gambar preview tema |
| `preview_order` | Urutan di katalog |
| `status` | `draft`, `published`, atau `disabled` |
| `version` | Versi definisi tema |
| `compatibility` | Cakupan halaman/komponen yang didukung |
| `created_at` / `updated_at` | Audit waktu |

`price_idr` harus ditentukan dari konfigurasi server/database yang dipercaya. Jangan menerima harga final dari request browser.

### 6.2 Kategori tema awal

Katalog awal dapat memuat konsep berikut. Nama dan desain final masih dapat disempurnakan.

| Tema | Arah visual | Catatan |
|---|---|---|
| Starter Default | Minimal, netral, efisien | Tema dasar |
| Plus | Fresh, hijau, dinamis | Tema yang dapat dibuka sesuai entitlement tier |
| Pro | Premium professional, biru/indigo | Tema yang dapat dibuka sesuai entitlement tier |
| Business | Executive, eksklusif, tenang | Tema yang dapat dibuka sesuai entitlement tier |
| Feminine | Soft, cute, pastel, feminin | Exclusive Theme |
| Neon Gradient | Kontras, neon, gradient modern | Exclusive Theme |
| Paper | Tekstur kertas, editorial, natural | Exclusive Theme |
| Clean Futuristic | Putih, bersih, futuristik, glass effect | Exclusive Theme |
| Workspace Classic | Produktivitas klasik, spreadsheet/form-oriented | Exclusive Theme yang terinspirasi pola umum aplikasi produktivitas |

### 6.3 Catatan tema terinspirasi Google

Jangan membuat salinan pixel-perfect Google Forms atau Google Sheets. Hindari penggunaan logo Google, ikon proprietary, aset, atau elemen identitas merek yang dapat menimbulkan kebingungan afiliasi.

Gunakan nama dan identitas Forbuz sendiri, misalnya **Workspace Classic**. Tema ini boleh mengambil inspirasi dari pola desain produktivitas umum seperti toolbar ringkas, grid spreadsheet, panel properti, dan form editor yang sederhana. Jangan mengklaim sebagai tema resmi Google.

Selain itu, Forms dan Sheets memiliki kebutuhan interaksi yang berbeda. Jika kelak dibuat sangat spesifik, pertimbangkan varian `Workspace Classic Forms` dan `Workspace Classic Sheets` di bawah satu keluarga tema.

---

## 7. Cakupan Penerapan Tema

Tema harus mempunyai deklarasi cakupan yang jelas. Tidak semua halaman publik otomatis harus mengikuti tema akun pemilik.

### 7.1 Cakupan yang direkomendasikan

| Area | Perilaku |
|---|---|
| Dashboard | Mengikuti Active Theme akun |
| Navigasi dan App Layout | Mengikuti Active Theme akun |
| Form Builder | Mengikuti Active Theme akun |
| Live Sheet | Mengikuti Active Theme akun |
| Take Item management | Mengikuti Active Theme akun |
| Recap | Mengikuti Active Theme akun |
| Account & Settings | Mengikuti Active Theme akun |
| Modal, dialog, dropdown, toast | Mengikuti Active Theme akun |
| Halaman publik Form Fill | Menggunakan tema publik yang ditetapkan untuk form, atau fallback publik yang aman |
| Public Profile | Mengikuti kebijakan tampilan profil publik; jangan otomatis membocorkan preferensi privat pemilik |
| Halaman login/register | Gunakan tema publik/default yang konsisten; jangan mensyaratkan sesi login untuk memuat tema |

### 7.2 Workspace Theme dan Form Theme

Pisahkan preferensi visual workspace dari tema halaman formulir publik.

- **Workspace Theme:** tampilan area internal setelah pengguna login.
- **Form Theme:** tampilan halaman pengisian formulir yang dilihat responden.

Pada fase awal, implementasi boleh hanya menyediakan Workspace Theme jika itu memperkecil risiko. Namun, struktur data dan desain API sebaiknya tidak mengunci sistem sehingga Form Theme mustahil ditambahkan.

Jangan otomatis menerapkan tema akun privat pemilik pada semua form publik. Pemilik harus dapat memilih tema form secara eksplisit pada tahap fitur Form Theme.

---

## 8. Spesifikasi Visual Theme Engine

### 8.1 Token visual

Setiap tema harus didefinisikan melalui token semantik, bukan hardcode warna di setiap halaman.

Kelompok token minimum:

**Color**
- `--theme-color-primary`
- `--theme-color-primary-hover`
- `--theme-color-secondary`
- `--theme-color-accent`
- `--theme-color-background`
- `--theme-color-surface`
- `--theme-color-surface-elevated`
- `--theme-color-text`
- `--theme-color-text-muted`
- `--theme-color-border`
- `--theme-color-success`
- `--theme-color-warning`
- `--theme-color-danger`
- `--theme-color-info`
- `--theme-color-focus`

**Typography**
- `--theme-font-sans`
- `--theme-font-display`
- `--theme-font-mono`
- `--theme-font-size-*`
- `--theme-font-weight-*`
- `--theme-line-height-*`

**Shape & spacing**
- `--theme-radius-xs`
- `--theme-radius-sm`
- `--theme-radius-md`
- `--theme-radius-lg`
- `--theme-radius-xl`
- `--theme-spacing-*`

**Surface & depth**
- `--theme-shadow-*`
- `--theme-border-width`
- `--theme-surface-opacity`
- `--theme-backdrop-blur`
- `--theme-card-style`

**Motion**
- `--theme-motion-fast`
- `--theme-motion-normal`
- `--theme-motion-slow`
- `--theme-easing-standard`
- `--theme-easing-emphasized`

Token dapat diperluas sesuai kebutuhan, tetapi nama dan maknanya harus konsisten.

### 8.2 Semantic component layer

Komponen menggunakan token semantik, bukan nama tema secara langsung.

Contoh:
- Button menggunakan `primary`, `secondary`, `danger`, dan `ghost`.
- Card menggunakan semantic surface dan elevation.
- Input menggunakan semantic border, focus, text, dan background.
- Table menggunakan token header, row, hover, selected, dan divider.
- Modal menggunakan token surface, overlay, radius, dan shadow.

Jangan membuat kondisi seperti `if (theme === 'feminine')` di puluhan komponen. Variasi visual harus ditangani melalui token, component variant yang terdefinisi, atau adapter khusus tema bila memang dibutuhkan.

### 8.3 Dukungan visual khusus

Sebagian tema membutuhkan karakter yang tidak dapat diwakili oleh perubahan warna saja, misalnya:
- Paper: tekstur permukaan, garis kertas, atau aksen editorial.
- Neon Gradient: gradient terarah, aksen glow yang terkendali.
- Clean Futuristic: transparansi, blur, border tipis, dan layering.
- Feminine: bentuk lebih lembut, palet pastel, ilustrasi/ornamen yang terukur.

Sediakan extension point yang terbatas dan terdokumentasi untuk kebutuhan tersebut. Jangan memperbolehkan CSS bebas yang dapat merusak layout, keterbacaan, atau keamanan.

### 8.4 Accessibility dan usability

Semua tema wajib:
- Memenuhi kontras teks yang layak, target WCAG 2.1 AA untuk teks normal dan komponen penting.
- Memiliki focus indicator yang terlihat.
- Tidak mengandalkan warna saja untuk status.
- Tetap terbaca pada ukuran layar kecil.
- Menghormati `prefers-reduced-motion`.
- Memiliki fallback font.
- Menjaga ukuran target interaksi yang memadai.
- Memastikan modal, dropdown, tooltip, dan overlay tetap terbaca.

Tema dekoratif tidak boleh mengorbankan keterbacaan data, terutama nominal uang, tabel, status submission, dan informasi operasional.

---

## 9. Arsitektur Teknis yang Direkomendasikan

### 9.1 Alur resolusi tema

```mermaid
flowchart TD
    A[User membuka Forbuz] --> B[Auth & User Context]
    B --> C[Ambil Active Theme Preference]
    C --> D[Ambil Theme Entitlements]
    D --> E[Theme Access Resolver]
    E --> F{Tema aktif valid dan boleh diakses?}
    F -- Ya --> G[Load Theme Definition]
    F -- Tidak --> H[Fallback ke Default Theme]
    G --> I[Validate Theme Schema]
    H --> I
    I --> J[Apply Semantic Tokens]
    J --> K[Render Application]
```

### 9.2 Komposisi frontend

Gunakan satu sumber state tema di `ThemeProvider` yang sudah ada, setelah audit implementasi aktual.

Tanggung jawab provider:
- Menyediakan tema aktif.
- Menyediakan status loading/error.
- Menyediakan daftar tema yang boleh diaktifkan jika datanya tersedia.
- Menyediakan fungsi aktivasi tema melalui service API.
- Menangani fallback.
- Mengaplikasikan token ke root aplikasi.
- Menjaga sinkronisasi antar halaman dan sesi.

Hindari:
- Provider tema ganda.
- Menyimpan satu-satunya sumber kebenaran entitlement di localStorage.
- Menyebarkan logika pembelian ke komponen visual.
- Memasukkan seluruh definisi tema besar ke dalam komponen halaman.
- Menambahkan kondisi tier ke setiap komponen UI.

### 9.3 Struktur modul yang disarankan

Struktur ini adalah usulan, bukan klaim bahwa file tersebut sudah tersedia:

```text
src/
  theme/
    types.ts
    registry.ts
    schema.ts
    resolver.ts
    tokens.ts
    themes/
      starter/
      plus/
      pro/
      business/
      feminine/
      neon-gradient/
      paper/
      clean-futuristic/
      workspace-classic/
  contexts/
    ThemeProvider.tsx        # atau lokasi provider yang sudah ada
  services/
    themeService.ts
  features/
    theme-marketplace/
      ThemeMarketplacePage.tsx
      ThemePreview.tsx
      ThemeCard.tsx
      ThemePurchaseFlow.tsx
```

Jangan memindahkan atau mengganti lokasi provider sebelum memeriksa struktur proyek aktual. Ikuti konvensi folder yang sudah digunakan Forbuz jika berbeda.

### 9.4 CSS integration

- Gunakan CSS custom properties pada root/container aplikasi.
- Tailwind dapat digunakan untuk layout dan utility, tetapi nilai visual bertema harus merujuk token semantik.
- Pastikan portal React (modal, popover, toast) mewarisi tema yang benar. Jika portal berada di luar root bertema, atur target portal atau scope token secara benar.
- Hindari selector global yang mengubah halaman publik yang tidak termasuk cakupan.
- Pastikan tema tidak menyebabkan layout shift yang besar saat loading.

Contoh konseptual:

```css
:root,
[data-forbuz-theme] {
  --theme-color-background: #f8fafc;
  --theme-color-surface: #ffffff;
  --theme-color-text: #0f172a;
  --theme-color-border: #e2e8f0;
  --theme-radius-md: 12px;
}

[data-forbuz-theme="feminine"] {
  --theme-color-background: #fff7fb;
  --theme-color-surface: #ffffff;
  --theme-color-text: #4a2940;
  --theme-color-border: #f3d7e7;
  --theme-radius-md: 18px;
}
```

Contoh di atas hanya ilustrasi. Nilai final harus berasal dari definisi tema terpusat, bukan diduplikasi antara CSS dan TypeScript.

---

## 10. Rancangan Data dan Database

Rancangan berikut merupakan **usulan skema**. Cocokkan dengan `src/db/schema.ts` dan pola Drizzle aktual sebelum membuat migrasi.

### 10.1 Theme catalog

Usulan tabel `themes`:

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| `id` | text/uuid | Primary key |
| `slug` | text | Unique |
| `name` | text | Nama tema |
| `description` | text | Deskripsi |
| `category` | text | Kategori |
| `access_type` | text | `default`, `tier`, `exclusive` |
| `required_tier` | text nullable | Tier requirement |
| `price_idr` | integer nullable | Harga satu kali |
| `preview_image` | text nullable | Preview |
| `theme_version` | integer | Versi konfigurasi |
| `theme_config` | jsonb | Token/konfigurasi tervalidasi, jika disimpan di DB |
| `compatibility` | jsonb | Cakupan halaman/komponen |
| `status` | text | `draft`, `published`, `disabled` |
| `created_at` | timestamp | Audit |
| `updated_at` | timestamp | Audit |

Jangan menyimpan executable JavaScript atau CSS arbitrary dari database. `theme_config` hanya boleh berisi struktur data yang tervalidasi dan dibatasi schema-nya.

### 10.2 User owned themes

Usulan tabel `user_owned_themes`:

| Kolom | Tipe konseptual | Keterangan |
|---|---|---|
| `id` | text/uuid | Primary key |
| `uid` | text | Pemilik akun |
| `theme_id` | text/uuid | Tema yang dimiliki |
| `source` | text | `purchase`, `admin_grant`, `promotion` |
| `transaction_id` | text nullable | Referensi transaksi |
| `granted_at` | timestamp | Waktu entitlement diberikan |
| `granted_by` | text nullable | Admin/system actor jika relevan |
| `metadata` | jsonb nullable | Metadata audit terbatas |

Tambahkan unique constraint yang mencegah satu akun memperoleh baris ownership ganda untuk tema yang sama, kecuali model bisnis kelak memang membutuhkan beberapa lisensi.

### 10.3 User theme preferences

Pilihan desain yang direkomendasikan:
- Tambahkan `active_theme_id` atau preferensi tema terpisah pada tabel `users`.
- Pertahankan `theme_preference` `light/dark` selama masih dibutuhkan sebagai mode tampilan atau kompatibilitas legacy.
- Definisikan secara eksplisit hubungan antara tema aktif dan mode light/dark.

Jangan mengasumsikan semua tema memiliki dua mode. Setiap tema dapat menyatakan `supported_modes`, misalnya `light`, `dark`, atau `system`. Jika tema hanya memiliki satu mode, UI tidak boleh menawarkan mode yang tidak didukung.

Jika kebutuhan berkembang menjadi preferensi berbeda per workspace atau per form, gunakan tabel preferensi terpisah dengan scope. Jangan menambahkan kompleksitas tersebut sebelum ada kebutuhan produk yang jelas.

### 10.4 Purchase transactions

Pembelian tema perlu dapat dibedakan dari pembelian Pass.

Rekomendasi:
- Gunakan model transaksi pembelian tema yang terpisah secara domain dari `user_subscriptions`.
- Boleh memakai integrasi Paymenku yang sudah ada jika alur dan kontraknya sesuai, tetapi jangan menganggap checkout Pass yang sekarang otomatis mendukung item tema.
- Catat item, harga final, mata uang, status, provider reference, waktu pembayaran, dan waktu entitlement diberikan.
- Terapkan verifikasi pembayaran server-side dan idempotensi.
- Jangan pernah mengaktifkan ownership hanya berdasarkan callback browser.
- Jangan mencampur transaksi tema ke logika perpanjangan Pass.

Usulan status transaksi:
`pending`, `paid`, `failed`, `expired`, `refunded`, `cancelled`.

Ownership diberikan hanya setelah status pembayaran tervalidasi dan proses pemberian entitlement berhasil secara idempoten.

---

## 11. API Contract yang Diusulkan

Nama endpoint berikut adalah rancangan. Audit route aktual sebelum menetapkan path final.

| Method | Endpoint konseptual | Fungsi |
|---|---|---|
| `GET` | `/api/themes` | Mengambil katalog tema yang dipublikasikan |
| `GET` | `/api/themes/:slug` | Mengambil detail tema dan metadata preview |
| `GET` | `/api/themes/me/entitlements` | Mengambil tema yang dapat diakses pengguna |
| `GET` | `/api/themes/me/preference` | Mengambil tema aktif |
| `PATCH` | `/api/themes/me/preference` | Mengganti tema aktif |
| `POST` | `/api/themes/purchase/checkout` | Membuat transaksi pembelian tema |
| `GET` | `/api/themes/purchase/:id/status` | Memeriksa status transaksi |
| `POST` | webhook pembayaran | Memverifikasi pembayaran dan memberikan entitlement |

### 11.1 Keamanan API

- Endpoint katalog publik hanya menampilkan tema `published`.
- Endpoint entitlement dan preference wajib autentikasi.
- Aktivasi tema wajib memeriksa entitlement di backend.
- Checkout wajib mengambil harga dari server.
- Verifikasi status pembayaran dilakukan server-to-server.
- Webhook harus diverifikasi sesuai mekanisme provider dan diproses idempoten.
- Validasi input dengan schema.
- Jangan menerima `theme_config` dari klien untuk diterapkan sebagai definisi resmi.
- Terapkan rate limit pada checkout dan endpoint sensitif.
- Catat perubahan preference dan pemberian entitlement untuk audit.

### 11.2 Perilaku aktivasi tema

Request aktivasi hanya mengirim identifier tema, bukan konfigurasi CSS.

Contoh konseptual:

```json
{
  "themeId": "theme_feminine"
}
```

Backend:
1. Memvalidasi user.
2. Mengambil tema dari katalog.
3. Memastikan status tema dapat digunakan.
4. Memeriksa entitlement tier/ownership/admin grant.
5. Menyimpan preferensi.
6. Mengembalikan tema aktif yang tervalidasi.

---

## 12. Theme Marketplace — UX Requirements

### 12.1 Halaman katalog

Marketplace tema minimal menampilkan:
- Nama dan kategori tema.
- Preview visual yang representatif.
- Deskripsi singkat.
- Harga satu kali jika berbayar.
- Status: `Gunakan`, `Sedang digunakan`, `Dimiliki`, `Tersedia dari tier`, atau `Belum dimiliki`.
- Informasi kompatibilitas.
- Tombol preview sebelum aktivasi/pembelian.

Jangan menampilkan tema sebagai tersedia hanya karena tombol di frontend aktif. Status harus berasal dari data entitlement server.

### 12.2 Preview tema

- Preview harus merepresentasikan halaman nyata, bukan hanya swatch warna.
- Sediakan preview beberapa komponen penting: navigasi, card, tombol, form field, tabel, modal, dan status.
- Preview tidak boleh mengubah tema aktif pengguna sebelum pengguna menekan tombol aktivasi.
- Jika preview menggunakan iframe atau route khusus, batasi resource dan jangan memuat data privat pengguna.

### 12.3 Pembelian

- Tampilkan harga final dan keterangan pembelian satu kali.
- Jelaskan bahwa tema tidak menambah fitur atau kuota.
- Jelaskan bahwa tema akan terikat pada akun yang melakukan pembelian.
- Tampilkan status transaksi secara jelas.
- Setelah pembayaran terverifikasi, refresh entitlement dari server.
- Jangan menyatakan pembelian berhasil sebelum server mengonfirmasi status paid dan ownership tersedia.

### 12.4 Kepemilikan permanen

Halaman “Tema Saya” menampilkan semua tema yang telah dimiliki, termasuk tema yang tidak sedang aktif. Pengguna dapat mengaktifkan kembali tema kapan saja selama tema tersebut masih didukung dan tidak dinonaktifkan karena alasan keamanan/legal yang sah.

---

## 13. Versi Tema dan Kompatibilitas

Tema adalah aset produk yang perlu dipelihara.

Setiap tema harus memiliki:
- ID stabil yang tidak berubah saat nama pemasaran berubah.
- Nomor versi konfigurasi.
- Daftar komponen/halaman yang didukung.
- Status lifecycle.
- Preview yang sesuai dengan versi aktif.
- Fallback jika konfigurasi tema rusak atau tidak kompatibel.

### 13.1 Kebijakan update

- Perubahan token minor dapat menaikkan versi tema tanpa mengubah ownership.
- Tema yang sudah dibeli tetap dimiliki setelah update.
- Jika perubahan besar mengubah karakter tema secara material, dokumentasikan perubahan dan pertimbangkan preview/changelog.
- Jangan menghapus tema yang telah dibeli tanpa strategi pengganti atau komunikasi yang layak.
- Tema yang dinonaktifkan tidak boleh menyebabkan aplikasi gagal render; fallback harus tersedia.

### 13.2 Validasi konfigurasi

Gunakan schema validator untuk memastikan:
- Semua token wajib tersedia atau memiliki default.
- Warna dan nilai CSS mengikuti allowlist/format yang aman.
- URL aset memakai sumber yang diizinkan.
- Tidak ada script, event handler, atau CSS arbitrary berbahaya.
- Versi konfigurasi didukung oleh Theme Engine.

---

## 14. Keamanan, Privasi, dan Integritas

1. **Server adalah sumber kebenaran entitlement.** LocalStorage hanya boleh menyimpan cache preferensi non-sensitif untuk meningkatkan UX.
2. **Tidak ada privilege escalation melalui frontend.** Mengubah `themeId` di DevTools tidak boleh membuka tema berbayar.
3. **Tidak ada perubahan billing tier.** Pembelian tema tidak boleh memanggil fungsi aktivasi Pass.
4. **Idempotensi transaksi.** Webhook dan polling tidak boleh memberikan ownership ganda atau status pembayaran yang saling bertentangan.
5. **Validasi tema.** Definisi tema tidak boleh menjalankan kode dari database.
6. **Privasi.** Jangan menampilkan daftar tema yang dimiliki pengguna lain pada profil publik kecuali fitur tersebut memang dirancang dan disetujui.
7. **Audit.** Catat grant, revoke, refund, dan perubahan status tema.
8. **Fallback.** Jika API tema gagal, gunakan tema aman yang sudah tersedia secara lokal.
9. **Aset tema.** Gunakan aset yang memiliki hak penggunaan yang jelas.
10. **Brand safety.** Tema terinspirasi produk lain harus tetap memiliki identitas Forbuz dan tidak menyesatkan pengguna tentang afiliasi.

---

## 15. Performance Requirements

- Definisi tema harus ringan dan dapat dimuat sesuai kebutuhan.
- Jangan memuat seluruh aset dekoratif semua tema saat aplikasi pertama dibuka.
- Gunakan lazy loading untuk preview dan aset tema yang tidak aktif.
- Terapkan cache katalog/definisi tema dengan invalidasi versi yang jelas.
- Hindari flash of unthemed content saat inisialisasi.
- Jangan menunggu seluruh gambar preview selesai dimuat sebelum aplikasi dapat digunakan.
- Hindari animasi berat dan blur besar pada perangkat mobile kelas rendah.
- Perubahan tema tidak boleh menyebabkan full page reload jika tidak diperlukan.
- Ukur dampak terhadap initial bundle, render time, dan penggunaan memori.

---

## 16. Acceptance Criteria

Implementasi dianggap memenuhi spesifikasi jika seluruh poin berikut lulus:

### Theme Engine
- [ ] Hanya ada satu sumber state tema.
- [ ] ThemeProvider lama telah diaudit dan dikembangkan tanpa duplikasi.
- [ ] Tema dapat diganti tanpa full reload jika memungkinkan.
- [ ] Tema aktif diterapkan konsisten pada halaman yang didukung.
- [ ] Modal, dropdown, portal, toast, dan komponen overlay mengikuti tema.
- [ ] Fallback aman bekerja saat tema gagal dimuat.
- [ ] Preferensi `light/dark` lama tidak rusak tanpa migrasi yang jelas.

### Access & Ownership
- [ ] Starter dapat menggunakan tema eksklusif yang dimiliki.
- [ ] Pengguna tier lain juga dapat menggunakan tema eksklusif yang dimiliki.
- [ ] Tema tier hanya dapat digunakan sesuai entitlement tier.
- [ ] Tema yang dibeli tidak hilang ketika Pass kedaluwarsa.
- [ ] Manipulasi frontend tidak dapat membuka tema yang belum dimiliki.
- [ ] Pengguna dapat melihat seluruh tema yang dimiliki.

### Purchase
- [ ] Harga ditentukan server-side.
- [ ] Pembayaran diverifikasi server-side.
- [ ] Webhook/polling idempoten.
- [ ] Ownership hanya diberikan setelah pembayaran valid.
- [ ] Pembelian tema tidak mengubah subscription tier.
- [ ] Status pending/failed/expired/refunded ditangani dengan benar.

### Visual & UX
- [ ] Preview merepresentasikan tema sesungguhnya.
- [ ] Tema lengkap, bukan hanya pergantian warna.
- [ ] Kontras dan focus state dapat digunakan.
- [ ] Tampilan mobile diuji.
- [ ] Reduced motion dihormati.
- [ ] Nominal uang, tabel, dan status operasional tetap mudah dibaca.

### Regression
- [ ] Form Builder tetap berfungsi.
- [ ] Form Fill tetap berfungsi.
- [ ] Live Sheet tetap berfungsi.
- [ ] Take Item tetap berfungsi.
- [ ] Recap tetap berfungsi.
- [ ] Account, billing, auth, dan permission tidak berubah.
- [ ] Tidak ada perubahan database/business logic di luar lingkup tanpa persetujuan.

---

## 17. Tahapan Implementasi yang Disarankan

Jangan mengerjakan seluruh fitur marketplace dan seluruh tema dalam satu perubahan besar. Implementasikan bertahap agar risiko regresi dapat dikendalikan.

### Phase 0 — Audit dan Baseline

1. Audit `ThemeProvider`, hook, context, CSS global, Tailwind config, dan pemakaian class warna.
2. Audit `users.theme_preference` dan endpoint `/api/users/me/theme`.
3. Audit struktur `src/db/schema.ts`, route, service, dan pola migrasi.
4. Identifikasi seluruh halaman dan komponen yang belum menggunakan token semantik.
5. Ambil screenshot baseline halaman utama desktop dan mobile.
6. Buat daftar file yang akan diubah dan tidak diubah.

**Output:** audit report, component coverage matrix, dan implementation plan. Jangan melakukan redesign besar pada fase ini.

### Phase 1 — Theme Engine Foundation

1. Definisikan tipe tema dan schema konfigurasi.
2. Integrasikan resolver dengan `ThemeProvider` yang sudah ada.
3. Implementasikan semantic tokens dan root theme attribute.
4. Pertahankan fallback dan kompatibilitas `light/dark`.
5. Terapkan pada komponen global terlebih dahulu.
6. Tambahkan test untuk validasi tema dan fallback.

**Output:** pergantian tema lokal yang stabil, belum memerlukan pembelian.

### Phase 2 — Theme Coverage

1. Migrasikan komponen bersama ke semantic tokens.
2. Terapkan ke Dashboard, Form Builder, Live Sheet, Take Item, Recap, Account, dan halaman internal lain.
3. Periksa portal/modal/toast.
4. Uji mobile dan accessibility.
5. Pastikan tidak ada halaman penting yang tertinggal dengan hardcoded visual lama.

**Output:** satu tema dapat mengganti identitas visual seluruh workspace yang ditargetkan.

### Phase 3 — Theme Catalog & Entitlements

1. Buat katalog tema.
2. Implementasikan resolver hak akses berbasis tier dan ownership.
3. Implementasikan halaman Theme Marketplace dan Theme Library.
4. Tambahkan preview.
5. Implementasikan aktivasi tema melalui backend.

**Output:** tema default dan tier dapat dipilih sesuai entitlement. Tema eksklusif dapat tampil sebagai katalog tetapi belum harus dijual sampai alur transaksi siap.

### Phase 4 — One-time Purchase

1. Rancang transaksi tema terpisah dari subscription Pass.
2. Integrasikan checkout Paymenku jika sesuai kontrak aktual.
3. Implementasikan verifikasi status server-side.
4. Implementasikan webhook/polling idempoten.
5. Berikan ownership permanen setelah pembayaran terverifikasi.
6. Uji pembayaran ganda, webhook berulang, transaksi kedaluwarsa, dan refund.

**Output:** pembelian tema satu kali yang aman dan dapat diaudit.

### Phase 5 — Exclusive Theme Production

Implementasikan tema satu per satu:
1. Feminine
2. Paper
3. Clean Futuristic
4. Neon Gradient
5. Workspace Classic

Urutan dapat berubah berdasarkan prioritas bisnis. Setiap tema wajib memenuhi component coverage dan acceptance criteria sebelum dipublikasikan.

### Phase 6 — Hardening & Release

- Regression test seluruh fitur.
- Uji akun Starter, PIC, Creator, dan Agency.
- Uji kepemilikan tema lintas tier.
- Uji tema aktif pada beberapa perangkat/browser.
- Uji fallback saat API gagal.
- Uji migrasi database dan rollback.
- Pantau error frontend/backend setelah rilis.

---

## 18. Instruksi Wajib untuk AI Studio

Gunakan instruksi berikut saat mengimplementasikan dokumen ini:

1. **Baca dokumen ini secara menyeluruh sebelum mengubah source code.**
2. Audit implementasi aktual terlebih dahulu. Jangan berasumsi struktur file atau fitur yang disebut di dokumen sudah tersedia.
3. Jangan membuat ThemeProvider atau Theme Engine kedua. Kembangkan sistem yang sudah ada jika layak.
4. Jangan menghapus atau mengganti visual tier yang sudah ada sebelum membuat baseline dan rencana migrasi yang aman.
5. Terapkan prinsip **Full Theme Replacement**: tema aktif menggantikan identitas visual sebelumnya secara menyeluruh pada cakupan yang didukung.
6. Tier hanya menentukan entitlement tema tier. Tier bukan identitas visual wajib.
7. Pengguna Starter harus dapat menggunakan tema eksklusif yang telah dimiliki.
8. Jangan mengubah business logic, subscription, kuota, role, authorization, data form, atau perilaku fitur sebagai bagian dari pergantian tema.
9. Jangan membuat harga atau status pembayaran dipercaya dari frontend.
10. Jangan memberikan ownership sebelum pembayaran diverifikasi server-side.
11. Jangan menyimpan entitlement sebagai satu-satunya data di localStorage.
12. Gunakan semantic design tokens dan komponen bersama. Hindari hardcode warna/percabangan tema yang tersebar.
13. Pastikan seluruh halaman dan komponen dalam cakupan menggunakan tema aktif, termasuk modal, dropdown, toast, tabel, dan portal.
14. Jaga aksesibilitas, responsivitas, performa, dan reduced motion.
15. Lakukan perubahan per fase. Jangan mengerjakan seluruh fase sekaligus tanpa review.
16. Sebelum implementasi, tampilkan:
    - ringkasan kondisi ThemeProvider saat ini;
    - daftar file yang akan diubah;
    - daftar file yang tidak boleh disentuh;
    - risiko regresi;
    - rencana migrasi data;
    - urutan implementasi.
17. Setelah setiap fase, jalankan pemeriksaan TypeScript/lint yang tersedia, build, dan pengujian relevan. Laporkan hasil nyata; jangan mengklaim test lulus jika tidak dijalankan.
18. Jangan melakukan perubahan destruktif pada database atau menghapus implementasi visual yang ada tanpa persetujuan eksplisit.

---

## 19. Keputusan yang Masih Memerlukan Persetujuan Produk

Bagian berikut belum ditetapkan oleh keputusan produk dan tidak boleh diisi dengan asumsi implementer:

1. Harga final masing-masing Exclusive Theme.
2. Apakah ada tema yang gratis sebagai promosi atau hadiah.
3. Apakah pembelian tema dapat direfund dan dalam kondisi apa.
4. Apakah tema dapat dipindahkan ke akun lain.
5. Apakah satu akun dapat memiliki banyak tema aktif untuk workspace berbeda.
6. Apakah Form Theme akan diluncurkan bersamaan dengan Workspace Theme atau pada fase terpisah.
7. Apakah admin memerlukan UI khusus untuk membuat, menerbitkan, menonaktifkan, dan memberikan tema.
8. Apakah tema tier dapat tetap digunakan setelah tier kedaluwarsa atau harus mengikuti entitlement tier aktif. Rekomendasi default: tema tier mengikuti tier aktif, sedangkan tema yang dibeli tetap permanen.

Jangan menebak keputusan di atas dalam implementasi produksi. Gunakan konfigurasi yang mudah disesuaikan dan minta keputusan produk jika diperlukan.

---

## 20. Definisi Keberhasilan

Theme System Forbuz berhasil apabila pengguna dapat memilih identitas visual yang mereka sukai tanpa terikat pada tier, sementara Forbuz tetap menjaga:
- entitlement dan monetisasi yang benar;
- kepemilikan tema yang aman;
- konsistensi visual lintas halaman;
- kompatibilitas dengan fitur yang sudah ada;
- performa dan aksesibilitas;
- kemudahan menambah tema baru tanpa membuat ulang halaman atau menggandakan komponen.

**Prinsip akhir: Tier menentukan apa yang dapat diakses pengguna. Theme menentukan bagaimana Forbuz terlihat. Keduanya harus independen.**
