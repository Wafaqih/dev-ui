# Perluasan Sistem Tema Imersif (Immersive Theme System)

Rencana pengembangan ini memperluas fitur tema Forbuz dari sekadar pergantian warna dan font menjadi transformasi visual menyeluruh (bentuk card, efek glow, tekstur latar, border, dan atmosfer UI) sekaligus mempertahankan **Tema Default Forbuz** sebagai pilihan utama yang bersih dan profesional.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Keputusan utama yang dikonfirmasi:
> 1. **Tema Default Tetap Ada**: Tema standar Forbuz (Biru profesional, surface putih bersih, tipografi standar) tetap dipertahankan sebagai opsi bawaan (*default*).
> 2. **Transformasi Menyeluruh**: Tema baru tidak hanya mengganti warna, tetapi juga mengubah bentuk geometri (rounded vs sharp), efek cahaya (*glow* / *shadow*), dan tekstur permukaan UI.

- **Confirmed Decision**: Menyediakan 5 varian tema utama:
  1. **Default Forbuz** (Clean, Professional SaaS)
  2. **Futuristik Sci-Fi** (Modern Clean, Holographic Glow)
  3. **Cyberpunk Neon** (High Contrast, Neon Magenta & Cyan)
  4. **Kertas Organik (Craft Paper)** (Warm Sepia, Vintage Document)
  5. **Minimalis Zen (Japandi)** (Calm Natural, Soft Rounded)

---

## 1. Overview & Core Concept

- **What It Does**: Memberikan kebebasan kepada pengguna untuk mengubah atmosfer visual aplikasi Forbuz secara total sesuai preferensi kerja mereka, mulai dari nuansa profesional bersih hingga tema kreatif yang imersif.
- **Target Audience**: Semua pengguna Forbuz yang menyukai kustomisasi estetika antarmuka kerja.
- **Key Value**: Pengalaman pengguna yang personal, menarik, dan tidak monoton, tanpa mengorbankan keterbacaan atau aksesibilitas (WCAG AA).

---

## 2. User Experience & Visual Design

### 5 Varian Tema Detail:
1. **Default Forbuz**:
   - *Aesthetic*: Modern SaaS, bersih, profesional.
   - *Token/Style*: Latar canvas netral `#f8fafc`, aksen brand blue `#0063ff`, sudut card `rounded-2xl`, shadow halus.
2. **Futuristik Sci-Fi**:
   - *Aesthetic*: Tech-forward, high-tech HUD, clean glassmorphism.
   - *Token/Style*: Latar biru gelap transparan, aksen cyan/neon blue (`#3b82f6` & `#06b6d4`), efek glow tipis (`box-shadow: 0 0 20px rgba(6,182,212,0.15)`), sudut card agak tegas (`rounded-xl`).
3. **Cyberpunk Neon**:
   - *Aesthetic*: High-contrast neon dystopian, bold dark.
   - *Token/Style*: Latar hitam legam (`#050505`), aksen neon magenta (`#ff007f`) dan cyan (`#00f0ff`), efek pendaran cahaya kuat pada tombol utama dan border aktif.
4. **Kertas Organik (Craft Paper)**:
   - *Aesthetic*: Vintage document, tactile craft.
   - *Token/Style*: Latar krem kertas hangat (`#fbf8f4`), aksen terakota/cokelat tua (`#9a3412`), border tipis seperti goresan tinta, nuansa hangat dan tenang.
5. **Minimalis Zen (Japandi)**:
   - *Aesthetic*: Natural balance, calm & airy.
   - *Token/Style*: Latar putih gading lembut (`#f9fafb`), aksen hijau sage/batu alam (`#059669`), sudut card sangat membulat (`rounded-3xl`), minim border, mengandalkan *whitespace*.

---

## 3. Key Product Decisions & Trade-Offs

- **State Management & Persistence**: Diperluas pada `ThemeContext` dan `src/config/themes.ts` dengan mendefinisikan atribut `data-theme-style` (selain `data-color-theme` dan `data-font-theme`), serta disinkronkan ke PostgreSQL via `/api/users/me/theme`.
- **Accessibility & Contrast**: Memastikan setiap tema baru tetap mempertahankan kontras teks yang memenuhi standar keterbacaan tinggi di mode terang maupun gelap.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────┐
│               ThemeCustomizerModal.tsx                 │
│         (User selects Style / Color / Font)            │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│                 ThemeContext.tsx                       │
│  - Updates document.documentElement.dataset            │
│  - Persists to localStorage & syncs to backend         │
└──────────────────────────┬─────────────────────────────┘
                           │
                           ▼
┌────────────────────────────────────────────────────────┐
│                   src/index.css                        │
│   [data-theme-style="futuristik"] / [data-theme-style...]│
│   - Custom CSS variables (--fb-card-radius, --glow)   │
│   - Specialized box-shadows, borders, and backdrop-blur│
└────────────────────────────────────────────────────────┘
```
