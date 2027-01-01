import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  ClipboardList,
  FileCheck2,
  HeartPulse,
  Mic,
  Pause,
  Pill,
  Play,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserPlus,
  Users,
} from "lucide-react";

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

function StatusPill({ status }: { status: ApiStatus }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-medium text-ink-500 shadow-sm">
      <span
        aria-hidden
        className={`h-2.5 w-2.5 rounded-full ${
          status === "online"
            ? "bg-emerald-500"
            : status === "offline"
              ? "bg-red-500"
              : "bg-amber-400"
        }`}
      />
      {status === "online"
        ? "Sistem demo aktif"
        : status === "offline"
          ? "Sistem demo sedang istirahat"
          : "Memeriksa sistem…"}
    </span>
  );
}

function EcgLine({ className = "text-coral-500" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 64" className={`h-10 w-full ${className}`} role="img" aria-label="Garis detak jantung">
      <motion.path
        d="M0 32 H56 L68 32 L76 14 L86 50 L94 32 H140 L152 32 L160 10 L172 54 L180 32 H226 L238 32 L246 16 L256 48 L264 32 H320"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: [0, 1, 1] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

const JOURNEY = [
  {
    id: "daftar",
    label: "1 · Daftar",
    icon: UserPlus,
    ready: true,
    title: "Budi daftar di loket, tanpa formulir berulang",
    body: "Sari di loket mencatat nama dan tanggal lahir Budi sekali saja. Kunjungan berikutnya, data Budi tinggal dicari — tidak perlu mengisi ulang dari nol.",
    card: {
      heading: "Pasien baru terdaftar",
      rows: [
        ["Nama", "Budi Santoso"],
        ["Tanggal lahir", "17 Mei 1990"],
        ["Status", "Siap diperiksa"],
      ],
    },
  },
  {
    id: "periksa",
    label: "2 · Diperiksa",
    icon: Stethoscope,
    ready: true,
    title: "dr. Ayu memeriksa, kunjungannya tercatat rapi",
    body: "Setiap kunjungan tersimpan sebagai satu catatan yang terhubung ke Budi. Riwayatnya tidak tercecer di kertas atau chat.",
    card: {
      heading: "Kunjungan hari ini",
      rows: [
        ["Keluhan", "Batuk 3 hari, demam ringan"],
        ["Dokter", "dr. Ayu"],
        ["Status", "Sedang diperiksa"],
      ],
    },
  },
  {
    id: "hasil",
    label: "3 · Hasil & resep",
    icon: Pill,
    ready: false,
    title: "Tanda vital, diagnosis, dan resep dalam satu tempat",
    body: "Tekanan darah, diagnosis, dan obat yang diresepkan tercatat bersama kunjungannya. Bagian ini sedang kami bangun berikutnya.",
    card: {
      heading: "Hasil pemeriksaan",
      rows: [
        ["Tekanan darah", "120/80 — normal"],
        ["Diagnosis", "ISPA akut"],
        ["Resep", "Parasetamol 500 mg"],
      ],
    },
  },
  {
    id: "catatan",
    label: "4 · Catatan dibantu AI",
    icon: Mic,
    ready: false,
    title: "AI membantu menulis draf, dokter yang memutuskan",
    body: "Dari percakapan konsultasi, AI menyusun draf catatan. dr. Ayu membaca, memperbaiki bila perlu, lalu menyetujui. Tanpa persetujuan dokter, catatan tidak pernah tersimpan.",
    card: {
      heading: "Draf catatan — menunggu dr. Ayu",
      rows: [
        ["Keluhan", "Batuk 3 hari"],
        ["Saran AI", "Istirahat, parasetamol"],
        ["Status", "Belum disetujui"],
      ],
    },
  },
] as const;

function JourneyMockup() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(
      () => setActive((i) => (i + 1) % JOURNEY.length),
      4600,
    );
    return () => clearInterval(timer);
  }, [paused]);

  const step = JOURNEY[active];

  return (
    <div className="mx-auto mt-12 w-full max-w-4xl">
      <div className="flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Perjalanan pasien di klinik">
        {JOURNEY.map((s, i) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={i === active}
            onClick={() => {
              setActive(i);
              setPaused(true);
            }}
            className={`relative overflow-hidden rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              i === active
                ? "bg-ink-900 text-white"
                : "bg-white text-ink-500 shadow-sm hover:text-ink-900"
            }`}
          >
            {s.label}
            {i === active && !paused ? (
              <motion.span
                key={step.id}
                aria-hidden
                className="absolute bottom-0 left-0 h-1 bg-coral-500"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 4.6, ease: "linear" }}
              />
            ) : null}
          </button>
        ))}
        <button
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Putar perjalanan pasien" : "Jeda perjalanan pasien"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-ink-500 shadow-sm hover:text-ink-900"
        >
          {paused ? <Play aria-hidden className="h-4 w-4" /> : <Pause aria-hidden className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-[32px] bg-white text-left shadow-2xl shadow-orange-900/10 ring-1 ring-orange-900/5">
        <AnimatePresence mode="wait">
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="grid items-center gap-8 p-7 sm:p-10 lg:grid-cols-2"
          >
            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  step.ready
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {step.ready ? (
                  <Check aria-hidden className="h-3.5 w-3.5" />
                ) : (
                  <Sparkles aria-hidden className="h-3.5 w-3.5" />
                )}
                {step.ready ? "Sudah bisa dicoba" : "Sedang dibangun"}
              </span>
              <h3 className="mt-4 font-display text-3xl font-bold leading-tight text-ink-900">
                {step.title}
              </h3>
              <p className="mt-3 leading-relaxed text-ink-500">{step.body}</p>
              <div className="mt-6 flex items-end gap-4">
                <figure className="text-center">
                  <img
                    src="/avatars/dokter-ayu.svg"
                    alt="Ilustrasi dr. Ayu"
                    className="h-20 w-20 rounded-[24px] bg-sky-soft"
                  />
                  <figcaption className="mt-1.5 text-xs font-bold text-ink-900">dr. Ayu</figcaption>
                </figure>
                <figure className="text-center">
                  <img
                    src="/avatars/pasien-budi.svg"
                    alt="Ilustrasi Budi, pasien"
                    className="h-20 w-20 rounded-[24px] bg-cream-100"
                  />
                  <figcaption className="mt-1.5 text-xs font-bold text-ink-900">Budi</figcaption>
                </figure>
                <figure className="text-center">
                  <img
                    src="/avatars/perawat-sari.svg"
                    alt="Ilustrasi Sari, perawat loket"
                    className="h-20 w-20 rounded-[24px] bg-teal-soft"
                  />
                  <figcaption className="mt-1.5 text-xs font-bold text-ink-900">Sari</figcaption>
                </figure>
              </div>
            </div>

            <div className="rounded-[24px] bg-cream-50 p-6 ring-1 ring-orange-900/5">
              <p className="flex items-center gap-2 font-display text-lg font-bold text-ink-900">
                <step.icon aria-hidden className="h-5 w-5 text-coral-500" />
                {step.card.heading}
              </p>
              <dl className="mt-5 space-y-4">
                {step.card.rows.map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 border-b border-dashed border-orange-900/10 pb-3 last:border-b-0 last:pb-0">
                    <dt className="text-sm text-ink-500">{label}</dt>
                    <dd className="text-right font-semibold text-ink-900">{value}</dd>
                  </div>
                ))}
              </dl>
              {step.id === "hasil" ? (
                <div className="mt-5">
                  <EcgLine />
                </div>
              ) : null}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <p className="mt-4 text-center text-sm text-ink-500">
        Cerita contoh dengan nama fiktif. Klik tahapnya untuk melihat perjalanan Budi.
      </p>
    </div>
  );
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.55, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

const AUDIENCES = [
  {
    icon: Stethoscope,
    color: "bg-sky-soft",
    title: "Untuk dokter",
    body: "Fokus memeriksa pasien. Catatan dibantu draf AI, tapi keputusan dan persetujuan tetap sepenuhnya di tangan Anda.",
  },
  {
    icon: ClipboardList,
    color: "bg-cream-100",
    title: "Untuk perawat & loket",
    body: "Daftarkan pasien sekali, cari lagi dalam hitungan detik. Tidak ada lagi formulir yang sama diisi berulang-ulang.",
  },
  {
    icon: Users,
    color: "bg-teal-soft",
    title: "Untuk pemilik klinik",
    body: "Setiap kunjungan tercatat rapi dan bisa ditelusuri siapa mengakses apa. Klinik kecil pun punya catatan sekelas standar dunia.",
  },
];

const PROMISES = [
  {
    icon: ShieldCheck,
    title: "AI tidak pernah memutuskan sendiri",
    body: "AI hanya menyusun draf. Catatan resmi hanya lahir setelah dokter membaca dan menyetujuinya.",
  },
  {
    icon: CalendarCheck,
    title: "Riwayat pasien tidak tercecer",
    body: "Pendaftaran, kunjungan, hasil, dan resep terhubung dalam satu riwayat yang mudah dicari kembali.",
  },
  {
    icon: HeartPulse,
    title: "Bahasa manusia, bukan bahasa mesin",
    body: "Tampilan dibuat untuk tenaga kesehatan dan pasien — istilah teknis disembunyikan di balik layar.",
  },
];

const FAQ = [
  {
    q: "Apakah ini sudah dipakai klinik sungguhan?",
    short: "Belum",
    a: "SehatFHIR masih tahap demo dan pengembangan. Semua nama dan data di halaman ini fiktif, dibuat untuk menunjukkan cara kerjanya.",
  },
  {
    q: "Apakah AI yang menulis catatan medis saya?",
    short: "Tidak",
    a: "AI hanya membantu menyusun draf. Dokter wajib membaca, memperbaiki bila perlu, dan menyetujui sebelum catatan tersimpan.",
  },
  {
    q: "Apa yang sudah bisa dicoba sekarang?",
    short: "Pendaftaran & kunjungan",
    a: "Mendaftarkan pasien, mencari pasien, dan mencatat kunjungan sudah berjalan di sistem demo. Hasil pemeriksaan, resep, dan draf AI sedang dibangun berikutnya.",
  },
  {
    q: "Apakah data contoh saya tersimpan permanen?",
    short: "Tidak",
    a: "Data demo hilang saat sistem dimuat ulang. Jangan masukkan data pasien asli ke demo ini.",
  },
  {
    q: "Saya bukan orang IT, apakah ini untuk saya?",
    short: "Ya",
    a: "Justru halaman dan produk ini dibuat untuk dokter, perawat, staf loket, dan pemilik klinik. Urusan teknisnya kami yang pikirkan.",
  },
];

export function App() {
  const apiStatus = useApiStatus();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-cream-50 font-sans text-ink-900">
        <header className="sticky top-0 z-10 bg-cream-50/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
            <a href="#" className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-coral-500 text-white">
                <HeartPulse aria-hidden className="h-6 w-6" />
              </span>
              SehatFHIR
            </a>
            <nav className="hidden items-center gap-7 text-sm font-semibold text-ink-500 md:flex">
              <a className="hover:text-ink-900" href="#perjalanan">Perjalanan pasien</a>
              <a className="hover:text-ink-900" href="#untuk-siapa">Untuk siapa</a>
              <a className="hover:text-ink-900" href="#janji">Janji kami</a>
              <a className="hover:text-ink-900" href="#faq">Pertanyaan</a>
            </nav>
            <StatusPill status={apiStatus} />
          </div>
        </header>

        <main>
          <section className="mx-auto w-full max-w-6xl px-6 pb-20 pt-14 text-center lg:pt-20">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            >
              <p className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-sm font-bold text-teal-deep shadow-sm">
                <Sparkles aria-hidden className="h-4 w-4 text-coral-500" />
                Catatan klinik yang ramah untuk semua orang
              </p>
              <h1 className="mx-auto mt-6 max-w-4xl font-display text-5xl font-bold leading-[1.02] tracking-tight lg:text-7xl">
                Catatan pasien rapi,{" "}
                <span className="text-coral-500">dokter fokus merawat.</span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-ink-500">
                SehatFHIR membantu klinik mencatat pendaftaran, kunjungan,
                hasil pemeriksaan, dan resep dalam satu tempat — dengan bantuan
                AI yang selalu menunggu persetujuan dokter.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <a
                  href="#perjalanan"
                  className="inline-flex items-center gap-2 rounded-full bg-coral-500 px-7 py-3.5 font-bold text-white shadow-lg shadow-coral-500/30 hover:bg-coral-600"
                >
                  Ikuti perjalanan Budi
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </a>
                <a
                  href="#faq"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-ink-900 shadow-sm hover:shadow"
                >
                  Pertanyaan umum
                </a>
              </div>
            </motion.div>

            <div id="perjalanan" className="scroll-mt-24">
              <JourneyMockup />
            </div>
          </section>

          <section id="untuk-siapa" className="bg-white">
            <div className="mx-auto w-full max-w-6xl px-6 py-20">
              <Reveal>
                <h2 className="mx-auto max-w-3xl text-center font-display text-4xl font-bold leading-tight lg:text-5xl">
                  Dibuat untuk orang-orang di klinik, bukan untuk programmer.
                </h2>
              </Reveal>
              <div className="mt-12 grid gap-6 md:grid-cols-3">
                {AUDIENCES.map((item, i) => (
                  <Reveal key={item.title} delay={i * 0.12}>
                    <article className={`h-full rounded-[28px] ${item.color} p-8`}>
                      <item.icon aria-hidden className="h-9 w-9 text-ink-900" />
                      <h3 className="mt-5 font-display text-2xl font-bold">{item.title}</h3>
                      <p className="mt-3 leading-relaxed text-ink-500">{item.body}</p>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          <section id="janji" className="mx-auto w-full max-w-6xl px-6 py-20">
            <Reveal>
              <h2 className="mx-auto max-w-3xl text-center font-display text-4xl font-bold leading-tight lg:text-5xl">
                Tiga janji yang kami pegang.
              </h2>
            </Reveal>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {PROMISES.map((item, i) => (
                <Reveal key={item.title} delay={i * 0.12}>
                  <article className="h-full rounded-[28px] bg-white p-8 shadow-sm ring-1 ring-orange-900/5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cream-100 text-coral-500">
                      <item.icon aria-hidden className="h-6 w-6" />
                    </span>
                    <h3 className="mt-5 font-display text-2xl font-bold">{item.title}</h3>
                    <p className="mt-3 leading-relaxed text-ink-500">{item.body}</p>
                  </article>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.1}>
              <div className="mt-12 grid gap-6 rounded-[32px] bg-teal-deep p-8 text-white sm:p-12 lg:grid-cols-2">
                <div>
                  <h3 className="font-display text-3xl font-bold leading-tight">
                    Jujur soal tahapnya.
                  </h3>
                  <p className="mt-4 leading-relaxed text-emerald-50/85">
                    Kami tidak akan bilang sesuatu sudah jadi kalau belum.
                    Ini peta perjalanan SehatFHIR hari ini.
                  </p>
                  <div className="mt-6 max-w-xs">
                    <EcgLine className="text-apricot-300" />
                  </div>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  <div>
                    <p className="font-display text-lg font-bold">Sudah bisa dicoba</p>
                    <ul className="mt-4 space-y-3 text-emerald-50/90">
                      {["Mendaftarkan pasien", "Mencari pasien", "Mencatat kunjungan", "Sistem demo aktif"].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <BadgeCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-apricot-300" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold">Sedang dibangun</p>
                    <ul className="mt-4 space-y-3 text-emerald-50/90">
                      {["Layar dashboard klinik", "Hasil, diagnosis & resep", "Draf catatan dibantu AI", "Akun dokter/perawat/admin"].map((item) => (
                        <li key={item} className="flex items-start gap-2.5">
                          <ArrowRight aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-apricot-300" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </Reveal>
          </section>

          <section id="faq" className="bg-white">
            <div className="mx-auto w-full max-w-4xl px-6 py-20">
              <Reveal>
                <h2 className="text-center font-display text-4xl font-bold leading-tight lg:text-5xl">
                  Yang sering ditanyakan.
                </h2>
              </Reveal>
              <div className="mt-10 divide-y divide-orange-900/10">
                {FAQ.map((item) => (
                  <details key={item.q} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
                      <span className="font-bold text-ink-900">{item.q}</span>
                      <span className="shrink-0 rounded-full bg-cream-100 px-3 py-1 text-sm font-bold text-coral-600">
                        {item.short}
                      </span>
                    </summary>
                    <p className="mt-3 max-w-3xl leading-relaxed text-ink-500">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section className="mx-auto w-full max-w-6xl px-6 py-20">
            <Reveal>
              <div className="rounded-[36px] bg-ink-900 px-8 py-14 text-center text-white">
                <div className="mx-auto flex max-w-md items-end justify-center gap-4">
                  <img src="/avatars/perawat-sari.svg" alt="" aria-hidden className="h-16 w-16 rounded-[20px] bg-teal-soft" />
                  <img src="/avatars/dokter-ayu.svg" alt="" aria-hidden className="h-20 w-20 rounded-[24px] bg-sky-soft" />
                  <img src="/avatars/pasien-budi.svg" alt="" aria-hidden className="h-16 w-16 rounded-[20px] bg-cream-100" />
                </div>
                <h2 className="mx-auto mt-7 max-w-2xl font-display text-4xl font-bold leading-tight lg:text-5xl">
                  Klinik kecil pun pantas punya catatan yang rapi.
                </h2>
                <p className="mx-auto mt-4 max-w-xl leading-relaxed text-white/75">
                  Ikuti perkembangannya, atau intip dapurnya kalau Anda penasaran
                  bagaimana sistem ini dibangun.
                </p>
                <div className="mt-9 flex flex-wrap justify-center gap-3">
                  <a
                    href="#perjalanan"
                    className="inline-flex items-center gap-2 rounded-full bg-coral-500 px-7 py-3.5 font-bold text-white hover:bg-coral-600"
                  >
                    Lihat lagi perjalanannya
                    <ArrowRight aria-hidden className="h-4 w-4" />
                  </a>
                  <a
                    href={REPO_URL}
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 px-7 py-3.5 font-bold text-white hover:bg-white/10"
                  >
                    Untuk pengembang
                  </a>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        <footer className="border-t border-orange-900/10">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-9 text-sm text-ink-500">
            <p className="flex items-center gap-2 font-semibold text-ink-900">
              <HeartPulse aria-hidden className="h-4 w-4 text-coral-500" />
              SehatFHIR — dibuat oleh Rizqi Noor Fauzan
            </p>
            <p>Demo dengan data fiktif. Belum untuk layanan klinik sungguhan.</p>
          </div>
          <p aria-hidden className="select-none overflow-hidden text-center font-display text-[18vw] font-bold leading-[0.75] text-ink-900/5">
            SehatFHIR
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
