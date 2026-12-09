# FORBUZ PRO --- PREMIUM PROFESSIONAL VISUAL EXPERIENCE

**Dokumen:** `FORBUZ_PRO_VISUAL_SPEC.md`\
**Versi:** 1.0\
**Status:** Proposed --- menunggu validasi terhadap source code aktual\
**Produk:** Forbuz\
**Tier visual:** Pro\
**Visual personality:** Premium Professional\
**Tagline pengalaman:** Confident, polished, precise.

------------------------------------------------------------------------

## 1. Tujuan

Dokumen ini menetapkan spesifikasi visual khusus tier Pro dalam sistem
**Full Visual Differentiation** Forbuz.

Pro merupakan representasi visual utama Forbuz: polished, profesional,
percaya diri, dan matang. Arah visualnya menggunakan cool blue-white
canvas, blue-indigo identity, hero gradient, layered white surfaces, dan
micro-interaction yang presisi.

Pro harus berbeda jelas dari Starter dan Plus. Perbedaannya bukan
sekadar mengganti aksen hijau Plus menjadi biru, tetapi mengubah
keseluruhan visual hierarchy, treatment hero, depth, surface layering,
dan motion.

## 2. Positioning dan Visual Personality

**Positioning:** A polished workspace for serious project operations.

**Karakter utama:** - Premium - Confident - Polished - Professional -
Precise - Layered

**Kesan yang harus muncul:** pengguna merasakan workspace profesional
yang matang untuk mengelola pekerjaan dan operasional proyek. Tampilan
memiliki kedalaman dan hierarchy yang lebih kuat, tetapi tetap tenang,
terstruktur, dan mudah dibaca.

### 2.1 Prinsip visual

1.  **Confident blue-indigo:** biru menjadi identitas utama; indigo
    menjadi aksen pendukung.
2.  **Layered hierarchy:** gunakan surface dan elevation untuk membangun
    struktur informasi.
3.  **Hero-led experience:** area hero dapat menjadi focal point pada
    dashboard dan ringkasan penting.
4.  **Polished details:** border, shadow, icon container, dan focus
    state harus presisi.
5.  **Controlled expression:** gradient dan ambient glow digunakan
    secara selektif.
6.  **Data clarity:** visual premium tidak boleh mengurangi keterbacaan
    data.

### 2.2 Perbedaan antar-tier

  -----------------------------------------------------------------------
  Aspek             Starter           Plus              Pro
  ----------------- ----------------- ----------------- -----------------
  Atmosfer          Neutral,          Fresh, dynamic    Cool, premium,
                    essential                           polished

  Identitas         Slate             Emerald           Blue-indigo

  Background        Neutral canvas    Green-tinted      Cool blue-white
                                      canvas            canvas

  Hero              Minimal           Soft highlight    Expressive
                                                        blue-indigo
                                                        gradient

  Card              Flat border       Soft elevation    Layered elevation

  Shadow            Minimal           Green-tinted soft Blue-tinted
                                                        refined

  Icon container    Neutral           Soft green        Soft blue

  Button            Slate solid       Emerald           Blue-indigo

  Motion            Direct            Lively            Fluid, precise

  Data hierarchy    Functional        Responsive        Strong and
                                                        deliberate
  -----------------------------------------------------------------------

Pro tidak boleh menjadi Plus dengan warna biru. Hero treatment,
layering, hierarchy, dan polished interaction adalah pembeda utamanya.

------------------------------------------------------------------------

## 3. Color System

Palet berikut mengikuti arah visual pada dokumen induk
`FORBUZ_TIER_VISUAL_SYSTEM.md`. Nilai tetap harus divalidasi terhadap
implementasi dan contrast requirement.

  Token                      Nilai       Fungsi
  -------------------------- ----------- -------------------------
  `--pro-accent`             `#2563EB`   Aksen utama
  `--pro-accent-strong`      `#1D4ED8`   Tombol dan active state
  `--pro-accent-secondary`   `#6366F1`   Aksen indigo
  `--pro-accent-soft`        `#DBEAFE`   Icon container
  `--pro-accent-muted`       `#EFF6FF`   Surface aksen
  `--pro-canvas`             `#F4F7FF`   Background aplikasi
  `--pro-surface`            `#FFFFFF`   Card utama
  `--pro-surface-muted`      `#F8FAFF`   Secondary surface
  `--pro-surface-hover`      `#EEF4FF`   Hover/subtle surface
  `--pro-border`             `#E1EAF8`   Border standar
  `--pro-border-strong`      `#C8D8F0`   Border dengan penekanan
  `--pro-text-primary`       `#111827`   Teks utama
  `--pro-text-secondary`     `#64748B`   Teks sekunder
  `--pro-text-muted`         `#8492A6`   Metadata dan hint

### 3.1 Aturan penggunaan warna

-   Blue menjadi warna utama untuk primary action, active navigation,
    selected state, dan data highlight.
-   Indigo menjadi aksen pendukung, bukan warna yang dipakai merata.
-   Soft blue digunakan pada icon container dan secondary highlight.
-   Canvas menggunakan cool blue-white, bukan biru jenuh.
-   Teks utama tetap neutral/dark.
-   Status success, warning, danger, dan info tetap menggunakan semantic
    color global.
-   Pastikan kombinasi teks putih dengan blue/indigo memenuhi WCAG AA;
    gunakan `#1D4ED8` bila diperlukan untuk primary action.

------------------------------------------------------------------------

## 4. Background dan Page Canvas

### 4.1 Arah visual

Pro menggunakan **cool blue-white canvas**: - Background utama:
`#F4F7FF`. - Konten utama: white surfaces. - Dashboard boleh memakai
ambient radial gradient biru-indigo dengan opacity rendah. - Hero/banner
utama dapat menggunakan gradient `#2563EB → #4F6EF7 → #6366F1`. -
Dekorasi geometris abstrak dapat ditempatkan pada hero, bukan di setiap
section. - Background konten harus tetap tenang agar data mudah dibaca.

### 4.2 Aturan ambient dan gradient

-   Ambient gradient hanya untuk area yang memang menjadi focal point.
-   Hero gradient bukan background global seluruh aplikasi.
-   Ornamen geometris harus berada di belakang konten, tidak menutupi
    teks atau kontrol.
-   Hindari glow neon dan gradient berlapis-lapis.
-   Jangan menerapkan gradient ke semua card.

### 4.3 Penerapan per halaman

-   **Dashboard:** cool blue-white canvas, hero utama blue-indigo,
    summary cards berlapis.
-   **Form list:** white cards dengan border biru keabu-abuan dan hover
    elevation yang halus.
-   **Form Builder:** editor tetap fokus pada konten; blue-indigo untuk
    active tools dan selection.
-   **Live Sheet:** data grid tetap terang dan tenang; blue untuk active
    cell, selected row, dan state yang relevan.
-   **Take Item:** status dan availability jelas; blue dipakai untuk
    primary action dan progress.
-   **Recap/financial:** revenue summary dapat menjadi hero gradient;
    nominal menjadi elemen visual dominan.
-   **Account/settings:** white surfaces dengan blue selected state dan
    hierarchy yang rapi.

------------------------------------------------------------------------

## 5. Surface, Card, Border, dan Shadow

### 5.1 Card

-   Background: `#FFFFFF`.
-   Border: `1px solid #E1EAF8`.
-   Radius: 16--20px.
-   Gunakan layering sesuai hierarchy informasi.
-   Card utama dapat memiliki shadow lembut.
-   Card sekunder boleh flat jika tidak membutuhkan elevation.
-   Interactive card dapat meningkatkan elevation ketika hover.
-   Jangan memberi semua card shadow yang sama.

### 5.2 Shadow

  ----------------------------------------------------------------------------------------
  Token                     Nilai awal                             Penggunaan
  ------------------------- -------------------------------------- -----------------------
  `--pro-shadow-none`       `none`                                 Layout flat

  `--pro-shadow-card`       `0 4px 16px rgba(37, 99, 235, .06)`    Card utama

  `--pro-shadow-elevated`   `0 12px 32px rgba(30, 64, 175, .10)`   Card/section prioritas

  `--pro-shadow-hover`      `0 14px 34px rgba(30, 64, 175, .13)`   Interactive card

  `--pro-shadow-popover`    `0 12px 28px rgba(30, 64, 175, .14)`   Dropdown/popover

  `--pro-shadow-modal`      `0 20px 48px rgba(15, 23, 42, .18)`    Modal/dialog
  ----------------------------------------------------------------------------------------

Nilai shadow merupakan titik awal. Uji pada canvas aktual dan hindari
efek yang membuat semua komponen terlihat melayang.

### 5.3 Elevation hierarchy

-   Level 0: page canvas.
-   Level 1: secondary surface.
-   Level 2: primary card.
-   Level 3: elevated card dan floating control.
-   Level 4: dropdown, tooltip, popover.
-   Level 5: modal/dialog.

Elevation harus memperjelas urutan informasi dan interaksi.

------------------------------------------------------------------------

## 6. Typography dan Iconography

### 6.1 Typography

-   Pertahankan font family global Forbuz.
-   Jangan mengganti font khusus Pro.
-   Heading: weight 600--700.
-   Body: weight 400--500.
-   Label: weight 500--600.
-   Gunakan hierarchy ukuran dan weight secara konsisten.
-   Angka finansial menggunakan tabular numerals.
-   Angka nominal pada hero financial summary dapat menjadi elemen
    paling dominan.

Ukuran acuan:

  Role                                     Ukuran
  --------------------- -------------------------
  Caption/metadata                           12px
  Small text                                 13px
  Body                                       14px
  Emphasis/body large                        16px
  Section title                          18--20px
  Page title                             24--30px
  Hero metric             32--40px, sesuai layout

Gunakan type scale proyek yang sudah ada. Jangan membuat sistem
tipografi kedua.

### 6.2 Iconography

-   Gunakan icon set yang telah dipakai Forbuz (`lucide-react` menurut
    dokumentasi arsitektur).
-   Icon utama menggunakan blue atau indigo sesuai konteks.
-   Icon container menggunakan soft blue `#DBEAFE` atau `#EFF6FF`.
-   Border icon container dapat menggunakan blue tint yang lembut.
-   Ukuran, stroke, dan alignment harus konsisten.
-   Jangan menggunakan icon berwarna-warni tanpa alasan fungsional.

------------------------------------------------------------------------

## 7. Button System

### 7.1 Primary button

-   Treatment: blue solid atau blue-indigo gradient yang polished.
-   Gradient hanya untuk CTA prioritas, bukan seluruh tombol.
-   Contoh gradient:
    `linear-gradient(135deg, #2563EB 0%, #4F6EF7 55%, #6366F1 100%)`.
-   Text putih dengan kontras memadai.
-   Radius 10--12px.
-   Shadow halus dan terkontrol.
-   Hover: lift 1--2px, shadow sedikit meningkat, highlight halus.
-   Pressed: scale maksimal `0.985`.
-   Focus-visible: blue ring dengan offset yang jelas.

### 7.2 Secondary button

-   Background putih.
-   Border blue-gray lembut.
-   Text blue yang memenuhi kontras.
-   Hover memakai soft blue surface.
-   Shadow tidak wajib.

### 7.3 Tertiary / ghost button

-   Background transparan.
-   Text blue atau neutral sesuai hierarchy.
-   Hover menggunakan soft blue surface.
-   Untuk tindakan sekunder.

### 7.4 Button states

Semua tombol wajib memiliki: - Default. - Hover. - Focus-visible. -
Active/pressed. - Disabled. - Loading.

Loading state harus menjaga lebar dan alignment tombol agar layout tidak
bergeser.

------------------------------------------------------------------------

## 8. Input dan Form Controls

-   Background putih.
-   Border blue-gray lembut.
-   Radius 10--12px.
-   Focus ring blue yang jelas.
-   Hover border dapat sedikit lebih kuat.
-   Selected state memakai blue secara selektif.
-   Placeholder tetap terbaca.
-   Error, warning, dan success menggunakan semantic colors.
-   Disabled state tidak boleh kehilangan keterbacaan.
-   Tinggi kontrol dan spacing label konsisten di semua tier.

Komponen: - Text input. - Textarea. - Select/dropdown. - Checkbox. -
Radio. - Switch. - Date/time picker. - Search field. - File upload
control.

Jangan mengubah validasi atau perilaku kontrol karena perubahan tema.

------------------------------------------------------------------------

## 9. Navigation dan App Shell

### 9.1 Sidebar desktop

-   Background putih atau `#F8FAFF`.
-   Border kanan `#E1EAF8`.
-   Active item menggunakan blue-tinted surface.
-   Icon active blue.
-   Label active menggunakan blue yang cukup gelap.
-   Hover menggunakan soft blue surface.
-   Logo Forbuz tetap menggunakan aset brand resmi.
-   Struktur, label, urutan menu, dan akses tidak berubah.

### 9.2 Header/top bar

-   Surface putih.
-   Divider blue-gray tipis bila diperlukan.
-   Action icons neutral.
-   Active/selected state menggunakan blue.
-   CTA utama boleh memakai blue-indigo treatment.

### 9.3 Mobile navigation

-   Surface putih.
-   Active state soft blue.
-   Touch target tetap memadai.
-   Animasi indikator singkat dan tidak mengurangi ruang konten.

------------------------------------------------------------------------

## 10. Motion dan Interaction

Pro memiliki motion language **polished, layered, fluid**.

Gerakan harus terasa presisi dan terkontrol. Hindari animasi dekoratif
yang membuat aplikasi terasa lambat.

### 10.1 Durasi awal

  Interaksi                           Durasi
  -------------------------- ---------------
  Color/opacity transition        140--180ms
  Button hover/press           sekitar 160ms
  Card hover                      180--220ms
  Dropdown                     sekitar 180ms
  Modal entrance               sekitar 220ms
  Page transition              sekitar 180ms
  Progress value               sekitar 300ms
  Chart entrance               sekitar 300ms

Nilai merupakan starting point dan harus diuji pada perangkat aktual.

### 10.2 Easing

-   Enter: ease-out yang halus.
-   Exit: ease-in.
-   State transition: ease-in-out.
-   Gunakan spring hanya jika menghasilkan gerakan yang presisi dan
    tidak memantul berlebihan.
-   Hindari bounce/elastic yang mencolok.

### 10.3 Perilaku per interaksi

  -----------------------------------------------------------------------
  Interaksi                           Treatment
  ----------------------------------- -----------------------------------
  Button hover                        Lift 1--2px + shadow/highlight

  Button press                        Scale maksimal `0.985`

  Interactive card hover              Elevation meningkat, tanpa
                                      pergerakan berlebihan

  Navigation hover                    Blue-tinted surface

  Tab switch                          Animated indicator

  Dropdown                            Fade + scale kecil

  Modal                               Backdrop fade + blur ringan + scale

  Page transition                     Fade + translateY kecil

  Toast                               Fade/slide singkat

  Progress                            Smooth fill

  Chart                               Entrance singkat saat pertama
                                      tampil

  Skeleton                            Shimmer lembut
  -----------------------------------------------------------------------

Jangan mengulang chart/page entrance animation pada setiap React
re-render. Jalankan animasi hanya pada perubahan state yang bermakna.

### 10.4 Reduced motion

Hormati `prefers-reduced-motion: reduce`: - Hilangkan transform
non-esensial. - Matikan shimmer dekoratif. - Kurangi atau hilangkan page
transition. - Pertahankan feedback melalui warna, border, atau opacity.

### 10.5 Performance

-   Utamakan `opacity` dan `transform`.
-   Blur hanya digunakan secara terbatas, khususnya pada modal backdrop.
-   Hindari animasi layout mahal.
-   Jangan gunakan infinite animation dekoratif.
-   Jangan menambah library animasi baru jika `motion` yang sudah
    tersedia cukup.
-   Uji pada perangkat mobile kelas menengah ke bawah.

------------------------------------------------------------------------

## 11. Hero dan Financial Summary

Hero merupakan salah satu pembeda utama Pro.

### 11.1 Hero section

-   Dapat menggunakan gradient blue-indigo.
-   Gunakan radius dan padding yang konsisten dengan sistem card.
-   Ornamen geometris abstrak boleh berada di layer belakang.
-   Ornamen tidak boleh mengganggu keterbacaan atau interaksi.
-   CTA di atas gradient harus memiliki kontras tinggi.
-   Jangan memakai hero gradient pada setiap halaman atau setiap
    section.

### 11.2 Financial summary

-   Revenue/earnings summary dapat menjadi hero gradient.
-   Angka nominal menjadi elemen visual paling dominan.
-   Gunakan tabular numerals.
-   Informasi pendukung memakai kontras yang cukup.
-   Perubahan nominal dapat menggunakan transition singkat, bukan
    counting animation berulang.
-   Jangan mengubah formula, data, atau business logic keuangan.

------------------------------------------------------------------------

## 12. Modal, Dropdown, Tooltip, dan Feedback

### Modal

-   Surface solid putih.
-   Border blue-gray tipis.
-   Shadow elevated.
-   Backdrop fade dengan blur ringan.
-   Entrance fade + scale kecil.
-   Konten tetap terbaca; blur tidak boleh mengurangi fokus.
-   Ukuran dan perilaku mobile mengikuti standar modal Forbuz.

### Dropdown dan popover

-   Surface putih.
-   Border blue-gray.
-   Shadow floating yang terukur.
-   Selected item memakai blue indicator.
-   Hover memakai soft blue surface.
-   Posisi tidak boleh keluar viewport.

### Tooltip

-   Surface solid dengan shadow ringan.
-   Accent blue hanya pada icon/indicator.
-   Ukuran ringkas dan teks terbaca.

### Toast/notification

-   Surface putih.
-   Border dan semantic accent sesuai status.
-   Jangan mengubah semantic success, warning, danger, dan info menjadi
    blue.
-   Animasi singkat dan presisi.

------------------------------------------------------------------------

## 13. Table, Live Sheet, dan Data Visualization

Pro menggunakan hierarchy data yang kuat, tetapi data tetap menjadi
prioritas.

-   Table header memakai neutral/cool surface.
-   Row divider tipis.
-   Row hover memakai soft blue surface.
-   Selected row dan active cell memiliki indicator jelas.
-   Status approval/revision/rejected menggunakan semantic tokens.
-   Angka dan kolom finansial menggunakan tabular numerals.
-   Horizontal scroll pada mobile harus tetap berfungsi.
-   Perubahan data realtime tidak boleh memicu animasi berlebihan.
-   Chart dapat memakai blue sebagai seri utama dan indigo sebagai seri
    pendukung.
-   Pastikan seri chart tetap dapat dibedakan tanpa hanya mengandalkan
    warna.

Jangan mengubah kemampuan Live Sheet, filter, sorting, approval, atau
interaksi data.

------------------------------------------------------------------------

## 14. Loading, Empty State, dan Error State

### Loading

-   Gunakan skeleton dengan shimmer lembut.
-   Spinner dapat memakai blue.
-   Hindari shimmer tanpa batas setelah konten tersedia.
-   Loading harus memberikan konteks bila proses membutuhkan waktu.

### Empty state

-   Icon container soft blue.
-   Judul dan deskripsi tetap neutral.
-   CTA menggunakan blue.
-   Ilustrasi tidak wajib; gunakan hanya jika membantu pemahaman.

### Error state

-   Gunakan semantic danger color.
-   Jelaskan masalah dan tindakan berikutnya.
-   Jangan mengubah error menjadi blue hanya demi konsistensi tema.

------------------------------------------------------------------------

## 15. Responsive dan Accessibility

-   Desktop: cool canvas, hero terukur, layered surfaces.
-   Tablet: kurangi dekorasi hero jika ruang terbatas.
-   Mobile: hero harus tetap ringkas dan tidak mengambil terlalu banyak
    viewport.
-   Modal/popover harus tetap berada dalam viewport.
-   Target touch area kontrol utama idealnya minimal 44×44 CSS px.
-   Kontras teks normal minimal WCAG AA 4.5:1.
-   Teks besar minimal 3:1.
-   Focus-visible wajib jelas.
-   Warna tidak boleh menjadi satu-satunya pembawa informasi.
-   `prefers-reduced-motion` wajib didukung.
-   Pastikan teks putih pada gradient hero tetap memenuhi kontras.

------------------------------------------------------------------------

## 16. Implementasi Teknis

### 16.1 Prinsip

Dokumentasi arsitektur Forbuz mencatat React 19, Vite, Tailwind CSS 4,
`lucide-react`, `motion`, dan ThemeProvider yang sudah ada.

Integrasikan Pro ke ThemeProvider/design system yang ada setelah audit.
Jangan membuat provider kedua atau menggandakan komponen.

### 16.2 Tier identifier

Identifier visual Pro direncanakan `pro`. Dokumentasi produk dan
database yang tersedia memetakan tier berbayar: - Starter → `starter` -
Plus → `pic` - Pro → `creator` - Business → `agency`

Dengan demikian, mapping Pro ke identifier billing saat ini adalah
`creator`. Verifikasi kembali pada `src/config/plans.ts`, subscription
resolver, dan data produksi sebelum implementasi.

**Jangan mengubah identifier database/billing menjadi `pro` hanya demi
nama visual.** Pisahkan nama tampilan tier dari identifier internal yang
sudah digunakan sistem.

Jangan menentukan tier hanya dari `account_type`, query string, atau
localStorage. Gunakan subscription state tervalidasi backend.

### 16.3 Semantic CSS variables

Contoh awal:

``` css
[data-tier="pro"] {
  --tier-accent: #2563EB;
  --tier-accent-strong: #1D4ED8;
  --tier-accent-secondary: #6366F1;
  --tier-accent-soft: #DBEAFE;
  --tier-accent-muted: #EFF6FF;

  --app-canvas: #F4F7FF;
  --surface-1: #FFFFFF;
  --surface-2: #F8FAFF;
  --surface-3: #EEF4FF;

  --border-default: #E1EAF8;
  --border-strong: #C8D8F0;

  --text-primary: #111827;
  --text-secondary: #64748B;
  --text-muted: #8492A6;

  --shadow-card: 0 4px 16px rgba(37, 99, 235, .06);
  --shadow-elevated: 0 12px 32px rgba(30, 64, 175, .10);
  --shadow-hover: 0 14px 34px rgba(30, 64, 175, .13);
  --shadow-popover: 0 12px 28px rgba(30, 64, 175, .14);
  --shadow-modal: 0 20px 48px rgba(15, 23, 42, .18);

  --radius-card: 18px;

  --motion-fast: 160ms;
  --motion-normal: 200ms;
  --motion-enter: 220ms;
}
```

Snippet ini merupakan referensi awal. Selaraskan nama token dengan
sistem aktual dan lakukan contrast validation.

### 16.4 Component rule

Komponen membaca semantic tokens seperti: - `--app-canvas` -
`--surface-1` - `--surface-2` - `--border-default` - `--tier-accent` -
`--tier-accent-secondary` - `--shadow-card` - `--shadow-elevated` -
`--motion-fast` - `--motion-normal`

Jangan menulis conditional tier di setiap komponen. Jangan membuat
salinan komponen khusus Pro jika komponen bersama dapat menangani
variasi melalui tokens.

### 16.5 Light/dark preference

Dokumentasi induk merekomendasikan Starter, Plus, dan Pro menggunakan
light appearance sebagai default tier. Audit perilaku ThemeProvider dan
preferensi pengguna sebelum implementasi.

Jangan menghapus preferensi pengguna secara diam-diam. Jika dark mode
didukung, buat pasangan token Pro Dark yang dirancang dengan sengaja,
bukan sekadar membalik warna.

------------------------------------------------------------------------

## 17. Scope Penerapan

Terapkan Pro visual experience pada seluruh halaman internal yang
menggunakan AppLayout, termasuk: - Dashboard. - Form list dan form
management. - Form builder dan template builder. - Form preview
internal. - Live Sheet pemilik. - Take Item management. - Submitted
forms dan submission detail. - Recap/financial. - Account, billing, dan
team management. - Shared components: sidebar, header, button, input,
card, modal, dropdown, tabs, table, toast, tooltip, loading, skeleton,
empty/error states.

Halaman publik seperti public form fill, public Take Item, public
profile, invite, dan shared Live Sheet harus diaudit secara terpisah.
Jangan otomatis menerapkan tema privat pemilik ke halaman publik tanpa
keputusan produk.

------------------------------------------------------------------------

## 18. Tahapan Implementasi

### Phase 1 --- Audit

-   Audit ThemeProvider dan preferensi light/dark.
-   Audit tier resolver dan subscription state.
-   Audit AppLayout dan shared components.
-   Inventarisasi warna hardcoded.
-   Ambil screenshot baseline desktop/mobile.
-   Bandingkan baseline Starter dan Plus dengan target Pro.
-   Verifikasi mapping `creator` → tampilan Pro.

### Phase 2 --- Pro foundation

-   Implementasikan token Pro.
-   Integrasikan ke provider yang ada.
-   Buat preview/sandbox untuk membandingkan Starter, Plus, dan Pro pada
    halaman yang sama.
-   Uji hero, card, button, input, modal, sidebar, table, progress,
    chart, dan loading.

### Phase 3 --- Page migration

-   Migrasikan dashboard terlebih dahulu.
-   Lanjutkan forms, builder, Live Sheet, Take Item, recap, account.
-   Audit public pages secara terpisah.

### Phase 4 --- QA

-   Visual regression Starter vs Plus vs Pro.
-   Responsive test.
-   Contrast/accessibility test.
-   Reduced-motion test.
-   Theme loading dan subscription transition test.
-   Regression test seluruh interaksi.
-   Uji performa hero gradient, shadow, dan backdrop blur pada mobile.

Jangan menggabungkan perubahan visual dengan refactor business logic
yang tidak diperlukan.

------------------------------------------------------------------------

## 19. Acceptance Criteria

-   [ ] Pro terasa premium, confident, polished, dan professional.
-   [ ] Perbedaan dari Starter dan Plus terlihat pada atmosphere, hero,
    layering, shadow, dan motion.
-   [ ] Cool blue-white canvas diterapkan konsisten.
-   [ ] Blue-indigo hero digunakan selektif pada area prioritas.
-   [ ] Card memiliki layered elevation yang terukur.
-   [ ] Shadow biru lembut, bukan glow berlebihan.
-   [ ] Icon container menggunakan soft blue treatment.
-   [ ] Primary CTA menggunakan blue/blue-indigo treatment.
-   [ ] Hover dan pressed states terasa presisi.
-   [ ] Modal menggunakan blur ringan dan surface solid.
-   [ ] Financial summary memiliki hierarchy angka yang kuat.
-   [ ] Chart dan Live Sheet tetap terbaca serta fungsional.
-   [ ] Semua halaman internal konsisten.
-   [ ] Tidak ada perubahan fitur, kuota, billing, API, atau
    authorization.
-   [ ] Mapping internal `creator` ke visual Pro tidak merusak billing.
-   [ ] Preferensi light/dark yang ada tidak rusak.
-   [ ] Kontras memenuhi WCAG AA.
-   [ ] Mobile layout tetap nyaman.
-   [ ] Reduced motion didukung.
-   [ ] Tidak ada gradient, blur, atau animasi yang berlebihan.
-   [ ] Screenshot halaman yang sama pada Starter, Plus, dan Pro
    tersedia untuk review.

------------------------------------------------------------------------

## 20. Instruksi untuk AI Studio

Gunakan dokumen ini bersama: - `FORBUZ_TIER_VISUAL_SYSTEM.md` -
`FORBUZ_STARTER_VISUAL_SPEC.md` - `FORBUZ_PLUS_VISUAL_SPEC.md`

Dokumen ini menjadi spesifikasi implementasi khusus Pro.

**Sebelum implementasi:** 1. Audit source code aktual, khususnya
ThemeProvider, AppLayout, shared components, theme preference, dan
sumber tier subscription. 2. Verifikasi mapping billing `creator` ke
visual tier Pro. 3. Periksa konflik antara spesifikasi ini dengan
implementasi aktual. 4. Buat daftar halaman, komponen, dan file yang
terdampak. 5. Pastikan implementasi Starter dan Plus tidak mengalami
regresi.

**Saat implementasi:** - Fokus hanya pada Pro visual experience. -
Jangan mengimplementasikan Business sekarang. - Pertahankan Starter dan
Plus sesuai spesifikasi masing-masing. - Jangan mengubah business logic,
billing, kuota, API, database, atau authorization. - Jangan mengubah
identifier internal `creator` tanpa kebutuhan migrasi yang disetujui. -
Gunakan shared component system dan semantic CSS variables. - Jangan
membuat komponen duplikat jika komponen yang ada dapat dikembangkan. -
Jangan menghapus preferensi light/dark tanpa persetujuan. - Terapkan
visual treatment secara konsisten pada halaman internal.

**Setelah implementasi:** - Laporkan file yang diubah. - Sertakan
screenshot dashboard Starter, Plus, dan Pro pada viewport yang sama. -
Sertakan screenshot halaman operasional lain. - Laporkan hasil contrast,
responsive, reduced-motion, dan performance checks. - Catat
halaman/komponen yang belum dimigrasikan. - Laporkan verifikasi mapping
`creator` ke Pro. - Jangan menyatakan selesai jika hanya warna aksen
yang berubah.

------------------------------------------------------------------------

## 21. Keputusan Final Pro

**Pro = Premium Professional.**

Pro adalah representasi visual utama Forbuz: cool blue-white canvas,
blue-indigo identity, expressive hero gradient, layered white surfaces,
refined blue-tinted shadows, soft blue icon containers, dan polished
micro-interactions.

Pro harus terasa lebih matang dan premium daripada Plus tanpa menjadi
ramai, berat, atau mengganggu pekerjaan.

**Prinsip final:** Pro feels confident, polished, and purpose-built for
serious project operations.
