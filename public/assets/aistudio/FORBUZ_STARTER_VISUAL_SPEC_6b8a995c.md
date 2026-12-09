# FORBUZ STARTER --- ESSENTIAL VISUAL EXPERIENCE

**Dokumen:** `FORBUZ_STARTER_VISUAL_SPEC.md`\
**Versi:** 1.0\
**Status:** Proposed --- menunggu validasi terhadap source code aktual\
**Produk:** Forbuz\
**Tier visual:** Starter\
**Visual personality:** Essential\
**Tagline pengalaman:** Simple, clear, dependable.

------------------------------------------------------------------------

## 1. Tujuan

Dokumen ini menetapkan spesifikasi visual khusus untuk tier Starter
dalam sistem **Full Visual Differentiation** Forbuz.

Starter bukan versi yang sengaja dibuat buruk, kuno, atau tidak nyaman.
Starter adalah pengalaman dasar Forbuz yang: - Bersih dan mudah
dipahami. - Fokus pada pekerjaan dan informasi. - Ringan secara visual
maupun performa. - Konsisten, dapat diandalkan, dan tidak
mengintimidasi. - Tetap memiliki kualitas UI/UX profesional.

Starter harus terasa berbeda dari Plus, Pro, dan Business melalui
keseluruhan visual treatment, bukan hanya warna aksen.

## 2. Positioning dan Visual Personality

**Positioning:** A clean and dependable workspace.

**Karakter utama:** - Essential - Neutral - Functional - Calm -
Lightweight - Direct

**Kesan yang harus muncul:** pengguna merasa sedang menggunakan
workspace yang rapi, praktis, dan mudah dipahami. Tidak banyak dekorasi
yang bersaing dengan konten.

### 2.1 Prinsip visual

1.  **Content first:** informasi dan tindakan utama menjadi fokus.
2.  **Flat by default:** gunakan border dan whitespace sebagai pemisah
    utama.
3.  **Neutral atmosphere:** hindari ambient gradient dan warna aksen
    yang terlalu dominan.
4.  **Minimal elevation:** shadow hanya digunakan jika membantu
    hierarchy.
5.  **Direct interaction:** feedback cepat, sederhana, dan tidak
    berlebihan.
6.  **Consistent usability:** semua fitur tetap mudah digunakan dan
    memiliki feedback yang memadai.

### 2.2 Bukan berarti

Starter tidak boleh: - Terlihat seperti aplikasi lama atau belum
selesai. - Menggunakan font kecil atau kontras rendah. - Menghilangkan
hover, focus, loading, atau feedback. - Membuat layout sengaja lebih
padat. - Memperlambat pengguna dengan animasi. - Mengurangi keterbacaan
atau aksesibilitas demi membedakan tier.

------------------------------------------------------------------------

## 3. Color System

Palet berikut merupakan **nilai awal yang diusulkan**, bukan nilai yang
sudah terbukti ada di source code. Lakukan contrast check sebelum
dirilis.

  ----------------------------------------------------------------------------
  Token                        Nilai                   Fungsi
  ---------------------------- ----------------------- -----------------------
  `--starter-accent`           `#64748B`               Aksen utama

  `--starter-accent-strong`    `#475569`               Primary action dan
                                                       active state

  `--starter-accent-soft`      `#F1F5F9`               Icon container dan soft
                                                       highlight

  `--starter-canvas`           `#F8FAFC`               Background utama
                                                       aplikasi

  `--starter-surface`          `#FFFFFF`               Card dan panel utama

  `--starter-surface-muted`    `#F8FAFC`               Surface sekunder

  `--starter-surface-hover`    `#F1F5F9`               Hover surface

  `--starter-border`           `#E2E8F0`               Border standar

  `--starter-border-strong`    `#CBD5E1`               Border dengan penekanan

  `--starter-text-primary`     `#0F172A`               Teks utama

  `--starter-text-secondary`   `#475569`               Teks sekunder

  `--starter-text-muted`       `#64748B`               Metadata dan hint
  ----------------------------------------------------------------------------

### 3.1 Aturan penggunaan warna

-   Accent slate digunakan untuk primary action, active navigation, dan
    focus indicator.
-   Jangan mewarnai seluruh card dengan accent.
-   Background halaman tetap dominan putih/neutral.
-   Status success, warning, danger, dan info menggunakan semantic color
    global, bukan dipaksa menjadi slate.
-   Disabled state harus tetap terbaca dan dapat dibedakan dari enabled
    state.
-   Jangan gunakan opacity rendah pada teks penting.

------------------------------------------------------------------------

## 4. Background dan Page Canvas

### 4.1 Arah visual

Starter menggunakan **flat neutral canvas**: - Background utama:
`#F8FAFC`. - Konten utama: putih. - Section dipisahkan melalui spacing,
divider, atau border tipis. - Tidak menggunakan radial gradient, ambient
glow, decorative blobs, atau tekstur. - Hindari background abu-abu gelap
yang membuat aplikasi terasa berat.

### 4.2 Penerapan

-   Dashboard: neutral canvas dengan panel putih.
-   Form list: neutral canvas dan card/list surface putih.
-   Form builder: workspace bersih, fokus pada editor.
-   Live Sheet: background netral, grid dan row divider jelas.
-   Recap/financial: panel putih dengan hierarchy angka yang tegas.
-   Account/settings: section putih atau neutral dengan pemisahan
    konsisten.

Jangan membuat semua halaman menjadi kumpulan card. Gunakan card hanya
saat ada kelompok informasi atau tindakan yang memang perlu dibatasi.

------------------------------------------------------------------------

## 5. Surface, Card, Border, dan Shadow

### 5.1 Card

-   Background: `#FFFFFF`.
-   Border: `1px solid #E2E8F0`.
-   Radius: 12--14px.
-   Padding mengikuti spacing scale global.
-   Tidak menggunakan gradient.
-   Tidak menggunakan glassmorphism.
-   Hindari shadow besar atau glow.

### 5.2 Shadow

Starter menggunakan elevation rendah.

  ---------------------------------------------------------------------------------------
  Token                        Nilai awal                         Penggunaan
  ---------------------------- ---------------------------------- -----------------------
  `--starter-shadow-none`      `none`                             Layout flat

  `--starter-shadow-card`      `0 1px 2px rgba(15,23,42,.04)`     Card yang memerlukan
                                                                  separation

  `--starter-shadow-popover`   `0 4px 12px rgba(15,23,42,.08)`    Dropdown/popover

  `--starter-shadow-modal`     `0 12px 32px rgba(15,23,42,.12)`   Modal/dialog
  ---------------------------------------------------------------------------------------

Shadow bukan dekorasi wajib. Jika border dan surface sudah cukup,
gunakan `none`.

### 5.3 Elevation hierarchy

-   Level 0: page canvas.
-   Level 1: card/panel.
-   Level 2: dropdown, tooltip, popover.
-   Level 3: modal/dialog.

Jangan memberi semua komponen shadow yang sama.

------------------------------------------------------------------------

## 6. Typography dan Iconography

### 6.1 Typography

-   Pertahankan font family global Forbuz yang sudah digunakan.
-   Jangan mengganti font hanya untuk Starter.
-   Heading: weight 600--700.
-   Body: weight 400--500.
-   Label: weight 500--600.
-   Metadata: gunakan ukuran yang tetap nyaman dibaca.
-   Angka finansial wajib menggunakan tabular numerals.

Ukuran acuan:

  Role                      Ukuran
  --------------------- ----------
  Caption/metadata            12px
  Small text                  13px
  Body                        14px
  Emphasis/body large         16px
  Section title           18--20px
  Page title              24--30px

Ukuran akhir harus mengikuti type scale yang telah ada di proyek; jangan
membuat sistem tipografi kedua.

### 6.2 Iconography

-   Gunakan icon set yang telah dipakai Forbuz (`lucide-react` menurut
    dokumentasi arsitektur).
-   Stroke dan ukuran konsisten.
-   Icon standar menggunakan warna slate.
-   Icon container boleh menggunakan `#F1F5F9`.
-   Jangan menggunakan ilustrasi dekoratif besar tanpa fungsi.

------------------------------------------------------------------------

## 7. Button System

### 7.1 Primary button

-   Background: `#475569`.
-   Text: putih.
-   Border: transparan atau selaras dengan background.
-   Radius: 10--12px.
-   Shadow: none atau sangat tipis.
-   Hover: background menjadi sedikit lebih gelap/terang sesuai contrast
    test.
-   Active: perubahan tone dan sedikit penekanan visual.
-   Focus-visible: outline/ring slate yang jelas.

### 7.2 Secondary button

-   Background: putih.
-   Text: `#334155`.
-   Border: `#CBD5E1`.
-   Hover: background `#F8FAFC`.
-   Tidak memakai gradient.

### 7.3 Tertiary / ghost button

-   Background transparan.
-   Text slate.
-   Hover memakai neutral surface.
-   Gunakan untuk tindakan sekunder yang tidak perlu menarik perhatian.

### 7.4 Button states

Semua tombol harus memiliki: - Default. - Hover. - Focus-visible. -
Active/pressed. - Disabled. - Loading.

Loading state harus menjaga lebar dan alignment tombol agar layout tidak
bergeser.

------------------------------------------------------------------------

## 8. Input dan Form Controls

-   Background putih.
-   Border netral `#CBD5E1` atau token border kontrol global.
-   Radius 10--12px.
-   Placeholder menggunakan muted text yang masih terbaca.
-   Focus ring slate yang jelas.
-   Error, warning, dan success menggunakan semantic colors.
-   Disabled state dibedakan melalui surface dan cursor, bukan opacity
    berlebihan.
-   Tinggi kontrol dan spacing label konsisten di semua tier.

Komponen yang termasuk: - Text input. - Textarea. - Select/dropdown. -
Checkbox. - Radio. - Switch. - Date/time picker. - Search field. - File
upload control.

Jangan mengubah validasi, format data, atau perilaku kontrol karena
perubahan tema.

------------------------------------------------------------------------

## 9. Navigation dan App Shell

### 9.1 Sidebar desktop

-   Background putih.
-   Border kanan tipis.
-   Tidak menggunakan shadow besar.
-   Logo Forbuz tetap menggunakan aset brand resmi.
-   Menu default menggunakan warna teks slate gelap.
-   Active item menggunakan background `#F1F5F9`, teks `#334155`, dan
    icon slate.
-   Hover menggunakan neutral background yang sedikit lebih kuat.
-   Struktur, label, urutan menu, dan akses tidak berubah.

### 9.2 Header/top bar

-   Surface putih atau neutral.
-   Divider tipis bila diperlukan.
-   Action icons menggunakan slate.
-   Tidak menggunakan gradient atau floating glass effect.

### 9.3 Mobile navigation

-   Prioritaskan ruang konten dan touch target.
-   Gunakan surface putih dan border netral.
-   Active item tetap menggunakan neutral slate treatment.
-   Jangan menambah dekorasi yang mengurangi ruang layar.

------------------------------------------------------------------------

## 10. Motion dan Interaction

Starter memiliki motion language **direct, subtle, efficient**.

### 10.1 Durasi awal

  Interaksi                                         Durasi
  -------------------------- -----------------------------
  Color/opacity transition                      100--120ms
  Button hover/press                            100--120ms
  Dropdown                                   sekitar 120ms
  Modal entrance                             sekitar 140ms
  Page transition              0--120ms atau tanpa animasi
  Progress value                             sekitar 180ms

Angka ini adalah titik awal pengujian. Sesuaikan dengan perilaku
komponen dan performa aktual.

### 10.2 Easing

-   Enter: ease-out.
-   Exit: ease-in.
-   State transition: ease-in-out.
-   Hindari bounce, elastic, overshoot, dan spring agresif.

### 10.3 Perilaku per interaksi

  -----------------------------------------------------------------------
  Interaksi                           Treatment
  ----------------------------------- -----------------------------------
  Button hover                        Perubahan warna

  Button press                        Feedback singkat, tanpa bounce

  Card hover                          Tidak bergerak; boleh ada perubahan
                                      border/surface jika clickable

  Navigation hover                    Neutral surface transition

  Tab switch                          Indicator berubah sederhana

  Dropdown                            Fade singkat

  Modal                               Fade + scale sangat kecil

  Toast                               Muncul/hilang dengan fade singkat

  Loading                             Spinner sederhana atau skeleton
                                      statis

  Progress                            Fill transition singkat
  -----------------------------------------------------------------------

### 10.4 Reduced motion

Hormati `prefers-reduced-motion: reduce`. Hilangkan gerakan non-esensial
dan pertahankan feedback melalui warna, border, atau opacity.

### 10.5 Performance

-   Utamakan `opacity` dan `transform`.
-   Hindari animasi layout yang mahal.
-   Jangan gunakan infinite animation dekoratif.
-   Jangan mengulang entrance animation pada setiap React re-render.
-   Jangan menambahkan library animasi baru hanya untuk kebutuhan
    Starter.

------------------------------------------------------------------------

## 11. Modal, Dropdown, Tooltip, dan Feedback

### Modal

-   Surface putih.
-   Border netral tipis.
-   Shadow modal terukur.
-   Backdrop neutral/dark transparan secukupnya.
-   Entrance fade + scale sangat kecil.
-   Ukuran dan perilaku mobile mengikuti standar modal Forbuz.

### Dropdown dan popover

-   Surface putih.
-   Border netral.
-   Shadow ringan.
-   Item hover memakai neutral surface.
-   Posisi tidak boleh keluar viewport.

### Tooltip

-   Neutral surface dengan teks yang terbaca.
-   Ukuran ringkas.
-   Tidak menggunakan dekorasi atau animasi berlebihan.

### Toast/notification

-   Surface putih.
-   Border dan semantic accent sesuai status.
-   Jangan mengubah warna status menjadi slate.
-   Animasi masuk/keluar singkat.

------------------------------------------------------------------------

## 12. Table, Live Sheet, dan Data Visualization

Starter mengutamakan keterbacaan dan efisiensi.

-   Table header memiliki background neutral yang halus.
-   Row divider tipis.
-   Row hover menggunakan `#F8FAFC` atau token hover.
-   Selected row harus jelas tanpa hanya mengandalkan warna.
-   Status approval/revision/rejected memakai semantic tokens.
-   Angka dan kolom finansial menggunakan tabular numerals.
-   Horizontal scroll pada mobile harus tetap berfungsi.
-   Jangan menganimasikan setiap cell ketika data realtime berubah.
-   Chart memakai palet yang mudah dibedakan dan tidak dibatasi menjadi
    slate seluruhnya.

Jangan mengurangi kemampuan Live Sheet, filter, sorting, approval, atau
interaksi data untuk alasan visual.

------------------------------------------------------------------------

## 13. Loading, Empty State, dan Error State

### Loading

-   Spinner sederhana atau skeleton statis.
-   Hindari shimmer dekoratif yang terus berjalan.
-   Loading harus memberikan konteks bila proses membutuhkan waktu.

### Empty state

-   Icon sederhana.
-   Judul jelas.
-   Deskripsi singkat.
-   CTA relevan.
-   Hindari ilustrasi besar yang tidak menambah pemahaman.

### Error state

-   Gunakan semantic danger color.
-   Jelaskan masalah dan tindakan berikutnya.
-   Jangan mengandalkan warna saja.
-   Jangan menyamarkan error sebagai empty state.

------------------------------------------------------------------------

## 14. Responsive dan Accessibility

-   Desktop: neutral layout dengan whitespace cukup.
-   Tablet: pertahankan hierarchy, jangan memadatkan semua card.
-   Mobile: prioritaskan konten dan touch interaction.
-   Target touch area kontrol utama idealnya minimal 44×44 CSS px.
-   Kontras teks normal minimal WCAG AA 4.5:1.
-   Teks besar minimal 3:1.
-   Focus-visible wajib jelas.
-   Warna tidak boleh menjadi satu-satunya pembawa informasi.
-   `prefers-reduced-motion` wajib didukung.
-   Jangan menghilangkan outline tanpa pengganti.

------------------------------------------------------------------------

## 15. Implementasi Teknis

### 15.1 Prinsip

Dokumentasi arsitektur Forbuz mencatat: - React 19 + Vite. - Tailwind
CSS 4. - `lucide-react`. - `motion`. - `ThemeProvider` sudah dipasang di
entry/provider tree.

Karena itu, integrasikan Starter theme ke ThemeProvider/design system
yang sudah ada setelah audit. Jangan membuat provider kedua tanpa alasan
teknis.

### 15.2 Tier identifier

Identifier visual Starter adalah `starter`. Tetap verifikasi sumber tier
efektif dari subscription/billing state yang sudah ada. Jangan
menentukan tier hanya dari `account_type`, query string, atau
localStorage.

### 15.3 Semantic CSS variables

Contoh awal:

``` css
[data-tier="starter"] {
  --tier-accent: #64748B;
  --tier-accent-strong: #475569;
  --tier-accent-soft: #F1F5F9;

  --app-canvas: #F8FAFC;
  --surface-1: #FFFFFF;
  --surface-2: #F8FAFC;
  --surface-3: #F1F5F9;

  --border-default: #E2E8F0;
  --border-strong: #CBD5E1;

  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #64748B;

  --shadow-card: 0 1px 2px rgba(15, 23, 42, .04);
  --shadow-popover: 0 4px 12px rgba(15, 23, 42, .08);
  --shadow-modal: 0 12px 32px rgba(15, 23, 42, .12);

  --radius-card: 14px;

  --motion-fast: 120ms;
  --motion-normal: 150ms;
  --motion-enter: 140ms;
}
```

Snippet ini adalah referensi implementasi. Selaraskan nama token dengan
sistem yang ditemukan saat audit.

### 15.4 Component rule

Komponen membaca semantic tokens seperti `--surface-1`,
`--border-default`, `--shadow-card`, dan `--tier-accent`.

Jangan menulis conditional tier di setiap komponen. Jangan membuat
salinan komponen khusus Starter bila komponen bersama dapat menangani
variasi melalui tokens.

### 15.5 Light/dark preference

Dokumentasi arsitektur mencatat ThemeProvider dan endpoint preferensi
tema user (`PATCH /users/me/theme`). Audit perilaku yang sudah ada
sebelum menetapkan prioritas tier theme dan preferensi light/dark.

Untuk Starter, default appearance adalah light neutral. Jangan menghapus
atau menimpa preferensi pengguna secara diam-diam. Jika light/dark tetap
didukung, sediakan pasangan token Starter Dark yang dirancang dengan
sengaja, bukan sekadar membalik warna.

------------------------------------------------------------------------

## 16. Scope Penerapan

Terapkan Starter visual experience pada seluruh halaman internal yang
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

## 17. Tahapan Implementasi

### Phase 1 --- Audit

-   Audit ThemeProvider dan preferensi light/dark.
-   Audit tier resolver dan subscription state.
-   Audit AppLayout dan shared components.
-   Inventarisasi warna hardcoded.
-   Ambil screenshot baseline desktop/mobile.

### Phase 2 --- Starter foundation

-   Implementasikan token Starter.
-   Integrasikan ke provider yang ada.
-   Buat preview/sandbox satu halaman.
-   Uji button, card, input, modal, sidebar, table, dan loading.

### Phase 3 --- Page migration

-   Migrasikan dashboard terlebih dahulu.
-   Lanjutkan forms, builder, Live Sheet, Take Item, recap, account.
-   Audit public pages secara terpisah.

### Phase 4 --- QA

-   Visual regression.
-   Responsive test.
-   Contrast/accessibility test.
-   Reduced-motion test.
-   Theme loading dan subscription transition test.
-   Regression test seluruh interaksi.

Jangan menggabungkan perubahan visual dengan refactor business logic
yang tidak diperlukan.

------------------------------------------------------------------------

## 18. Acceptance Criteria

-   [ ] Starter terasa clean, neutral, functional, dan dependable.
-   [ ] Background netral tanpa ambient gradient dekoratif.
-   [ ] Card flat dengan border tipis dan shadow minimal.
-   [ ] Tombol menggunakan slate solid/outlined/ghost sesuai hierarchy.
-   [ ] Hover dan focus memiliki feedback yang jelas.
-   [ ] Animasi cepat, sederhana, dan tidak mengganggu.
-   [ ] Modal, dropdown, toast, tooltip, dan loading mengikuti Starter
    treatment.
-   [ ] Sidebar dan seluruh halaman internal konsisten.
-   [ ] Table dan Live Sheet tetap terbaca serta fungsional.
-   [ ] Tidak ada perubahan fitur, kuota, billing, API, atau
    authorization.
-   [ ] Preferensi light/dark yang ada tidak rusak.
-   [ ] Kontras memenuhi WCAG AA.
-   [ ] Mobile layout tetap nyaman.
-   [ ] Reduced motion didukung.
-   [ ] Tidak ada warna hardcoded yang menyebabkan halaman tampak campur
    tema.
-   [ ] Screenshot dashboard dan minimal satu halaman operasional
    tersedia untuk review.

------------------------------------------------------------------------

## 19. Instruksi untuk AI Studio

Gunakan dokumen ini sebagai spesifikasi visual Starter.

**Sebelum implementasi:** 1. Audit source code aktual, khususnya
ThemeProvider, AppLayout, shared components, theme preference, dan
sumber tier subscription. 2. Periksa apakah token/komponen serupa sudah
tersedia. 3. Laporkan konflik antara dokumen dan implementasi aktual. 4.
Verifikasi bahwa identifier tier efektif Starter memang `starter`. 5.
Buat rencana file yang akan diubah.

**Saat implementasi:** - Fokus hanya pada Starter visual experience. -
Jangan mengimplementasikan Plus, Pro, atau Business sekarang. - Jangan
mengubah business logic, billing, kuota, API, database, atau
authorization. - Jangan membuat ulang komponen yang sudah ada jika dapat
diperluas dengan semantic tokens. - Jangan menghapus preferensi
light/dark tanpa persetujuan. - Pertahankan seluruh fungsi dan perilaku
UI. - Terapkan visual treatment secara konsisten pada halaman internal.

**Setelah implementasi:** - Laporkan file yang diubah. - Sertakan
screenshot dashboard Starter desktop dan mobile. - Sertakan screenshot
halaman operasional lain. - Laporkan hasil contrast, responsive, dan
reduced-motion checks. - Catat halaman/komponen yang belum
dimigrasikan. - Jangan menyatakan selesai jika hanya warna aksen yang
berubah.

------------------------------------------------------------------------

## 20. Keputusan Final Starter

**Starter = Essential.**

Starter adalah Forbuz dalam bentuk paling bersih dan fungsional: neutral
canvas, white surfaces, subtle borders, minimal shadow, slate controls,
direct interactions, dan motion yang singkat.

Perbedaan Starter harus terasa melalui keseluruhan atmosfer dan
interaksi, tetapi kualitas usability, aksesibilitas, dan kelengkapan
fitur tetap profesional.
