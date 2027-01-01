import { useEffect, useState } from "react";
import { MotionConfig, motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Check } from "iconoir-react";
import { FaqAccordion } from "./components/faq-accordion";

const API_URL = import.meta.env.VITE_API_URL ?? "";
const REPO_URL = "https://github.com/janfdev/sehatfhir";

type ApiStatus = "checking" | "online" | "offline";

function useApiStatus(): ApiStatus {
  const [status, setStatus] = useState<ApiStatus>("checking");
  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/health`)
      .then((res) => {
        if (!cancelled) setStatus(res.ok ? "online" : "offline");
      })
      .catch(() => {
        if (!cancelled) setStatus("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return status;
}

const DAY = [
  {
    time: "08.12",
    who: "Sari — loket",
    title: "Budi datang, namanya sudah ada.",
    body: "Tidak ada formulir yang diisi ulang. Sari mencari nama Budi, menekan satu tombol, dan Budi masuk antrean dr. Ayu. Alamat dan tanggal lahirnya tidak ditanyakan lagi untuk ketiga kalinya.",
    note: "Pasien lama dikenali dalam hitungan detik.",
  },
  {
    time: "08.26",
    who: "dr. Ayu — ruang periksa",
    title: "Di layar dr. Ayu, riwayat Budi terbuka utuh.",
    body: "Kunjungan Maret lalu, obat yang pernah diresepkan, alergi yang pernah dicatat. dr. Ayu tidak bertanya dari nol, dan Budi tidak perlu mengingat-ingat nama obatnya.",
    note: "Riwayat tidak tercecer di kertas atau chat.",
  },
  {
    time: "08.31",
    who: "Pemeriksaan",
    title: "Tensi 120/80. Suhu 38,2. Tercatat saat itu juga.",
    body: "Hasil pemeriksaan menempel pada kunjungan hari ini, bukan di kertas terpisah yang bisa hilang. Diagnosis dan resep menyusul di tempat yang sama.",
    note: "Satu kunjungan, satu catatan lengkap.",
  },
  {
    time: "08.34",
    who: "Catatan dibantu AI",
    title: "Draf catatan selesai sebelum Budi berdiri.",
    body: "AI menyusun draf dari percakapan konsultasi. dr. Ayu membacanya, mengubah satu kalimat, lalu menyetujui. Tanpa persetujuan itu, tidak ada catatan resmi yang tersimpan.",
    note: "AI menulis draf. Dokter yang memutuskan.",
  },
  {
    time: "08.36",
    who: "Budi — pulang",
    title: "Budi pulang membawa resep yang jelas.",
    body: "Parasetamol 500 mg, tiga kali sehari, sesudah makan. Tertulis rapi, bukan tulisan tangan yang harus ditebak apoteker.",
    note: "Pasien pulang dengan kepastian, bukan tebakan.",
  },
];

const FAQ = [
  {
    q: "Apakah SehatFHIR cocok untuk klinik kecil?",
    short: "Ya",
    a: "SehatFHIR dirancang untuk klinik kecil dan menengah: pendaftaran, kunjungan, hasil, resep, dan catatan dalam satu dashboard yang mudah dipelajari staf.",
  },
  {
    q: "Apakah AI yang menulis catatan medis saya?",
    short: "Tidak",
    a: "AI hanya membantu menyusun draf. Dokter wajib membaca, memperbaiki bila perlu, dan menyetujui sebelum catatan tersimpan.",
  },
  {
    q: "Apa saja yang bisa dilakukan di dashboard?",
    short: "Lengkap",
    a: "Mendaftarkan pasien, mencari pasien, mencatat kunjungan, hasil pemeriksaan, resep, sampai draf catatan AI yang menunggu persetujuan dokter.",
  },
  {
    q: "Siapa saja yang bisa melihat data pasien?",
    short: "Sesuai peran",
    a: "Dokter, perawat, dan admin punya akses sesuai perannya, dan setiap akses ke rekam medis tercatat.",
  },
];

function PatientCard() {
  return (
    <figure className="relative rotate-[1.2deg] bg-white p-7 shadow-[0_24px_50px_-24px_rgba(33,49,58,0.35)] ring-1 ring-ink-900/10 sm:p-8">
      <span aria-hidden className="absolute -left-3 top-10 h-6 w-6 rounded-full bg-cream-50 ring-1 ring-ink-900/10" />
      <span aria-hidden className="absolute -right-3 top-10 h-6 w-6 rounded-full bg-cream-50 ring-1 ring-ink-900/10" />
      <figcaption className="flex items-baseline justify-between border-b-2 border-ink-900 pb-4">
        <span className="font-display text-lg font-bold uppercase tracking-wide">Kartu berobat</span>
        <span className="font-display text-4xl font-bold text-coral-500">A-014</span>
      </figcaption>
      <div className="flex items-center gap-4 pt-5">
        <img src="/avatars/pasien-budi.svg" alt="Ilustrasi Budi Santoso" className="h-16 w-16 shrink-0 bg-cream-100" />
        <div>
          <p className="font-display text-2xl font-bold leading-none">Budi Santoso</p>
          <p className="mt-1.5 text-sm text-ink-500">Lahir 17 Mei 1990 · Pasien sejak 2024</p>
        </div>
      </div>
      <dl className="mt-6 text-[15px]">
        {[
          ["Keluhan", "Batuk 3 hari, demam ringan"],
          ["Tensi / suhu", "120/80 · 38,2 °C"],
          ["Diagnosis", "ISPA akut"],
          ["Resep", "Parasetamol 500 mg · 3× sehari"],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-6 border-b border-dotted border-ink-900/25 py-2.5">
            <dt className="shrink-0 text-ink-500">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6 flex items-end justify-between">
        <div className="flex -space-x-2">
          <img src="/avatars/dokter-ayu.svg" alt="Ilustrasi dr. Ayu" className="h-11 w-11 bg-sky-soft ring-2 ring-white" />
          <img src="/avatars/perawat-sari.svg" alt="Ilustrasi Sari, perawat loket" className="h-11 w-11 bg-teal-soft ring-2 ring-white" />
        </div>
        <motion.p
          initial={{ opacity: 0, scale: 1.6, rotate: -14 }}
          animate={{ opacity: 1, scale: 1, rotate: -6 }}
          transition={{ duration: 0.35, delay: 0.9, ease: "easeOut" }}
          className="border-[2.5px] border-teal-deep px-3 py-1 font-display text-sm font-bold uppercase tracking-widest text-teal-deep"
        >
          Disetujui dokter
        </motion.p>
      </div>
    </figure>
  );
}

function ParallaxCard() {
  const { scrollY } = useScroll();
  const cardY = useTransform(scrollY, [0, 600], [0, -36]);
  const ticketY = useTransform(scrollY, [0, 600], [0, 28]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, delay: 0.15, ease: "easeOut" }}
      className="relative"
    >
      <motion.div
        aria-hidden
        style={{ y: ticketY }}
        className="absolute -bottom-8 -left-4 rotate-[-5deg] bg-apricot-300 px-5 py-3 shadow-lg sm:-left-10"
      >
        <p className="text-[11px] font-bold uppercase tracking-widest text-ink-900/70">
          Nomor antrean
        </p>
        <p className="font-display text-3xl font-bold leading-none">A-014</p>
      </motion.div>
      <motion.div style={{ y: cardY }}>
        <PatientCard />
      </motion.div>
    </motion.div>
  );
}

export function App() {
  const apiStatus = useApiStatus();
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-cream-50 font-sans text-ink-900">
        <header className="border-b border-ink-900/10">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
            <a href="#" className="flex items-center gap-2.5 font-display text-[22px] font-bold tracking-tight">
              <img src="/logo-mark.svg" alt="" aria-hidden className="h-9 w-9" />
              SehatFHIR
            </a>
            <div className="flex items-center gap-6">
              <p className="hidden items-center gap-2 text-sm font-medium text-ink-500 sm:flex">
                <span aria-hidden className={`h-2 w-2 rounded-full ${apiStatus === "online" ? "bg-emerald-600" : apiStatus === "offline" ? "bg-red-500" : "bg-amber-400"}`} />
                {apiStatus === "online" ? "Sistem aktif" : apiStatus === "offline" ? "Sistem sedang istirahat" : "Memeriksa sistem…"}
              </p>
              <a href="/dashboard" className="bg-ink-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-coral-600">
                Masuk dashboard
              </a>
            </div>
          </div>
        </header>

        <main>
          <section className="mx-auto grid w-full max-w-6xl gap-14 px-6 pb-16 pt-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pt-12">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: "easeOut" }}>
              <h1 className="font-display text-[46px] font-bold leading-[0.98] tracking-tight sm:text-6xl xl:text-7xl">
                Pasien tidak seharusnya
                <br />
                mengisi formulir
                <br />
                <span className="text-coral-500">yang sama dua kali.</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-500">
                Dashboard klinik tempat pendaftaran, kunjungan, hasil, resep, dan catatan tinggal dalam satu riwayat. AI menyusun drafnya. Dokter yang menyetujuinya.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-6">
                <a href="/dashboard" className="inline-flex items-center gap-2 bg-coral-500 px-7 py-3.5 font-bold text-white hover:bg-coral-600">
                  Lihat satu hari di klinik
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </a>
                <a href="#pertanyaan" className="font-bold underline decoration-coral-500 decoration-2 underline-offset-4 hover:text-coral-600">
                  Pertanyaan umum
                </a>
              </div>
            </motion.div>
            <ParallaxCard />
          </section>


          <section aria-label="Satu riwayat pasien" className="mx-auto w-full max-w-6xl px-6 pb-20">
            <div className="border-y-2 border-ink-900 py-8">
              <p className="font-display text-xl font-bold">
                Satu riwayat, dari pintu masuk sampai pulang.
              </p>
              <ol className="relative mt-8 grid gap-8 sm:grid-cols-5 sm:gap-4">
                <span aria-hidden className="absolute left-0 right-0 top-5 hidden h-0.5 bg-ink-900/15 sm:block" />
                {[
                  ["Pendaftaran", "Nama dikenali, antrean A-014"],
                  ["Kunjungan", "Keluhan tercatat di ruang periksa"],
                  ["Hasil", "Tensi, suhu, diagnosis"],
                  ["Resep", "Obat dan aturan pakai jelas"],
                  ["Catatan", "Draf AI, disetujui dokter"],
                ].map(([stage, detail], i) => (
                  <motion.li
                    key={stage}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.6 }}
                    transition={{ duration: 0.4, delay: i * 0.12, ease: "easeOut" }}
                    className="relative"
                  >
                    <span className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-cream-50 font-display text-lg font-bold ring-2 ring-ink-900">
                      {i + 1}
                    </span>
                    <p className="mt-4 font-display text-lg font-bold">{stage}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-500">{detail}</p>
                    {i === 4 ? (
                      <span className="mt-3 inline-block rotate-[-4deg] border-2 border-teal-deep px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-teal-deep">
                        Disetujui
                      </span>
                    ) : null}
                  </motion.li>
                ))}
              </ol>
            </div>
          </section>

          <section id="hari-ini" className="border-y border-ink-900/10 bg-white">
            <div className="mx-auto w-full max-w-6xl px-6 py-20 lg:py-24">
              <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
                <div className="lg:sticky lg:top-10 lg:self-start">
                  <h2 className="font-display text-4xl font-bold leading-[1.05] tracking-tight lg:text-5xl">
                    Selasa pagi,
                    <br />
                    klinik dr. Ayu.
                  </h2>
                  <p className="mt-5 max-w-sm leading-relaxed text-ink-500">
                    Dari Budi masuk sampai pulang: dua puluh empat menit, tanpa satu pun formulir diisi dua kali.
                  </p>
                </div>
                <ol className="relative pl-8 sm:pl-12">
                  <span aria-hidden className="absolute bottom-2 left-0 top-2 w-0.5 bg-ink-900/15" />
                  <motion.span
                    aria-hidden
                    className="absolute bottom-2 left-0 top-2 w-0.5 origin-top bg-coral-500"
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 1.6, ease: "easeOut" }}
                  />
                  {DAY.map((entry, i) => (
                    <motion.li
                      key={entry.time}
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.45, ease: "easeOut" }}
                      className={`relative ${i === 0 ? "" : "mt-14"}`}
                    >
                      <span aria-hidden className="absolute -left-[41px] top-1.5 h-4 w-4 rounded-full border-[3px] border-white bg-coral-500 sm:-left-[57px]" />
                      <p className="flex flex-wrap items-baseline gap-x-4">
                        <span className="font-display text-2xl font-bold tabular-nums">{entry.time}</span>
                        <span className="text-sm font-bold uppercase tracking-wider text-teal-deep">{entry.who}</span>
                      </p>
                      <h3 className="mt-3 font-display text-[28px] font-bold leading-tight">{entry.title}</h3>
                      <p className="mt-3 max-w-xl leading-relaxed text-ink-500">{entry.body}</p>
                      <p className="mt-4 inline-flex items-center gap-2 font-semibold text-teal-deep">
                        <Check aria-hidden className="h-4 w-4" />
                        {entry.note}
                      </p>
                    </motion.li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-6xl px-6 py-20 lg:py-24">
            <h2 className="max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight lg:text-5xl">
              Yang berubah, untuk tiap orang di klinik.
            </h2>
            <div className="mt-12">
              {[
                ["Dokter", "Berhenti mengetik sambil memeriksa. Draf catatan sudah menunggu; Anda membaca, mengubah seperlunya, menyetujui. Keputusan medis tidak pernah diambil AI."],
                ["Perawat & loket", "Antrean bergerak. Pasien lama dikenali dari nama, pasien baru didaftarkan sekali. Tidak ada lagi buku besar yang dicari-cari halamannya."],
                ["Pemilik klinik", "Setiap kunjungan, resep, dan akses ke rekam medis tercatat dan bisa ditelusuri. Klinik kecil, tertibnya seperti rumah sakit besar."],
                ["Pasien", "Tidak mengulang cerita yang sama di setiap kunjungan. Pulang dengan resep yang terbaca jelas dan riwayat yang tidak hilang."],
              ].map(([role, body]) => (
                <div key={role} className="grid gap-2 border-t border-ink-900/15 py-7 sm:grid-cols-[240px_1fr] sm:gap-10">
                  <h3 className="font-display text-2xl font-bold">{role}</h3>
                  <p className="max-w-2xl leading-relaxed text-ink-500">{body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-teal-deep text-white">
            <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-end lg:py-24">
              <h2 className="font-display text-4xl font-bold leading-[1.05] tracking-tight lg:text-6xl">
                Klinik kecil pun pantas punya catatan yang rapi.
              </h2>
              <div>
                <p className="leading-relaxed text-emerald-50/85">
                  Antrean, ruang periksa, resep, dan catatan — satu layar untuk seluruh hari klinik Anda.
                </p>
                <a href="/dashboard" className="mt-7 inline-block bg-coral-500 px-7 py-3.5 font-bold text-white hover:bg-coral-600">
                  Masuk dashboard
                </a>
                <div className="mt-10 rotate-[-1.5deg] bg-cream-50 p-5 text-ink-900 shadow-xl">
                  <p className="flex items-baseline justify-between border-b border-dotted border-ink-900/30 pb-2">
                    <span className="font-display font-bold uppercase tracking-wide">Resep</span>
                    <span className="text-sm text-ink-500">dr. Ayu · Selasa 08.36</span>
                  </p>
                  <p className="pt-3 font-semibold">Parasetamol 500 mg — 3× sehari, sesudah makan</p>
                  <p className="mt-1 text-sm text-ink-500">Istirahat cukup. Kembali bila demam lewat tiga hari.</p>
                </div>
              </div>
            </div>
          </section>

          <section id="pertanyaan" className="mx-auto w-full max-w-4xl px-6 py-20">
            <h2 className="font-display text-4xl font-bold tracking-tight">Yang sering ditanyakan.</h2>
            <FaqAccordion
              className="mt-8"
              items={FAQ.map((item) => ({
                question: item.q,
                answer: (
                  <>
                    <span className="mb-2 inline-block bg-cream-100 px-2.5 py-0.5 text-sm font-bold text-coral-600">{item.short}</span>
                    <span className="block">{item.a}</span>
                  </>
                ),
              }))}
            />
          </section>
        </main>

        <footer className="border-t border-ink-900/10">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-8 text-sm text-ink-500">
            <p className="flex items-center gap-2 font-semibold text-ink-900">
              <img src="/logo-mark.svg" alt="" aria-hidden className="h-5 w-5" />
              SehatFHIR — dibuat oleh Rizqi Noor Fauzan
            </p>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 font-semibold">
              <a href="https://github.com/janfdev" className="underline underline-offset-4 hover:text-ink-900">
                GitHub — janfdev
              </a>
              <a href="https://www.linkedin.com/in/rizqinoorfauzan/" className="underline underline-offset-4 hover:text-ink-900">
                LinkedIn — Rizqi Noor Fauzan
              </a>
              <a href={REPO_URL} className="underline underline-offset-4 hover:text-ink-900">
                Kode SehatFHIR
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
