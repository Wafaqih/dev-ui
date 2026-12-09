# FORBUZ BUSINESS --- EXECUTIVE VISUAL EXPERIENCE

**Dokumen:** `FORBUZ_BUSINESS_VISUAL_SPEC.md`\
**Versi:** 1.0\
**Status:** Proposed --- wajib divalidasi terhadap source code aktual\
**Produk:** Forbuz\
**Tier visual:** Business\
**Identifier teknis yang direncanakan:** `agency`\
**Visual personality:** Executive\
**Tagline pengalaman:** Composed, authoritative, refined.

------------------------------------------------------------------------

## 1. Tujuan dan positioning

Dokumen ini menetapkan visual experience khusus tier Business dalam
sistem Full Visual Differentiation Forbuz.

**Positioning:** An executive-grade workspace for organizations and
high-volume operations.

Business harus terasa eksklusif, tenang, berwibawa, dan matang. Karakter
ini dibangun melalui dark navy/charcoal surfaces, tonal layering,
hierarchy informasi yang disiplin, serta champagne accent yang sangat
selektif.

Business bukan sekadar Pro dengan warna emas atau dark mode generik.
Perbedaan utamanya adalah atmosfer, material treatment, komposisi
surface, dan motion language.

## 2. Prinsip desain

1.  **Executive, not decorative.** Kesan premium berasal dari presisi
    dan konsistensi, bukan ornamen.
2.  **Dark layered surfaces.** Gunakan beberapa tingkat navy/charcoal
    untuk membedakan konteks dan kedalaman.
3.  **Champagne as a signal.** Gold/champagne hanya menandai tindakan
    utama atau informasi penting.
4.  **Legibility before luxury.** Tabel, angka, form, dan navigasi harus
    tetap nyaman digunakan dalam sesi kerja panjang.
5.  **Functional parity.** Tema tidak mengubah fitur, hak akses, data,
    workflow, atau business logic.
6.  **One shared component architecture.** Gunakan komponen bersama
    dengan semantic theme tokens; jangan membuat empat implementasi
    halaman.
7.  **Respect user preferences.** Hormati preferensi appearance yang
    sudah ada dan `prefers-reduced-motion`.

## 3. Color system

Token berikut merupakan nilai awal yang perlu diuji terhadap contrast
ratio dan implementasi aktual.

  ------------------------------------------------------------------------------
  Token                         Nilai                    Penggunaan
  ----------------------------- ------------------------ -----------------------
  `--business-accent`           `#D6AE55`                Champagne accent

  `--business-accent-strong`    `#E6C477`                Hover/highlight

  `--business-accent-soft`      `#3A3020`                Gold-tinted surface

  `--business-accent-muted`     `#28251F`                Secondary gold surface

  `--business-canvas`           `#10141D`                App background

  `--business-surface-1`        `#191F2B`                Main card

  `--business-surface-2`        `#202838`                Secondary surface

  `--business-surface-3`        `#293346`                Hover/subtle surface

  `--business-border`           `#343D4D`                Default border

  `--business-border-accent`    `rgba(214,174,85,.30)`   Selective accent border

  `--business-text-primary`     `#F4F1E8`                Primary text

  `--business-text-secondary`   `#B4BAC5`                Secondary text

  `--business-text-muted`       `#8992A1`                Metadata/hints
  ------------------------------------------------------------------------------

### Aturan warna

-   Canvas menggunakan deep navy, bukan hitam absolut.
-   Champagne/gold bukan warna teks default dan bukan warna background
    luas.
-   Gunakan near-white untuk angka dan teks utama.
-   Secondary text harus tetap terbaca; jangan memakai abu-abu terlalu
    redup.
-   Status success, warning, danger, dan info tetap menggunakan semantic
    colors global dengan pasangan foreground/background/border yang
    sesuai dark surface.
-   Jangan mengubah warna status menjadi gold demi konsistensi tema.
-   Jangan hardcode warna pada tiap komponen; gunakan semantic
    variables.

## 4. Background dan atmosphere

-   App canvas: `#10141D`.
-   Area konten menggunakan tonal variation, bukan satu bidang hitam
    rata.
-   Ambient lighting boleh digunakan sangat halus di area hero atau
    dashboard header.
-   Gunakan radial tint champagne dengan opacity rendah hanya sebagai
    detail focal point.
-   Hindari tekstur/noise berat, metallic texture, neon glow, dan
    gradient luas.
-   Dekorasi tidak boleh menutupi teks, chart, atau kontrol.

## 5. Surface, elevation, border

### Surface hierarchy

-   **Surface 0:** app canvas `#10141D`.
-   **Surface 1:** primary card `#191F2B`.
-   **Surface 2:** secondary panel `#202838`.
-   **Surface 3:** hover/selected neutral surface `#293346`.
-   **Floating surface:** popover/dropdown dengan surface lebih terang
    dari konteks di belakangnya dan shadow yang jelas.

### Treatment

-   Card radius: 16--20px.
-   Border default: 1px solid `#343D4D`.
-   Accent border hanya pada komponen prioritas; gunakan alpha rendah.
-   Shadow awal: `0 12px 32px rgba(0,0,0,.22)`.
-   Hindari gold border di setiap card.
-   Jangan memakai glassmorphism sebagai gaya default.
-   Bedakan card berdasarkan fungsi dan hierarchy, bukan memberikan
    shadow maksimum ke semua card.

## 6. Typography dan data

-   Pertahankan font family produk yang sudah digunakan. Jangan
    mengganti font global tanpa audit.
-   Heading: weight 600--700; body 400--500; label 500--600.
-   Gunakan near-white untuk heading dan teks primer.
-   Metadata menggunakan secondary/muted text yang tetap memenuhi
    keterbacaan.
-   Angka finansial wajib menggunakan tabular numerals
    (`font-variant-numeric: tabular-nums`).
-   Nominal utama menjadi fokus; label dan metadata menjadi lapisan
    pendukung.
-   Jangan menggunakan gold untuk seluruh angka uang. Gold hanya untuk
    nilai atau indikator yang memang perlu disorot.

## 7. App shell dan navigation

### Sidebar

-   Gunakan dark surface yang konsisten dengan canvas, tetapi beri
    perbedaan tonal agar sidebar tidak menyatu.
-   Struktur, urutan menu, label, dan ikon tidak berubah.
-   Active item menggunakan surface charcoal yang sedikit lebih terang
    dengan champagne indicator kecil (misalnya garis atau icon accent).
-   Jangan membuat seluruh item menu berwarna gold.
-   Hover harus tenang dan jelas.

### Header

-   Dark executive surface dengan hierarchy yang tegas.
-   Breadcrumb, page title, account control, dan notification tetap
    mudah dipindai.
-   Separator/border tipis; hindari gold line dekoratif yang berulang.
-   Mobile header harus mengutamakan ruang konten dan touch target.

## 8. Component styling

  Komponen           Business treatment
  ------------------ ---------------------------------------------------
  Primary button     Champagne solid, teks deep navy
  Secondary button   Dark surface, subtle border
  Tertiary button    Ghost/light text
  Input              Dark surface bertingkat, border slate
  Focus state        Champagne ring yang jelas dan accessible
  Select/dropdown    Dark floating surface, shadow terkontrol
  Modal              Dark layered surface, backdrop gelap
  Tooltip            Dark elevated surface, teks terang
  Tabs               Indicator halus; champagne hanya untuk active cue
  Table              Dark high-contrast, row separation jelas
  Chart              Executive dark palette dengan semantic colors
  Toast              Dark elevated surface, semantic status
  Skeleton           Dark neutral shimmer yang sangat halus
  Empty state        Restrained iconography dan instruksi jelas

Semua komponen tetap wajib memiliki default, hover, focus-visible,
pressed, disabled, dan loading state. Theme tidak boleh mengubah
validasi atau perilaku komponen.

## 9. Button specification

-   Primary: champagne `#D6AE55` dengan teks deep navy yang kontras.
-   Hover: `#E6C477`; jangan gunakan metallic gradient.
-   Secondary: dark surface dengan border subtle.
-   Tertiary: ghost/light text.
-   Focus-visible: ring champagne dengan offset yang terlihat.
-   Pressed: brightness/scale sangat kecil; tidak ada bounce.
-   Disabled: opacity dan contrast harus tetap cukup untuk membedakan
    state tanpa membuat label hilang.
-   Loading: lebar tombol dan alignment label/icon harus stabil.

## 10. Forms, inputs, modal, dan popover

-   Input menggunakan surface gelap yang sedikit berbeda dari card di
    sekitarnya.
-   Placeholder tidak boleh menjadi satu-satunya petunjuk field.
-   Focus border/ring champagne; error dan warning tetap semantic.
-   Jangan membuat seluruh input hitam pekat.
-   Modal menggunakan dark backdrop dan surface bertingkat; backdrop
    tidak boleh menghilangkan konteks secara berlebihan.
-   Modal mobile harus proporsional, scrollable bila perlu, dan tidak
    menutupi seluruh layar tanpa alasan.
-   Escape, focus management, keyboard navigation, dan touch behavior
    harus tetap berfungsi.
-   Entrance animation tidak boleh menunda interaksi.

## 11. Tables, Live Sheet, dan data-dense UI

Keterbacaan menjadi prioritas tertinggi untuk modul data.

-   Table header harus jelas berbeda dari body rows.
-   Gunakan row separators subtle; hindari gridline tebal di setiap
    cell.
-   Hover row menggunakan tonal shift yang halus.
-   Selected row/cell menggunakan accent tint dengan teks tetap terbaca.
-   Approved, revision, rejected, success, warning, dan danger tetap
    memakai semantic colors.
-   Sticky header, horizontal overflow, dan touch scrolling harus
    dipertahankan.
-   Jangan menganimasikan setiap cell ketika data realtime berubah.
-   Jika perlu, gunakan highlight singkat hanya pada data yang baru
    diperbarui.
-   Pastikan angka, tanggal, dan nilai finansial dapat dipindai dengan
    cepat.

## 12. Dashboard dan financial surfaces

-   Dashboard menggunakan dark canvas dengan focal executive summary.
-   Summary cards menggunakan surface bertingkat; jangan semua card
    diberi accent border.
-   Revenue/financial hero boleh memakai champagne highlight kecil,
    tetapi nominal utama tetap near-white.
-   Chart memakai palette yang jelas dibedakan dan tidak mengandalkan
    warna saja untuk menyampaikan makna.
-   Angka finansial menggunakan tabular numerals.
-   Format, pembulatan, kalkulasi, dan sumber data tidak berubah karena
    theme.

## 13. Motion language

**Karakter:** calm, deliberate, elegant.

  Interaksi             Durasi awal
  ------------------- -------------
  Micro interaction      150--200ms
  Button hover                160ms
  Dropdown                    180ms
  Modal                       240ms
  Page transition             180ms
  Progress                    280ms

-   Hover: subtle elevation/highlight.
-   Button: color/brightness transition.
-   Modal: fade + scale kecil.
-   Tabs: indicator transition yang tenang.
-   Skeleton: shimmer halus, tidak konstan mencolok.
-   Tidak menggunakan bounce, elastic, atau spring agresif.
-   Hormati `prefers-reduced-motion`; sediakan transisi minimal atau
    tanpa animasi.

## 14. Responsive behavior

### Desktop

-   Tampilkan layered surfaces dan sidebar secara utuh.
-   Jaga lebar konten dan line length agar nyaman dibaca.
-   Jangan menggunakan dekorasi ambient yang mengurangi ruang visual.

### Tablet

-   Pertahankan hierarchy; kurangi ornamen dan shadow bila ruang sempit.
-   Pastikan table dan panel memiliki strategi overflow yang benar.

### Mobile

-   Kurangi ambient effect dan animasi.
-   Utamakan kontras, touch target, dan keterbacaan.
-   Modal, dropdown, dan bottom sheet tidak boleh mengambil ruang
    berlebihan.
-   Jangan memaksa layout desktop menjadi skala kecil.

## 15. Light/dark preference

Dokumen induk menetapkan Business dark appearance sebagai default visual
identity, tetapi juga menegaskan bahwa preferensi light/dark yang sudah
ada tidak boleh dihapus tanpa keputusan produk.

Karena itu: 1. Audit ThemeProvider dan preferensi appearance saat ini
sebelum implementasi. 2. Jangan menimpa pilihan tema manual pengguna
secara diam-diam. 3. Jika aplikasi mendukung Business Light, buat token
Business Light secara eksplisit; jangan membalik warna dark theme secara
otomatis. 4. Jika belum ada keputusan atau dukungan Business Light,
gunakan Business Dark sebagai default tier, dengan aturan prioritas yang
mengikuti keputusan produk dan mekanisme preference yang sudah berjalan.
5. Cegah flash of incorrect theme saat aplikasi dimuat.

## 16. Internal vs public-facing pages

Business dark theme ditujukan untuk workspace internal yang sudah
terautentikasi.

Jangan otomatis menerapkan Business dark pada: - Public form fill
(`/f/:formId`) - Public Take Item (`/take/:listId`) - Public profile
(`/u/:username`) - Invite acceptance (`/invite/:inviteToken`) - Shared
Live Sheet (`/share/:shareToken`) tanpa aturan konteks viewer yang jelas

Mengikuti dokumen induk, rekomendasi awal untuk public form fill dan
public Take Item adalah **public-facing neutral theme**. Halaman publik
tidak boleh membocorkan tier privat pemilik. Shared Live Sheet harus
mengikuti aturan akses dan konteks viewer yang ditetapkan produk, bukan
asumsi bahwa viewer menggunakan tier pemilik.

## 17. Technical integration constraints

-   Mapping visual yang direncanakan: Business → `agency`.
-   Verifikasi mapping terhadap `src/config/plans.ts` dan subscription
    state aktual sebelum implementasi.
-   Jangan mengubah identifier internal, database, harga, kuota,
    billing, API, atau authorization.
-   Sumber tier aktif harus berasal dari subscription state yang
    diverifikasi backend; jangan percaya nilai tier dari browser.
-   `account_type` bukan pengganti `plan_tier`.
-   Theme adalah presentation layer, bukan mekanisme akses fitur.
-   Gunakan ThemeProvider yang sudah ada setelah diaudit.
-   Gunakan shared components dengan semantic CSS variables.
-   Jangan membuat `BusinessButton`, `BusinessCard`, dan duplikasi
    komponen lain bila komponen bersama dapat menerima token theme.
-   Jangan menjadikan Business tokens sebagai global defaults.
-   Jangan mengubah Starter, Plus, atau Pro ketika mengimplementasikan
    Business.
-   Jika tier belum tersedia, tangani loading/error state secara benar;
    jangan menganggap error API sebagai bukti tier Starter.

## 18. Rollout dan acceptance criteria

### Sebelum coding

1.  Audit ThemeProvider, tier resolver, `src/config/plans.ts`,
    subscription state, AppLayout, dan shared components.
2.  Verifikasi mapping `agency` ke Business.
3.  Inventarisasi halaman internal dan publik.
4.  Audit hardcoded colors dan konflik light/dark.
5.  Ambil screenshot baseline Starter, Plus, dan Pro sebelum perubahan.

### Saat implementasi

1.  Terapkan Business visual tokens secara terisolasi.
2.  Terapkan visual treatment ke halaman internal yang termasuk scope.
3.  Pertahankan struktur, fitur, dan workflow.
4.  Jangan melakukan refactor besar tanpa pemetaan dampak.
5.  Jangan mengubah backend, database, billing, kuota, API, atau
    authorization.

### Setelah implementasi

-   [ ] Business terlihat Executive, bukan Pro recolor.
-   [ ] Champagne accent digunakan selektif.
-   [ ] Dark navy/charcoal memiliki surface hierarchy.
-   [ ] Tabel, form, chart, dan angka tetap mudah dibaca.
-   [ ] Semantic status colors tetap benar.
-   [ ] Public pages tidak otomatis mewarisi Business dark.
-   [ ] Theme preference dan reduced-motion dihormati.
-   [ ] Mapping `agency` ke Business diverifikasi.
-   [ ] Starter, Plus, dan Pro tidak mengalami regresi.
-   [ ] Desktop, tablet, dan mobile diuji.
-   [ ] Daftar file berubah dan halaman yang belum dimigrasikan
    dilaporkan.

## 19. Instruksi untuk AI Studio / Developer

Gunakan dokumen ini sebagai spesifikasi visual Business.

**Tahap audit wajib sebelum coding:** 1. Periksa source code aktual,
ThemeProvider, tier resolver, `src/config/plans.ts`, subscription state,
AppLayout, dan shared components. 2. Verifikasi mapping internal
`agency` ke Business. 3. Identifikasi halaman internal vs public-facing.
4. Laporkan konflik dengan implementasi Starter, Plus, dan Pro yang saat
ini sudah ada. 5. Buat daftar file dan komponen terdampak serta rencana
implementasi bertahap. 6. Jangan langsung melakukan refactor besar
sebelum dampaknya dipetakan.

**Saat implementasi:** - Fokus hanya pada Business visual experience. -
Pertahankan visual Starter, Plus, dan Pro. - Gunakan semantic CSS
variables dan shared component architecture. - Jangan mengubah business
logic, billing, quota, database, API, atau authorization. - Jangan
mengubah identifier internal `agency`. - Jangan menghapus preferensi
light/dark. - Jangan menerapkan Business dark ke halaman publik tanpa
keputusan produk. - Jangan menyatakan selesai hanya karena warna canvas
dan tombol berubah.

**Laporan akhir wajib:** - File yang berubah. - Halaman/komponen yang
telah dan belum dimigrasikan. - Screenshot dashboard Business dan
halaman operasional pada desktop dan mobile. - Screenshot perbandingan
tier pada halaman yang sama. - Hasil pemeriksaan contrast, responsive,
reduced-motion, dan performance. - Verifikasi bahwa Starter, Plus, dan
Pro tidak mengalami regresi.

------------------------------------------------------------------------

## 20. Keputusan visual final

**Business = Executive.**

Deep navy/charcoal layered surfaces, champagne accent yang selektif,
typography yang tegas, data hierarchy yang presisi, dan motion yang
tenang.

**Prinsip final:** Business should feel composed, authoritative, and
built for organizational control --- never ornamental, noisy, or
difficult to read.
