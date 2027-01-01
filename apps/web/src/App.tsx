import { useEffect, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Braces,
  ClipboardList,
  FileCheck2,
  Code2,
  HeartPulse,
  LockKeyhole,
  Mic,
  Pill,
  ScrollText,
  ShieldCheck,
  PhoneCall,
  ScanLine,
  Stethoscope,
  UserPlus,
  Video,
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

function ApiBadge({ status }: { status: ApiStatus }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-sm text-slate-600">
      <span
        aria-hidden
        className={`inline-block h-2.5 w-2.5 rounded-full ${
          status === "online"
            ? "bg-emerald-500"
            : status === "offline"
              ? "bg-red-500"
              : "bg-amber-400"
        }`}
      />
      {status === "online"
        ? "API terhubung"
        : status === "offline"
          ? "API belum terhubung"
          : "Memeriksa API…"}
    </span>
  );
}

const WORKFLOW = [
  {
    icon: UserPlus,
    title: "Registrasi pasien",
    body: "Data pasien menjadi resource Patient FHIR R4, tervalidasi sebelum disimpan.",
    state: "Sudah jalan",
  },
  {
    icon: ClipboardList,
    title: "Kunjungan",
    body: "Setiap kunjungan tercatat sebagai Encounter yang terhubung ke pasiennya.",
    state: "Sudah jalan",
  },
  {
    icon: Activity,
    title: "Pemeriksaan",
    body: "Tanda vital, diagnosis ICD-10, dan resep sebagai Observation, Condition, MedicationRequest.",
    state: "Berikutnya",
  },
  {
    icon: Mic,
    title: "Draf SOAP oleh AI",
    body: "AI Clinical Scribe menyusun draf catatan dari konsultasi. Audio tidak disimpan setelah transkripsi.",
    state: "Berikutnya",
  },
  {
    icon: FileCheck2,
    title: "Persetujuan dokter",
    body: "Dokter meninjau dan menyetujui draf sebelum menjadi rekam medis resmi. AI tidak pernah menulis langsung.",
    state: "Berikutnya",
  },
];

const PILLARS = [
  {
    icon: Braces,
    title: "FHIR R4 sejak lahir",
    body: "Bukan tabel bebas yang sulit dipertukarkan. Data klinis disimpan dan dikembalikan sebagai JSON FHIR murni (application/fhir+json), error berbentuk OperationOutcome.",
  },
  {
    icon: ShieldCheck,
    title: "AI dibatasi arsitektur",
    body: "Scribe hanya membuat draf SOAP dan secara arsitektur tidak punya jalur ke database. Batas ini diperiksa mesin lewat spek AEL, bukan sekadar janji di dokumen.",
  },
  {
    icon: ScrollText,
    title: "Setiap akses teraudit",
    body: "Baca dan tulis rekam medis masuk audit log. RBAC dokter/perawat/admin masuk milestone berikutnya — statusnya kami tulis apa adanya.",
  },
];

const ENDPOINTS = [
  ["POST", "/api/fhir/Patient", "Registrasi pasien"],
  ["GET", "/api/fhir/Patient?name=budi", "Cari pasien (Bundle searchset)"],
  ["GET", "/api/fhir/Patient/:id", "Baca satu pasien"],
  ["POST", "/api/fhir/Encounter", "Buat kunjungan"],
] as const;

const ROADMAP_DONE = [
  "Endpoint Patient (create/search/read) dan Encounter (create)",
  "Validator FHIR R4 + audit log setiap akses",
  "API dan web live di Coolify, CI hijau di GitHub",
  "Arsitektur terverifikasi AEL (ael check di CI)",
];

const ROADMAP_NEXT = [
  "Dashboard klinik: daftar pasien sampai resep dalam satu alur",
  "Observation, Condition (ICD-10), MedicationRequest, Bundle transaksi",
  "RBAC dokter/perawat/admin + sesi login",
  "AI Clinical Scribe (provider STT/LLM menyusul)",
  "Adapter PostgreSQL (runtime saat ini in-memory)",
];

const FAQ = [
  {
    q: "Apakah ini sistem produksi untuk klinik sungguhan?",
    a: "Bukan. SehatFHIR adalah proyek portofolio/demo. Semua data pasien bersifat fiktif, tanpa klaim kepatuhan regulasi, dan tanpa integrasi SATUSEHAT nyata pada MVP.",
  },
  {
    q: "Kenapa FHIR R4?",
    a: "FHIR adalah standar pertukaran data kesehatan yang dipakai dunia. Menyimpan data sebagai resource FHIR sejak awal membuat rekam medis siap dipertukarkan antar-sistem, bukan terkunci di format internal satu aplikasi.",
  },
  {
    q: "Apakah AI menulis rekam medis secara otomatis?",
    a: "Tidak pernah. AI hanya menyusun draf SOAP; dokter wajib meninjau dan menyetujui sebelum draf menjadi catatan resmi. Secara arsitektur scribe tidak bisa menyentuh database, dan batas itu diperiksa otomatis.",
  },
  {
    q: "Apa yang sudah benar-benar jalan hari ini?",
    a: "Registrasi dan pencarian pasien, pembuatan kunjungan, validasi FHIR, audit log, serta API dan web yang live. Dashboard, RBAC, dan AI Scribe adalah milestone berikutnya — halaman ini membedakannya dengan jelas.",
  },
];

function EcgLine() {
  return (
    <svg viewBox="0 0 320 64" className="h-12 w-full" role="img" aria-label="Garis detak jantung teranimasi">
      <motion.path
        d="M0 32 H56 L68 32 L76 14 L86 50 L94 32 H140 L152 32 L160 10 L172 54 L180 32 H226 L238 32 L246 16 L256 48 L264 32 H320"
        fill="none"
        stroke="#0f766e"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: [0, 1, 1] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

function TeleconsultVisual() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="relative"
    >
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-teal-900/5">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Video aria-hidden className="h-4 w-4 text-teal-700" />
            Konsultasi langsung
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">
            <motion.span
              aria-hidden
              className="h-2 w-2 rounded-full bg-red-500"
              animate={{ opacity: [1, 0.25, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
            Ilustrasi alur
          </span>
        </div>

        <div className="relative bg-gradient-to-br from-teal-50 via-white to-slate-100 px-6 pb-6 pt-8">
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-x-6 h-10 rounded-full bg-teal-400/10 blur-md"
            animate={{ top: ["8%", "78%", "8%"] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />
          <div className="relative flex items-end justify-center gap-6">
            <figure className="text-center">
              <img
                src="/avatars/dokter-ayu.svg"
                alt="Ilustrasi avatar dokter"
                className="h-32 w-32 rounded-3xl border-4 border-white bg-teal-100 shadow-md sm:h-40 sm:w-40"
              />
              <figcaption className="mt-3 text-sm font-semibold">
                dr. Ayu <span className="font-normal text-slate-500">· dokter</span>
              </figcaption>
            </figure>
            <figure className="hidden text-center sm:block">
              <img
                src="/avatars/pasien-budi.svg"
                alt="Ilustrasi avatar pasien"
                className="h-24 w-24 rounded-3xl border-4 border-white bg-slate-200 shadow-md"
              />
              <figcaption className="mt-3 text-sm font-semibold">
                Budi <span className="font-normal text-slate-500">· pasien</span>
              </figcaption>
            </figure>
          </div>

          <div className="relative mt-6 rounded-2xl border border-slate-200 bg-white/90 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 font-semibold">
                <Activity aria-hidden className="h-4 w-4 text-teal-700" />
                Tanda vital
              </span>
              <span className="font-mono text-slate-500">Observation</span>
            </div>
            <EcgLine />
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-800">TD 120/80 mmHg</span>
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-800">Nadi 72×/mnt</span>
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-teal-800">SpO₂ 98%</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">data ilustrasi</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-4">
          <p className="flex items-center gap-2 text-sm text-slate-600">
            <Mic aria-hidden className="h-4 w-4 text-amber-600" />
            Draf SOAP AI menunggu review dokter
          </p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
            <ScanLine aria-hidden className="h-3.5 w-3.5" />
            belum tersimpan
          </span>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="absolute -bottom-5 -left-3 hidden items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:flex"
      >
        <img src="/avatars/perawat-sari.svg" alt="" aria-hidden className="h-10 w-10 rounded-full bg-teal-50" />
        <div className="text-sm">
          <p className="font-semibold">Encounter dibuat</p>
          <p className="font-mono text-xs text-slate-500">POST /api/fhir/Encounter · 201</p>
        </div>
        <PhoneCall aria-hidden className="h-4 w-4 text-teal-700" />
      </motion.div>
    </motion.div>
  );
}

function HospitalScan() {
  return (
    <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-b from-teal-50 to-white px-6 py-10">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-teal-400/15 to-transparent"
        animate={{ left: ["-10%", "92%", "-10%"] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg viewBox="0 0 640 260" className="relative w-full" role="img" aria-label="Ilustrasi gedung klinik dengan garis pemindaian">
        <rect x="250" y="60" width="140" height="170" rx="10" fill="#ffffff" stroke="#99f6e4" strokeWidth="3" />
        <rect x="150" y="120" width="100" height="110" rx="10" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="3" />
        <rect x="390" y="120" width="100" height="110" rx="10" fill="#f0fdfa" stroke="#99f6e4" strokeWidth="3" />
        <path d="M320 78 v44 M298 100 h44" stroke="#0f766e" strokeWidth="14" strokeLinecap="round" />
        {[0, 1, 2].map((row) =>
          [0, 1, 2].map((col) => (
            <rect key={`${row}-${col}`} x={272 + col * 36} y={140 + row * 30} width="20" height="16" rx="3" fill="#ccfbf1" />
          )),
        )}
        {[170, 205, 410, 445].map((x) =>
          [145, 180].map((y) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="22" height="18" rx="3" fill="#e0f2fe" />
          )),
        )}
        <rect x="304" y="196" width="32" height="34" rx="4" fill="#0f766e" />
        <line x1="60" y1="230" x2="580" y2="230" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <p className="relative mt-2 text-center text-sm text-slate-500">
        Klinik kecil, standar data dunia: setiap ruangan terhubung lewat resource FHIR yang sama.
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

export function App() {
  const apiStatus = useApiStatus();

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <a href="#" className="flex items-center gap-2 font-bold tracking-tight">
            <HeartPulse aria-hidden className="h-6 w-6 text-teal-700" />
            SehatFHIR
          </a>
          <nav className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            <a className="hover:text-teal-700" href="#alur">Alur</a>
            <a className="hover:text-teal-700" href="#api">API live</a>
            <a className="hover:text-teal-700" href="#roadmap">Roadmap</a>
            <a className="hover:text-teal-700" href="#faq">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <ApiBadge status={apiStatus} />
            <a
              href={REPO_URL}
              className="hidden items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 sm:inline-flex"
            >
              <Code2 aria-hidden className="h-4 w-4" />
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
              Mini-EMR klinik · HL7 FHIR R4 · AI Clinical Scribe
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
              Rekam medis yang lahir sebagai FHIR, ditulis dokter — bukan AI.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              SehatFHIR menyimpan data klinis sebagai resource FHIR R4 yang
              tervalidasi, dan membatasi AI hanya sebagai penyusun draf SOAP
              yang wajib disetujui dokter. API-nya live dan bisa kamu coba
              sekarang.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={API_URL ? `${API_URL}/` : "#api"}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800"
              >
                Coba API live
                <ArrowRight aria-hidden className="h-4 w-4" />
              </a>
              <a
                href="#alur"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:border-teal-700 hover:text-teal-700"
              >
                Lihat alurnya
              </a>
            </div>
            <p className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck aria-hidden className="h-4 w-4 text-emerald-600" />
                CI hijau di GitHub
              </span>
              <span className="inline-flex items-center gap-1.5">
                <LockKeyhole aria-hidden className="h-4 w-4 text-teal-700" />
                Arsitektur terverifikasi AEL
              </span>
              <span>Demo — semua data fiktif</span>
            </p>
          </div>

          <TeleconsultVisual />
        </section>

        {/* Problem -> pillars */}
        <section className="border-y border-slate-200 bg-white">
          <div className="mx-auto w-full max-w-6xl px-6 py-16">
            <h2 className="max-w-3xl text-3xl font-bold tracking-tight">
              Masalahnya bukan kurang fitur. Masalahnya data yang terkunci dan
              AI yang terlalu bebas.
            </h2>
            <p className="mt-4 max-w-3xl text-lg leading-relaxed text-slate-600">
              EMR kecil biasanya menyimpan data dalam format internal yang
              tidak bisa dipertukarkan, sementara AI scribe yang menulis
              langsung ke rekam medis adalah risiko klinis. SehatFHIR
              menyelesaikan dua-duanya di level arsitektur.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {PILLARS.map((pillar) => (
                <article
                  key={pillar.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
                >
                  <pillar.icon aria-hidden className="h-7 w-7 text-teal-700" />
                  <h3 className="mt-4 text-lg font-bold">{pillar.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">
                    {pillar.body}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Workflow */}
        <section id="alur" className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-bold tracking-tight">
            Satu alur klinis, dari registrasi sampai persetujuan dokter
          </h2>
          <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-5">
            {WORKFLOW.map((step, i) => (
              <li
                key={step.title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="flex items-center justify-between">
                  <step.icon aria-hidden className="h-6 w-6 text-teal-700" />
                  <span className="font-mono text-sm text-slate-400">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-4 font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {step.body}
                </p>
                <span
                  className={`mt-4 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                    step.state === "Sudah jalan"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {step.state}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto w-full max-w-6xl px-6 pb-16">
          <Reveal>
            <HospitalScan />
          </Reveal>
        </section>

        {/* Live API */}
        <section id="api" className="border-y border-slate-200 bg-white">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-10 px-6 py-16 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                Bukan mockup — API-nya live
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-slate-600">
                Endpoint di samping berjalan sungguhan di server demo.
                Registrasi pasien, pencarian, dan pembuatan kunjungan bisa
                dicoba langsung; data yang kamu buat bersifat fiktif dan
                hilang saat server restart.
              </p>
              <div className="mt-6">
                <ApiBadge status={apiStatus} />
                {API_URL ? (
                  <span className="ml-3 font-mono text-sm text-slate-500">
                    {API_URL}
                  </span>
                ) : null}
              </div>
              <p className="mt-6 flex items-start gap-2 text-sm leading-relaxed text-slate-500">
                <Pill aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                Stack: Bun + Hono (API) · React + Vite (web) ·
                PostgreSQL/Drizzle (skema siap, runtime in-memory) · spek
                arsitektur AEL diperiksa di CI.
              </p>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200">
              {ENDPOINTS.map(([method, path, desc]) => (
                <div
                  key={path}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 bg-slate-50 px-5 py-4 last:border-b-0"
                >
                  <span
                    className={`w-14 font-mono text-sm font-bold ${
                      method === "POST" ? "text-teal-700" : "text-slate-500"
                    }`}
                  >
                    {method}
                  </span>
                  <span className="font-mono text-sm">{path}</span>
                  <span className="w-full text-sm text-slate-500 sm:w-auto sm:flex-1 sm:text-right">
                    {desc}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Roadmap */}
        <section id="roadmap" className="mx-auto w-full max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-bold tracking-tight">
            Status jujur: yang jalan dan yang menyusul
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <article className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
              <h3 className="font-bold text-emerald-800">Sudah jalan</h3>
              <ul className="mt-4 space-y-3">
                {ROADMAP_DONE.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <BadgeCheck
                      aria-hidden
                      className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                    />
                    <span className="leading-relaxed text-slate-700">{item}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
              <h3 className="font-bold text-amber-800">Milestone berikutnya</h3>
              <ul className="mt-4 space-y-3">
                {ROADMAP_NEXT.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <ArrowRight
                      aria-hidden
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                    />
                    <span className="leading-relaxed text-slate-700">{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-slate-200 bg-white">
          <div className="mx-auto w-full max-w-4xl px-6 py-16">
            <h2 className="text-3xl font-bold tracking-tight">
              Pertanyaan yang wajar ditanyakan
            </h2>
            <div className="mt-8 divide-y divide-slate-200">
              {FAQ.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="cursor-pointer list-none font-bold marker:hidden">
                    {item.q}
                  </summary>
                  <p className="mt-3 leading-relaxed text-slate-600">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto w-full max-w-6xl px-6 py-16">
          <div className="rounded-3xl bg-teal-800 px-8 py-12 text-center text-white">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight">
              Lihat sendiri buktinya: API live, kode terbuka, arsitektur
              terverifikasi.
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href={API_URL ? `${API_URL}/` : "#api"}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-teal-800 hover:bg-teal-50"
              >
                Coba API live
                <ArrowRight aria-hidden className="h-4 w-4" />
              </a>
              <a
                href={REPO_URL}
                className="inline-flex items-center gap-2 rounded-lg border border-teal-300 px-5 py-3 font-semibold text-white hover:bg-teal-700"
              >
                <Code2 aria-hidden className="h-4 w-4" />
                Baca kodenya
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-8 text-sm text-slate-500">
          <p className="flex items-center gap-2">
            <HeartPulse aria-hidden className="h-4 w-4 text-teal-700" />
            SehatFHIR — proyek portofolio Rizqi Noor Fauzan
          </p>
          <p>
            Demo dengan data fiktif. Bukan sistem produksi, tanpa klaim
            kepatuhan regulasi.
          </p>
        </div>
      </footer>
    </div>
    </MotionConfig>
  );
}
