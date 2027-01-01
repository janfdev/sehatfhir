# DESIGN.md — SehatFHIR

Panduan desain antarmuka SehatFHIR. Dokumen terkait: [AGENTS.md](AGENTS.md),
[PRD.md](PRD.md), [TRD.md](TRD.md).

## 1. Arah desain

Klinis, tenang, dan tepercaya: permukaan terang, aksen teal medis,
tipografi bersih, banyak ruang napas. Antarmuka harus terasa seperti alat
kerja tenaga kesehatan — cepat dipindai, tidak ramai — bukan landing page
startup yang berteriak. Landing page demo boleh lebih ekspresif, tetapi
tetap satu bahasa visual dengan dashboard.

Kata kunci: **bersih, presisi, manusiawi**. Data FHIR yang teknis
ditampilkan apa adanya (mono untuk kode/endpoint), sementara bahasa UI
tetap Bahasa Indonesia yang ramah.

## 2. Fondasi

- **Framework UI:** React + Vite, Tailwind CSS 4.
- **Komponen:** shadcn/ui + Hairline UI, diinstall lewat CLI shadcn ke
  `apps/web` (`bunx --bun shadcn@latest add @hairline/<nama>`; blok Pro
  lewat `@hairline-pro/<nama>`).
- **Hero landing:** saat ini hero sederhana buatan sendiri (judul besar +
  CTA ke demo API/dashboard). Hairline Pro **Autoscale Hero**
  (`@hairline-pro/autoscale-hero`) sempat dipertimbangkan pada
  15 Des 2026 tetapi dilewati karena butuh token All-Access; registry
  `@hairline-pro` sudah terkonfigurasi di `components.json` bila nanti
  mau dipasang.
- **Ikon:** Lucide (bawaan shadcn) untuk UI klinis; jangan mencampur
  beberapa set ikon dalam satu layar.

## 3. Warna

| Token | Nilai | Pakai untuk |
| --- | --- | --- |
| Background | slate-50 / putih | Latar halaman dan kartu |
| Teks utama | slate-900 | Judul dan isi |
| Teks sekunder | slate-600 / slate-500 | Paragraf pendukung, caption |
| Aksen primer | teal-700 | Label, CTA, status aktif, tautan |
| Garis | slate-200 | Border kartu dan pemisah |
| Sukses | emerald-600 | Status sehat/selesai, indikator aktif |
| Peringatan | amber-600 | Perlu review (mis. draf SOAP menunggu dokter) |
| Bahaya | red-600 | Error validasi, aksi destruktif |

Aturan: teal adalah satu-satunya warna merek; warna status hanya untuk
makna status, bukan dekorasi. Kontras teks minimal WCAG AA.

## 4. Tipografi

- **UI/isi:** sans sistem (Inter bila dimuat) — judul tebal, tracking
  rapat untuk heading besar.
- **Kode & data FHIR:** mono untuk endpoint, ID resource, kode ICD-10,
  dan JSON.
- Skala: hero memakai Autoscale Hero (fluid), H1 36–48px, H2 24–30px,
  isi 16px, caption 14px. Jangan memakai ukuran di bawah 12px untuk
  informasi klinis.

## 5. Komponen dan pola

- **Kartu:** putih, border slate-200, radius xl, bayangan sangat halus.
- **Form EMR:** label jelas di atas field, error validasi FHIR ditampilkan
  sebagai pesan manusiawi dari `OperationOutcome`, bukan JSON mentah.
- **Draf SOAP:** selalu diberi penanda visual "Draf AI — menunggu review
  dokter" (amber) sampai disetujui; tidak pernah tampil seperti catatan
  final.
- **Status pasien/kunjungan:** badge kecil dengan warna status di atas.
- **Tabel daftar pasien:** baris lega, kolom kunci (nama, ID, kunjungan
  terakhir), pencarian nama/identifier sesuai API.
- **Keadaan kosong/loading/error:** selalu ada; jangan layar putih diam.

## 6. Aksesibilitas

- Semua kontrol bisa dijangkau keyboard dengan fokus terlihat.
- Label form terhubung ke field; ikon dekoratif `aria-hidden`.
- Animasi menghormati `prefers-reduced-motion` (termasuk hero).
- Target sentuh minimal 40px untuk aksi utama.

## 7. Yang dihindari

- Gradien mencolok, glassmorphism berat, atau animasi yang mengganggu
  pembacaan data klinis.
- Mengklaim status yang belum ada di UI (mis. badge "RBAC aktif" sebelum
  RBAC dibangun, atau label kepatuhan regulasi).
- Menampilkan data seolah pasien asli: label demo/data dummy tetap ada di
  landing dan footer.

## 8. Rujukan design system & visual (1 Jan 2027)

Landing page dibangun dari kombinasi rujukan tepercaya, bukan meniru merek:

- **shadcn/ui** (ui.shadcn.com) — fondasi komponen/token yang sudah
  terkonfigurasi di `apps/web` (CSS variables, Tailwind, Radix): token
  warna/radius satu tempat, komponen dimiliki sendiri.
- **NHS Design System** (service-manual.nhs.uk/design-system) — prinsip
  layanan kesehatan: bahasa polos untuk pengguna yang sedang cemas,
  aksesibilitas WCAG AA sebagai lantai, spacing kelipatan 8px, pola
  status yang tidak mengandalkan warna saja. Identitas visual NHS
  (biru institusional) tidak ditiru; yang diambil polanya.
- **Motion for React** (motion.dev) — animasi deklaratif: reveal saat
  scroll (`whileInView`, sekali), garis ECG, dan pemindaian ilustrasi.
  `MotionConfig reducedMotion="user"` menghormati
  `prefers-reduced-motion`.
- **DiceBear** (dicebear.com) — avatar ilustrasi gaya `lorelei` untuk
  dokter/pasien/perawat fiktif di hero konsultasi. SVG diunduh dan
  disimpan lokal di `apps/web/public/avatars/` agar halaman tidak
  bergantung API eksternal saat runtime.
- **unDraw** (undraw.co/license) — dipertimbangkan untuk ilustrasi
  adegan; lisensinya mengizinkan pemakaian komersial tanpa atribusi,
  tetapi ilustrasi gedung klinik akhirnya digambar sebagai SVG sendiri
  agar satu bahasa visual dengan token teal/slate.

Aturan tetap: ilustrasi diberi label ilustrasi/data contoh, tidak pernah
menyamar sebagai tangkapan layar produk atau data pasien asli.

## 9. Design system "Klinis Tenang" (disetujui Rizqi, 1 Jan 2027)

Sintesis dari bedah visual iPMM360 (pmm.landing.demo-apps.web.id) dan
HUMANQU-X (humanqux.com) plus NHS/Carbon/Atlassian/shadcn — pola diambil,
merek tidak ditiru.

- **Token warna:** mint-50 `#EEF6F2` latar, mint-100 `#DCEEE4`,
  forest-900 `#0A2E25` tinta/section gelap, teal-brand `#0F766E` aksi,
  gold-400 `#E9B44C` CTA utama + momen persetujuan, sage untuk teks
  sekunder/border. Status emerald/amber/red di atas tint pucat.
- **Tipografi:** Fraunces Variable (serif editorial) untuk display,
  Inter Variable untuk UI/body, mono untuk data FHIR. Self-hosted via
  Fontsource, tanpa Google Fonts runtime.
- **Bentuk:** radius 16–28px, pill untuk chip/badge/CTA, border 1px sage,
  shadow lembut menyebar, section putih → mint → forest gelap.
- **Visual:** miniatur UI produk hidup sebagai visual utama; satu persona
  (Budi + dr. Ayu + perawat Sari) dirangkai lintas section; avatar
  DiceBear lorelei lokal; label jujur "data contoh fiktif".
- **Motion:** tab tahap alur berputar otomatis dengan progress + tombol
  jeda, gerbang validasi FHIR (dashed → tervalidasi), ECG berdenyut,
  reveal sekali saat scroll, `prefers-reduced-motion` dihormati.
- **Pola khas:** FAQ dengan jawaban singkat yang bisa dipindai
  ("Bukan", "Tidak pernah", "Belum"), roadmap jujur sudah-jalan vs
  berikutnya, wordmark raksasa terpotong di footer.

## 10. Revisi ramah pengguna (kritik Rizqi, 1 Jan 2027)

"Klinis Tenang" dinilai terlalu template dan terlalu IT: JSON/endpoint di
landing membuat halaman hanya dipahami anak IT. Revisi:

- **Audiens utama:** dokter, perawat/loket, pemilik klinik, pasien.
  Bahasa manusia; istilah FHIR/JSON/endpoint tidak tampil di landing
  (tautan pengembang hanya di CTA penutup).
- **Font:** Bricolage Grotesque Variable (display, berkarakter) +
  Plus Jakarta Sans Variable (body, font Indonesia) — menggantikan
  Fraunces/Inter yang terasa template SaaS.
- **Warna hangat:** cream `#FFF9F1`, tinta `#21313A`, koral `#E4572E`
  aksi, aprikot `#F7C59F`, biru langit lembut, teal dalam `#14635D`
  untuk section janji — menggantikan mint/forest/emas.
- **Cerita, bukan fitur:** perjalanan Budi (daftar → diperiksa →
  hasil & resep → catatan dibantu AI) dengan kartu bahasa sehari-hari,
  badge "Sudah bisa dicoba"/"Sedang dibangun", section untuk-siapa,
  tiga janji, FAQ bahasa polos.

## 11. Ikon, komponen, logo, anti-slop (1 Jan 2027)

- **Ikon: Iconoir** (`iconoir-react`), menggantikan Lucide yang terbaca
  sebagai default AI. Ikon dipilih per makna (Healthcare, Notes,
  Microphone, Community, HealthShield), bukan sparkle generik.
- **Komponen:** FAQ memakai Hairline `faq-accordion` (MIT, via shadcn
  CLI ke `src/components/`). EasyUI (easyui.site, registry shadcn)
  dicek: animated-tabs/faq tersedia, tapi tab perjalanan + FAQ Hairline
  sudah menutup kebutuhan tanpa menambah dependensi gerak kedua.
  shadcn tetap fondasi (components.json, cn, token).
- **Logo "S titik persetujuan":** dua lengkung S (teal klinik, koral
  pasien) bertemu di titik tinta = persetujuan dokter. Flat, tanpa
  gradient/hati-EKG/palang medis, terbaca 16px. File di
  `apps/web/public/`: logo.svg, logo-mark.svg, favicon.svg,
  favicon-32.png, apple-touch-icon.png.
- **Anti-slop selalu diterapkan** (antislop-ui + no-ai-design-slop +
  antislop-reference): tanpa eyebrow pill di atas H1, tanpa sparkle,
  panah hanya di CTA utama, tanpa wordmark raksasa footer, radius
  bervariasi per peran, aksen koral hanya momen kunci, status pill
  hanya untuk status demo nyata.

## 12. Arah anti-slop v3: kartu berobat (kritik Rizqi, 1 Jan 2027)

Landing v2 masih terbaca slop (hero tengah, tab pill, kartu fitur kembar,
section template). Arah baru diambil dari artefak klinik Indonesia
sendiri, bukan template SaaS:

- **Tesis visual:** kartu berobat kertas yang dihidupkan — nomor antrean
  A-014, garis titik-titik isian, lubang perforasi, stempel miring
  "Disetujui dokter" (momen persetujuan = inti produk + logo).
- **Struktur mengikuti cerita, bukan template:** pernyataan pembuka
  rata kiri asimetris + kartu pasien miring; satu hari klinik sebagai
  garis waktu jam nyata (08.12–08.36) dengan judul sticky; perubahan
  per peran sebagai daftar editorial bergaris, bukan kartu; satu
  pernyataan penutup; FAQ.
- **Dibuang:** hero tengah, tab berputar, kartu fitur/audiens/janji
  kembar, pill badge, radius membulat di mana-mana (tombol persegi),
  ikon dekoratif (hanya panah CTA utama + centang catatan).
- Palet/font/logo tetap: krem, koral, teal dalam, Bricolage Grotesque,
  Plus Jakarta Sans, Iconoir seperlunya.

## 13. Komponen dashboard terpasang + parallax (1 Jan 2027)

Hairline free (MIT) terpasang via shadcn CLI untuk dashboard:
`approval-card` (persetujuan draf AI oleh dokter), `data-table`
(daftar pasien/antrean), `date-picker` (tanggal lahir/jadwal),
`toast-stack` (notifikasi), `dialog` (formulir). Sidebar/app-shell dan
week-calendar tersedia bila dibutuhkan. EasyUI dicek: advanced-data-table,
combobox, form, agenda-card cocok sebagai cadangan, tapi Hairline sudah
menutup kebutuhan tanpa dependensi gerak kedua. Landing: parallax halus
kartu berobat vs tiket antrean A-014, kartu resep di penutup.

## 14. Dashboard v1 (1 Jan 2027)

`/dashboard`: ringkasan hari klinik (angka berhitung), papan antrean
empat tahap dengan kartu beranimasi layout (Menunggu/Dipanggil/
Diperiksa/Selesai), ruang periksa dengan animasi voice scribe —
gelombang suara, transkrip mengetik per pembicara, draf SOAP tersusun
bertahap, Hairline approval-card untuk persetujuan dokter, stempel
"Disetujui dokter" menghentak, toast Hairline. Persetujuan menyimpan
Observation/Condition/MedicationRequest/Composition nyata ke API.
Bahasa visual sama dengan landing: krem, tinta, koral, teal, tombol
persegi, bayangan offset keras.

## 15. Landing produk-dulu (1 Jan 2027)

Kritik: landing membingungkan dibanding iPMM360/HUMANQU-X karena cerita
mendahului produk. Hero dirombak: label "Sistem catatan untuk klinik
kecil", headline penjelasan produk, dan dashboard hidup berputar empat
adegan (antrean -> konsultasi voice -> draf AI -> stempel setuju),
jeda saat hover, indikator adegan bisa diklik. Dashboard dan landing
satu bahasa visual elegan yang sama.

## 16. Waiting list + footer + shell dashboard (1 Jan 2027)

CTA publik bukan lagi masuk dashboard: waiting list demo gratis
(nama, klinik, email -> POST /api/waitlist, nomor urutan), dashboard
privat pemilik akun. Footer modern gelap dengan ikon GitHub/LinkedIn,
tanpa tautan source code. BagUI dashboard-analytics dicoba install:
Pro, next/image + Lucide + gaya gelap generik, tidak dipakai apa adanya;
struktur shell-nya (sidebar, statistik, panel grafik) diadaptasi ke
bahasa visual SehatFHIR dengan grafik kunjungan per jam.

## 17. Dashboard gaya shadcn/BagUI (1 Jan 2027)

Keputusan pengguna: dashboard tidak lagi kotak neo-brutalism. Gaya
dashboard mengikuti BagUI/shadcn modern — rounded-2xl, border neutral
halus, shadow-sm, sidebar bersih berikon, aksen teal. Landing tetap
bahasa kartu berobat krem/koral sebagai identitas publik.

## 18. Positioning rumah sakit + landing fitur (1 Jan 2027)

SehatFHIR diposisikan sebagai sistem penunjang rumah sakit/klinik
(portofolio): antrean poli & pengambilan obat, AI Clinical Scribe,
rekam FHIR R4, dashboard operasional — modul bertahap di samping
sistem existing, bukan pengganti. Landing: section masalah yang
diselesaikan + fitur unggulan bervisualisasi (antrean obat, waveform
scribe, chip resource FHIR, grafik kunjungan), tombol rounded-full.

## 19. Audit better-layout (1 Jan 2027)

Skill better-layout + responsive-design: viewport-fit=cover,
scroll-padding-top untuk header sticky, min-h-dvh/h-dvh (bukan vh),
target sentuh min 44px, min-w-0 pada anak flex teks, shrink-0 ikon,
breakpoint dari konten (sm/md/lg/xl), drawer off-canvas mobile.
