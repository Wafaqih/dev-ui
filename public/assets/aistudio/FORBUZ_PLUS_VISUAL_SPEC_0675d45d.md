# FORBUZ PLUS --- DYNAMIC VISUAL EXPERIENCE

**Dokumen:** `FORBUZ_PLUS_VISUAL_SPEC.md`\
**Versi:** 1.0\
**Status:** Proposed --- menunggu validasi terhadap source code aktual\
**Produk:** Forbuz\
**Tier visual:** Plus\
**Visual personality:** Dynamic\
**Tagline pengalaman:** Fresh, responsive, productive.

------------------------------------------------------------------------

## 1. Tujuan

Dokumen ini menetapkan spesifikasi visual khusus untuk tier Plus dalam
sistem **Full Visual Differentiation** Forbuz.

Plus harus terasa sebagai peningkatan visual yang nyata dibandingkan
Starter. Peningkatan tersebut tidak boleh hanya berupa pergantian warna
slate menjadi hijau. Perbedaannya harus tampak pada: - Atmosfer
background. - Surface dan elevation card. - Shadow dan border
treatment. - Tombol dan kontrol interaktif. - Icon container dan
highlight. - Hover, pressed, focus, dan loading states. - Motion dan
transisi. - Treatment progress dan data visualization.

Plus tetap harus mempertahankan usability, aksesibilitas, dan
konsistensi brand Forbuz.

## 2. Positioning dan Visual Personality

**Positioning:** A more active and energetic workspace.

**Karakter utama:** - Fresh - Dynamic - Productive - Responsive -
Optimistic - Approachable

**Kesan yang harus muncul:** pengguna merasakan workspace yang lebih
hidup, responsif, dan progresif. Antarmuka terasa lebih aktif daripada
Starter, tetapi tetap profesional dan tidak berlebihan.

### 2.1 Prinsip visual

1.  **Soft energy:** hijau menjadi identitas, bukan warna dominan di
    semua elemen.
2.  **Gentle depth:** card dan panel memiliki soft elevation yang
    terukur.
3.  **Responsive feedback:** interaksi memberi feedback visual yang
    terasa.
4.  **Progressive motion:** animasi membantu pengguna memahami perubahan
    state.
5.  **Fresh atmosphere:** gunakan green-tinted canvas dan highlight
    secara selektif.
6.  **Content first:** efek visual tidak boleh mengalahkan informasi.

### 2.2 Perbedaan dari Starter

  Aspek            Starter          Plus
  ---------------- ---------------- ------------------------------
  Atmosfer         Neutral, flat    Fresh, softly tinted
  Background       Neutral canvas   Green ambient tint
  Card             Flat border      Soft elevation
  Shadow           Minimal          Lebih terasa, tetap lembut
  Border           Neutral gray     Green-gray tint
  Button           Solid slate      Emerald, gradient selektif
  Hover            Color change     Color change + subtle lift
  Modal            Simple fade      Fade + scale lebih smooth
  Progress         Functional       Animated fill
  Icon container   Neutral          Soft green
  Motion           Direct           Responsive dan lebih dinamis

Plus bukan berarti semua komponen harus berwarna hijau atau bergerak.

------------------------------------------------------------------------

## 3. Color System

Palet berikut merupakan **nilai awal yang diusulkan**, bukan nilai yang
sudah terbukti ada di source code. Lakukan contrast check sebelum
dirilis.

  Token                     Nilai       Fungsi
  ------------------------- ----------- ---------------------------------
  `--plus-accent`           `#059669`   Aksen utama
  `--plus-accent-strong`    `#047857`   Primary action dan active state
  `--plus-accent-deep`      `#065F46`   Hover/strong emphasis
  `--plus-accent-soft`      `#D1FAE5`   Icon container
  `--plus-accent-muted`     `#ECFDF5`   Soft surface
  `--plus-canvas`           `#F5FBF8`   Background utama aplikasi
  `--plus-surface`          `#FFFFFF`   Card dan panel utama
  `--plus-surface-muted`    `#F0FDF4`   Secondary surface
  `--plus-surface-hover`    `#ECFDF5`   Hover surface
  `--plus-border`           `#DCEFE5`   Border standar
  `--plus-border-strong`    `#B7DCC9`   Border dengan penekanan
  `--plus-text-primary`     `#10251D`   Teks utama
  `--plus-text-secondary`   `#52685D`   Teks sekunder
  `--plus-text-muted`       `#64776D`   Metadata dan hint

### 3.1 Aturan penggunaan warna

-   Emerald digunakan untuk primary action, active navigation, progress,
    dan aksen yang relevan.
-   Green soft digunakan untuk icon container dan highlight sekunder.
-   Canvas boleh memiliki green tint yang sangat tipis.
-   Jangan menggunakan emerald jenuh sebagai background luas.
-   Jangan mewarnai semua card dengan hijau.
-   Status success, warning, danger, dan info tetap menggunakan semantic
    color global.
-   Pastikan teks putih pada emerald memenuhi kontras yang diperlukan;
    gunakan `--plus-accent-strong` untuk teks putih jika accent utama
    tidak cukup kontras.

------------------------------------------------------------------------

## 4. Background dan Page Canvas

### 4.1 Arah visual

Plus menggunakan **fresh soft-tinted canvas**: - Background utama:
`#F5FBF8`. - Surface konten: putih. - Area dashboard boleh memiliki
radial green tint dengan opacity rendah. - Tidak menggunakan glow
neon. - Tidak menggunakan gradient kuat pada seluruh halaman. - Section
tetap dipisahkan dengan whitespace dan surface hierarchy.

Contoh arah ambient: - Green tint lembut di area header/dashboard. -
Bagian konten utama tetap putih atau near-white. - Gradient hanya
digunakan pada area highlight yang memang memerlukan penekanan.

### 4.2 Penerapan

-   Dashboard: green ambient tint ringan dan summary card dengan soft
    elevation.
-   Form list: card putih dengan border green-gray.
-   Form builder: canvas tetap bersih; active controls memakai emerald.
-   Live Sheet: neutral/white grid dengan emerald untuk active state dan
    progress.
-   Recap/financial: white surfaces dengan emerald sebagai highlight
    selektif.
-   Account/settings: panel putih dan soft green selected state.

Jangan menjadikan seluruh halaman berwarna hijau pucat sehingga kontras
antar-area hilang.

------------------------------------------------------------------------

## 5. Surface, Card, Border, dan Shadow

### 5.1 Card

-   Background: `#FFFFFF`.
-   Border: `1px solid #DCEFE5`.
-   Radius: 14--16px.
-   Shadow lembut dan lebih terlihat daripada Starter.
-   Hover card interaktif dapat mengalami lift kecil.
-   Card non-interaktif tidak harus memiliki hover animation.
-   Tidak menggunakan glassmorphism sebagai treatment default.

### 5.2 Shadow

  -------------------------------------------------------------------------------------
  Token                     Nilai awal                          Penggunaan
  ------------------------- ----------------------------------- -----------------------
  `--plus-shadow-none`      `none`                              Layout flat

  `--plus-shadow-card`      `0 4px 14px rgba(16,185,129,.07)`   Card default

  `--plus-shadow-hover`     `0 8px 20px rgba(16,185,129,.11)`   Interactive card

  `--plus-shadow-popover`   `0 8px 22px rgba(15,60,42,.12)`     Dropdown/popover

  `--plus-shadow-modal`     `0 16px 40px rgba(15,60,42,.16)`    Modal/dialog
  -------------------------------------------------------------------------------------

Nilai shadow harus diuji pada background aktual. Jika tint hijau membuat
shadow sulit terlihat, sesuaikan opacity tanpa membuatnya terlalu pekat.

### 5.3 Elevation hierarchy

-   Level 0: page canvas.
-   Level 1: card/panel.
-   Level 2: interactive/hover card.
-   Level 3: dropdown, tooltip, popover.
-   Level 4: modal/dialog.

Gunakan elevation berdasarkan fungsi, bukan memberi shadow besar ke
semua elemen.

------------------------------------------------------------------------

## 6. Typography dan Iconography

### 6.1 Typography

-   Pertahankan font family global Forbuz.
-   Jangan mengganti font khusus Plus.
-   Heading: weight 600--700.
-   Body: weight 400--500.
-   Label: weight 500--600.
-   Metadata tetap terbaca.
-   Angka finansial menggunakan tabular numerals.

Ukuran acuan:

  Role                      Ukuran
  --------------------- ----------
  Caption/metadata            12px
  Small text                  13px
  Body                        14px
  Emphasis/body large         16px
  Section title           18--20px
  Page title              24--30px

Gunakan type scale yang sudah ada di proyek. Jangan membuat sistem
tipografi kedua.

### 6.2 Iconography

-   Gunakan icon set yang telah dipakai Forbuz (`lucide-react` menurut
    dokumentasi arsitektur).
-   Icon utama dapat memakai warna emerald.
-   Icon container memakai `#ECFDF5` atau `#D1FAE5`.
-   Gunakan border halus pada icon container bila membantu separation.
-   Ukuran dan stroke icon harus konsisten.
-   Jangan menjadikan seluruh icon hijau; gunakan warna netral untuk
    ikon sekunder.

------------------------------------------------------------------------

## 7. Button System

### 7.1 Primary button

-   Background: emerald solid atau gradient emerald ringan.
-   Gradient hanya untuk CTA prioritas, bukan semua tombol.
-   Text: putih dengan kontras memadai.
-   Radius: 10--12px.
-   Shadow sangat lembut atau none.
-   Hover: tone sedikit lebih dalam dan lift maksimal 1px.
-   Pressed: kembali ke posisi dasar dengan feedback singkat.
-   Focus-visible: ring emerald yang jelas.

Contoh gradient opsional:
`linear-gradient(135deg, #059669 0%, #047857 100%)`

### 7.2 Secondary button

-   Background: putih atau soft green.
-   Text: `#047857` atau warna yang lolos contrast check.
-   Border: `#B7DCC9` atau token kontrol.
-   Hover: soft green surface.
-   Tidak memakai shadow besar.

### 7.3 Tertiary / ghost button

-   Background transparan.
-   Text emerald atau neutral sesuai hierarchy.
-   Hover memakai green-tinted surface.
-   Digunakan untuk tindakan sekunder.

### 7.4 Button states

Semua tombol wajib memiliki: - Default. - Hover. - Focus-visible. -
Active/pressed. - Disabled. - Loading.

Loading state harus menjaga lebar dan alignment tombol agar layout tidak
bergeser.

------------------------------------------------------------------------

## 8. Input dan Form Controls

-   Background putih.
-   Border green-gray yang sangat lembut.
-   Radius 10--12px.
-   Focus ring emerald.
-   Hover border dapat sedikit lebih kuat.
-   Placeholder tetap memiliki kontras memadai.
-   Error, warning, dan success menggunakan semantic colors.
-   Disabled state tetap terbaca.
-   Tinggi kontrol dan spacing label konsisten di semua tier.

Komponen: - Text input. - Textarea. - Select/dropdown. - Checkbox. -
Radio. - Switch. - Date/time picker. - Search field. - File upload
control.

Jangan mengubah validasi atau perilaku kontrol karena perubahan tema.

------------------------------------------------------------------------

## 9. Navigation dan App Shell

### 9.1 Sidebar desktop

-   Background putih.
-   Border kanan green-gray tipis.
-   Active item memakai soft green background.
-   Icon active emerald.
-   Label active menggunakan green yang cukup gelap.
-   Hover menggunakan green-tinted surface.
-   Struktur, label, urutan menu, dan akses tetap sama.

### 9.2 Header/top bar

-   Surface putih atau near-white green tint.
-   Action icons neutral; active/selected state emerald.
-   CTA utama dapat memakai emerald.
-   Jangan membuat seluruh header menjadi gradient.

### 9.3 Mobile navigation

-   Surface putih.
-   Active state soft green.
-   Touch target tetap memadai.
-   Animasi indikator singkat dan tidak mengurangi ruang konten.

------------------------------------------------------------------------

## 10. Motion dan Interaction

Plus memiliki motion language **responsive, lively, smooth**.

Animasi harus membuat interaksi terasa lebih hidup, bukan membuat
aplikasi terasa lambat.

### 10.1 Durasi awal

  Interaksi                           Durasi
  -------------------------- ---------------
  Color/opacity transition        120--160ms
  Button hover/press           sekitar 140ms
  Card hover                      160--180ms
  Dropdown                     sekitar 150ms
  Modal entrance               sekitar 180ms
  Page transition              sekitar 140ms
  Progress value               sekitar 240ms

Angka adalah starting point dan harus diuji pada perangkat aktual.

### 10.2 Easing

-   Enter: ease-out.
-   Exit: ease-in.
-   State transition: ease-in-out.
-   Gunakan easing lembut.
-   Hindari bounce/elastic yang berlebihan.

### 10.3 Perilaku per interaksi

  Interaksi                Treatment
  ------------------------ --------------------------------------
  Button hover             Tone change + subtle lift
  Button press             Sedikit scale/press feedback
  Interactive card hover   Lift sekitar 2px + shadow meningkat
  Navigation hover         Soft green surface
  Tab switch               Animated indicator singkat
  Dropdown                 Fade + scale kecil
  Modal                    Fade + scale `0.98 → 1`
  Toast                    Fade/slide singkat
  Progress                 Smooth fill transition
  Loading                  Skeleton dengan shimmer opsional
  Chart                    Entrance singkat saat pertama tampil

Jangan menjalankan entrance animation ulang setiap React re-render.
Animasi chart hanya dijalankan ketika memang ada konteks perubahan yang
bermakna.

### 10.4 Reduced motion

Hormati `prefers-reduced-motion: reduce`: - Hilangkan lift/transform
non-esensial. - Matikan shimmer dekoratif. - Kurangi transisi. -
Pertahankan feedback melalui warna, border, atau opacity.

### 10.5 Performance

-   Utamakan `opacity` dan `transform`.
-   Hindari animasi layout mahal.
-   Jangan memakai infinite animation dekoratif.
-   Batasi jumlah elemen dengan shadow/blur.
-   Jangan menambah library animasi baru jika `motion` yang sudah
    tersedia cukup.
-   Uji pada perangkat mobile kelas menengah ke bawah.

------------------------------------------------------------------------

## 11. Modal, Dropdown, Tooltip, dan Feedback

### Modal

-   Surface putih.
-   Border green-gray tipis.
-   Shadow lebih terasa daripada Starter.
-   Backdrop tetap cukup jelas agar fokus tidak hilang.
-   Entrance fade + scale lembut.
-   Ukuran dan perilaku mobile mengikuti standar modal Forbuz.

### Dropdown dan popover

-   Surface putih.
-   Border lembut.
-   Shadow floating.
-   Item hover memakai green-tinted surface.
-   Selected item memiliki emerald indicator.
-   Posisi tidak boleh keluar viewport.

### Tooltip

-   Surface putih/neutral dengan shadow ringan.
-   Accent emerald hanya pada icon atau indicator.
-   Ukuran ringkas dan teks terbaca.

### Toast/notification

-   Surface putih.
-   Border dan semantic accent sesuai status.
-   Success tetap menggunakan semantic success token.
-   Animasi masuk/keluar singkat.

------------------------------------------------------------------------

## 12. Table, Live Sheet, dan Data Visualization

Plus dapat menggunakan visual feedback lebih dinamis, tetapi data tetap
menjadi prioritas.

-   Table header menggunakan neutral/green-tinted surface ringan.
-   Row divider green-gray tipis.
-   Row hover memakai soft green.
-   Selected row memiliki indicator yang jelas.
-   Status approval/revision/rejected memakai semantic tokens.
-   Angka dan kolom finansial menggunakan tabular numerals.
-   Horizontal scroll pada mobile harus tetap berfungsi.
-   Perubahan data realtime tidak boleh memicu animasi berlebihan.
-   Progress indicator dapat menggunakan emerald fill transition.
-   Chart dapat memakai emerald sebagai seri utama dan palet pendukung
    yang tetap mudah dibedakan.

Jangan mengubah kemampuan Live Sheet, filter, sorting, approval, atau
interaksi data.

------------------------------------------------------------------------

## 13. Loading, Empty State, dan Error State

### Loading

-   Gunakan skeleton dengan shimmer lembut hanya jika loading cukup
    lama.
-   Shimmer tidak boleh berjalan terus-menerus setelah konten tersedia.
-   Spinner dapat menggunakan emerald.
-   Loading harus memberikan konteks bila proses membutuhkan waktu.

### Empty state

-   Icon container soft green.
-   Judul dan deskripsi tetap neutral.
-   CTA menggunakan emerald.
-   Ilustrasi tidak wajib; hindari dekorasi yang tidak menambah
    pemahaman.

### Error state

-   Gunakan semantic danger color.
-   Jelaskan masalah dan tindakan berikutnya.
-   Jangan mengubah error menjadi hijau hanya demi tema.

------------------------------------------------------------------------

## 14. Responsive dan Accessibility

-   Desktop: soft ambient canvas dan card elevation terukur.
-   Tablet: kurangi dekorasi dan shadow bila ruang terbatas.
-   Mobile: prioritaskan konten, touch target, dan navigasi.
-   Modal/popover harus tetap berada dalam viewport.
-   Target touch area kontrol utama idealnya minimal 44×44 CSS px.
-   Kontras teks normal minimal WCAG AA 4.5:1.
-   Teks besar minimal 3:1.
-   Focus-visible wajib jelas.
-   Warna tidak boleh menjadi satu-satunya pembawa informasi.
-   `prefers-reduced-motion` wajib didukung.
-   Pastikan emerald pada teks kecil cukup gelap untuk background yang
    digunakan.

------------------------------------------------------------------------

## 15. Implementasi Teknis

### 15.1 Prinsip

Dokumentasi arsitektur Forbuz mencatat React 19, Tailwind CSS 4, Vite,
`lucide-react`, `motion`, dan ThemeProvider yang sudah ada.

Integrasikan Plus ke sistem yang ada setelah audit. Jangan membuat
provider kedua atau menggandakan komponen.

### 15.2 Tier identifier

Identifier visual Plus direncanakan `plus`. Dokumentasi teknis yang
tersedia sebelumnya mencatat identifier lama `pic` untuk tier yang
dipetakan ke Plus. Mapping ini harus diverifikasi pada
`src/config/plans.ts` dan subscription resolver sebelum implementasi.

Jangan mengubah identifier database/billing hanya demi nama visual. Tier
harus berasal dari subscription state tervalidasi backend.

### 15.3 Semantic CSS variables

Contoh awal:

``` css
[data-tier="plus"] {
  --tier-accent: #059669;
  --tier-accent-strong: #047857;
  --tier-accent-deep: #065F46;
  --tier-accent-soft: #D1FAE5;
  --tier-accent-muted: #ECFDF5;

  --app-canvas: #F5FBF8;
  --surface-1: #FFFFFF;
  --surface-2: #F0FDF4;
  --surface-3: #ECFDF5;

  --border-default: #DCEFE5;
  --border-strong: #B7DCC9;

  --text-primary: #10251D;
  --text-secondary: #52685D;
  --text-muted: #64776D;

  --shadow-card: 0 4px 14px rgba(16, 185, 129, .07);
  --shadow-hover: 0 8px 20px rgba(16, 185, 129, .11);
  --shadow-popover: 0 8px 22px rgba(15, 60, 42, .12);
  --shadow-modal: 0 16px 40px rgba(15, 60, 42, .16);

  --radius-card: 16px;

  --motion-fast: 140ms;
  --motion-normal: 180ms;
  --motion-enter: 180ms;
}
```

Snippet ini adalah referensi awal. Selaraskan nama token dengan sistem
yang ditemukan saat audit dan lakukan contrast validation.

### 15.4 Component rule

Komponen membaca semantic tokens seperti: - `--app-canvas` -
`--surface-1` - `--surface-2` - `--border-default` - `--tier-accent` -
`--shadow-card` - `--shadow-hover` - `--motion-fast` - `--motion-normal`

Jangan menulis conditional tier di setiap komponen. Jangan membuat
salinan komponen khusus Plus jika komponen bersama dapat menangani
variasi melalui tokens.

### 15.5 Light/dark preference

Dokumentasi arsitektur mencatat ThemeProvider dan preferensi tema user.
Plus menggunakan light appearance sebagai default visual identity. Audit
perilaku light/dark yang sudah ada sebelum implementasi.

Jangan menghapus preferensi pengguna secara diam-diam. Jika dark mode
didukung, buat pasangan token Plus Dark yang dirancang dengan sengaja,
bukan sekadar membalik warna.

------------------------------------------------------------------------

## 16. Scope Penerapan

Terapkan Plus visual experience pada seluruh halaman internal yang
menggunakan AppLayout, termasuk: - Dashboard. - Form list dan form
management. - Form builder dan template builder. - Form preview
internal. - Live Sheet pemilik. - Take Item management. - Submitted
forms dan submission detail. - Recap/financial. - Account, billing, dan
team management. - Shared components: sidebar, header, button, input,
card, modal, dropdown, tabs, table, toast, tooltip, loading, skeleton,
empty/error states.

Halaman publik seperti public form fill, public Take Item, public
profile, invite, dan shared Live Sheet harus diaudit terpisah. Jangan
otomatis menerapkan tema privat pemilik ke halaman publik tanpa
keputusan produk.

------------------------------------------------------------------------

## 17. Tahapan Implementasi

### Phase 1 --- Audit

-   Audit ThemeProvider dan preferensi light/dark.
-   Audit tier resolver dan subscription state.
-   Audit AppLayout dan shared components.
-   Inventarisasi warna hardcoded.
-   Ambil screenshot baseline desktop/mobile.
-   Bandingkan baseline Starter dan target Plus.

### Phase 2 --- Plus foundation

-   Implementasikan token Plus.
-   Integrasikan ke provider yang ada.
-   Buat preview/sandbox untuk membandingkan Starter dan Plus pada
    halaman yang sama.
-   Uji button, card, input, modal, sidebar, table, progress, dan
    loading.

### Phase 3 --- Page migration

-   Migrasikan dashboard terlebih dahulu.
-   Lanjutkan forms, builder, Live Sheet, Take Item, recap, account.
-   Audit public pages secara terpisah.

### Phase 4 --- QA

-   Visual regression Starter vs Plus.
-   Responsive test.
-   Contrast/accessibility test.
-   Reduced-motion test.
-   Theme loading dan subscription transition test.
-   Regression test seluruh interaksi.

Jangan menggabungkan perubahan visual dengan refactor business logic
yang tidak diperlukan.

------------------------------------------------------------------------

## 18. Acceptance Criteria

-   [ ] Plus terasa fresh, dynamic, productive, dan responsive.
-   [ ] Perbedaan dengan Starter terlihat pada background, surface,
    shadow, border, button, hover, dan motion.
-   [ ] Green ambient tint lembut, bukan warna dominan di semua area.
-   [ ] Card memiliki soft elevation yang terukur.
-   [ ] CTA menggunakan emerald treatment yang konsisten.
-   [ ] Interactive card memiliki lift yang halus.
-   [ ] Progress dan loading memiliki feedback yang lebih hidup.
-   [ ] Modal dan dropdown memiliki transisi lebih smooth.
-   [ ] Semua halaman internal konsisten.
-   [ ] Tidak ada perubahan fitur, kuota, billing, API, atau
    authorization.
-   [ ] Preferensi light/dark yang ada tidak rusak.
-   [ ] Kontras memenuhi WCAG AA.
-   [ ] Mobile layout tetap nyaman.
-   [ ] Reduced motion didukung.
-   [ ] Tidak ada animasi berlebihan atau performa turun.
-   [ ] Screenshot halaman yang sama pada Starter dan Plus tersedia
    untuk review.

------------------------------------------------------------------------

## 19. Instruksi untuk AI Studio

Gunakan dokumen ini sebagai spesifikasi visual Plus.

**Sebelum implementasi:** 1. Audit source code aktual, khususnya
ThemeProvider, AppLayout, shared components, theme preference, dan
sumber tier subscription. 2. Periksa apakah token/komponen serupa sudah
tersedia. 3. Laporkan konflik antara spesifikasi ini dengan implementasi
aktual. 4. Verifikasi mapping Plus ke identifier billing yang benar;
dokumentasi lama mencatat `pic` sebagai identifier sementara. 5. Buat
rencana file yang akan diubah.

**Saat implementasi:** - Fokus hanya pada Plus visual experience. -
Jangan mengimplementasikan Pro atau Business sekarang. - Pertahankan
Starter sesuai spesifikasi Starter yang telah disetujui. - Jangan
mengubah business logic, billing, kuota, API, database, atau
authorization. - Gunakan shared component system dan semantic CSS
variables. - Jangan membuat komponen duplikat jika komponen yang ada
dapat dikembangkan. - Jangan menghapus preferensi light/dark tanpa
persetujuan. - Terapkan visual treatment secara konsisten pada halaman
internal.

**Setelah implementasi:** - Laporkan file yang diubah. - Sertakan
screenshot dashboard Starter dan Plus pada viewport yang sama. -
Sertakan screenshot halaman operasional lain. - Laporkan hasil contrast,
responsive, dan reduced-motion checks. - Catat halaman/komponen yang
belum dimigrasikan. - Jangan menyatakan selesai jika hanya warna aksen
yang berubah.

------------------------------------------------------------------------

## 20. Keputusan Final Plus

**Plus = Dynamic.**

Plus adalah pengalaman Forbuz yang lebih hidup dan responsif: fresh
green-tinted canvas, white surfaces, soft elevation, emerald actions,
subtle lift, smooth transitions, dan progress feedback yang lebih
ekspresif.

Perbedaan Plus dari Starter harus terasa pada keseluruhan atmosfer dan
interaksi, bukan hanya warna aksen.

**Prinsip final:** Plus feels more dynamic, without becoming visually
noisy or functionally different.
