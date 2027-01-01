import { useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  Braces,
  Check,
  ClipboardList,
  Code2,
  FileCheck2,
  HeartPulse,
  LockKeyhole,
  Mic,
  Pause,
  Pill,
  Play,
  ScanLine,
  ShieldCheck,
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

function ApiBadge({ status, dark = false }: { status: ApiStatus; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm ${
        dark
          ? "border-white/25 bg-white/10 text-emerald-50"
          : "border-sage-300 bg-white text-sage-500"
      }`}
    >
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

function EcgLine({ dark = false }: { dark?: boolean }) {
  return (
    <svg
      viewBox="0 0 320 64"
      className="h-12 w-full"
      role="img"
      aria-label="Garis detak jantung teranimasi"
    >
      <motion.path
        d="M0 32 H56 L68 32 L76 14 L86 50 L94 32 H140 L152 32 L160 10 L172 54 L180 32 H226 L238 32 L246 16 L256 48 L264 32 H320"
        fill="none"
        stroke={dark ? "#e9b44c" : "#0f766e"}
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

const STAGES = [
  {
    id: "registrasi",
    label: "Registrasi",
    icon: UserPlus,
    state: "Sudah jalan",
    title: "Budi terdaftar sebagai Patient FHIR",
    body: "Nama, tanggal lahir, dan identifier menjadi resource Patient yang tervalidasi sebelum disimpan.",
    code: 'POST /api/fhir/Patient → 201\n{ "resourceType": "Patient",\n  "name": [{ "text": "Budi Santoso" }],\n  "birthDate": "1990-05-17" }',
  },
  {
    id: "kunjungan",
    label: "Kunjungan",
    icon: ClipboardList,
    state: "Sudah jalan",
    title: "Kunjungan hari ini tercatat sebagai Encounter",
    body: "Setiap kunjungan terhubung ke pasiennya dan masuk audit log sejak dibuat.",
    code: 'POST /api/fhir/Encounter → 201\n{ "resourceType": "Encounter",\n  "status": "in-progress",\n  "subject": { "reference": "Patient/pat-8f3ka" } }',
  },
  {
    id: "pemeriksaan",
    label: "Pemeriksaan",
    icon: Activity,
    state: "Berikutnya",
    title: "Tanda vital, diagnosis, resep — semua resource",
    body: "Observation, Condition ICD-10, dan MedicationRequest menyusul di milestone dashboard.",
    code: 'Observation · TD 120/80 mmHg\nCondition · J06.9 ISPA akut\nMedicationRequest · Parasetamol 500 mg',
  },
  {
    id: "scribe",
    label: "Draf SOAP AI",
    icon: Mic,
    state: "Berikutnya",
    title: "AI menyusun draf, bukan menulis rekam medis",
    body: "Scribe hanya membuat draf SOAP. Audio tidak disimpan setelah transkripsi.",
    code: "S: Batuk 3 hari, demam ringan\nO: TD 120/80 · SpO₂ 98%\nA: ISPA akut (J06.9)\nP: Parasetamol, istirahat, kontrol 3 hari",
  },
  {
    id: "persetujuan",
    label: "Persetujuan dokter",
    icon: FileCheck2,
    state: "Berikutnya",
    title: "Dokter menyetujui, barulah resmi",
    body: "Draf menjadi Composition hanya setelah ditinjau dan disetujui dokter.",
    code: 'Composition · status: final\n"author": [{ "display": "dr. Ayu" }]\n"attester": [{ "mode": "legal" }]',
  },
] as const;

function HeroMockup() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(
      () => setActive((i) => (i + 1) % STAGES.length),
      4200,
    );
    return () => clearInterval(timer);
  }, [paused]);

  const stage = STAGES[active];

  return (
    <div className="mx-auto mt-12 w-full max-w-5xl">
      <div
        className="flex flex-wrap items-center justify-center gap-2"
        role="tablist"
        aria-label="Tahap alur klinis"
      >
        {STAGES.map((s, i) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={i === active}
            onClick={() => {
              setActive(i);
              setPaused(true);
            }}
            className={`relative overflow-hidden rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              i === active
                ? "bg-forest-900 text-white"
                : "bg-white text-sage-500 hover:text-forest-900"
            }`}
          >
            {s.label}
            {i === active && !paused ? (
              <motion.span
                key={stage.id}
                aria-hidden
                className="absolute bottom-0 left-0 h-0.5 bg-gold-400"
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 4.2, ease: "linear" }}
              />
            ) : null}
          </button>
        ))}
        <button
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Putar pergantian tahap" : "Jeda pergantian tahap"}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-sage-500 hover:text-forest-900"
        >
          {paused ? (
            <Play aria-hidden className="h-4 w-4" />
          ) : (
            <Pause aria-hidden className="h-4 w-4" />
          )}
        </button>
      </div>

      <div className="mt-6 overflow-hidden rounded-[28px] border border-sage-300/60 bg-white text-left shadow-2xl shadow-forest-900/10">
        <div className="grid md:grid-cols-[240px_1fr]">
          <aside className="hidden border-r border-mint-100 bg-mint-50 p-5 md:block">
            <p className="flex items-center gap-2 font-display text-lg font-semibold text-forest-900">
              <HeartPulse aria-hidden className="h-5 w-5 text-teal-brand" />
              SehatFHIR
            </p>
            <ul className="mt-6 space-y-1 text-sm">
              {STAGES.map((s, i) => (
                <li key={s.id}>
                  <button
                    onClick={() => {
                      setActive(i);
                      setPaused(true);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left font-medium ${
                      i === active
                        ? "bg-white text-forest-900 shadow-sm"
                        : "text-sage-500 hover:text-forest-900"
                    }`}
                  >
                    <s.icon aria-hidden className="h-4 w-4 text-teal-brand" />
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-3 rounded-2xl bg-white p-3">
              <img
                src="/avatars/perawat-sari.svg"
                alt=""
                aria-hidden
                className="h-10 w-10 rounded-full bg-mint-100"
              />
              <div className="text-sm">
                <p className="font-semibold text-forest-900">Sari</p>
                <p className="text-xs text-sage-500">Perawat · loket</p>
              </div>
            </div>
          </aside>

          <div className="p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                      stage.state === "Sudah jalan"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {stage.state}
                  </span>
                  <span className="flex items-center gap-2 text-sm text-sage-500">
                    <Video aria-hidden className="h-4 w-4 text-teal-brand" />
                    Konsultasi Budi dengan dr. Ayu
                  </span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-semibold text-forest-900 sm:text-3xl">
                  {stage.title}
                </h3>
                <p className="mt-2 max-w-xl leading-relaxed text-sage-500">
                  {stage.body}
                </p>

                <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_220px]">
                  <pre className="overflow-x-auto rounded-2xl bg-forest-900 p-5 font-mono text-[13px] leading-6 text-emerald-50">
                    {stage.code}
                  </pre>
                  <div className="flex items-end justify-center gap-4">
                    <figure className="text-center">
                      <img
                        src="/avatars/dokter-ayu.svg"
                        alt="Ilustrasi avatar dr. Ayu"
                        className="h-24 w-24 rounded-3xl border-4 border-mint-100 bg-mint-50"
                      />
                      <figcaption className="mt-2 text-sm font-semibold text-forest-900">
                        dr. Ayu
                      </figcaption>
                    </figure>
                    <figure className="text-center">
                      <img
                        src="/avatars/pasien-budi.svg"
                        alt="Ilustrasi avatar Budi"
                        className="h-20 w-20 rounded-3xl border-4 border-mint-100 bg-mint-50"
                      />
                      <figcaption className="mt-2 text-sm font-semibold text-forest-900">
                        Budi
                      </figcaption>
                    </figure>
                  </div>
                </div>

                {stage.id === "pemeriksaan" ? (
                  <div className="mt-5 rounded-2xl border border-mint-100 bg-mint-50 p-4">
                    <EcgLine />
                    <div className="flex flex-wrap gap-2 text-xs font-semibold">
                      <span className="rounded-full bg-white px-2.5 py-1 text-teal-brand">TD 120/80 mmHg</span>
                      <span className="rounded-full bg-white px-2.5 py-1 text-teal-brand">Nadi 72×/mnt</span>
                      <span className="rounded-full bg-white px-2.5 py-1 text-teal-brand">SpO₂ 98%</span>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
      <p className="mt-4 text-center text-sm text-sage-500">
        Pilih tahapnya untuk mencoba. Ilustrasi dengan data contoh fiktif.
      </p>
    </div>
  );
}

function Reveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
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

const GATE_ITEMS = ["Patient", "Encounter", "Observation", "Condition", "MedicationRequest", "Composition"];

function ValidationGate() {
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-sage-300/60 bg-white px-6 py-10">
      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-gold-400" aria-hidden />
      <div className="pointer-events-none absolute left-1/2 top-6 flex h-12 w-12 -translate-x-1/2 items-center justify-center rounded-full bg-forest-900 text-gold-400" aria-hidden>
        <ShieldCheck className="h-6 w-6" />
      </div>
      <div className="mt-16 grid items-center gap-8 md:grid-cols-2">
        <div>
          <p className="text-center text-sm font-semibold uppercase tracking-wide text-sage-500">
            Sebelum gerbang
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {GATE_ITEMS.map((item) => (
              <span
                key={item}
                className="rounded-full border border-dashed border-sage-300 px-3.5 py-1.5 font-mono text-sm text-sage-500"
              >
                {item}?
              </span>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-sage-500">
            Data masuk apa adanya — belum tentu valid, belum tentu aman.
          </p>
        </div>
        <div>
          <p className="text-center text-sm font-semibold uppercase tracking-wide text-teal-brand">
            Sesudah gerbang
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {GATE_ITEMS.map((item, i) => (
              <motion.span
                key={item}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12, duration: 0.3 }}
                className="inline-flex items-center gap-1.5 rounded-full bg-mint-50 px-3.5 py-1.5 font-mono text-sm font-semibold text-forest-900"
              >
                <Check aria-hidden className="h-3.5 w-3.5 text-emerald-600" />
                {item}
              </motion.span>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-sage-500">
            Tervalidasi FHIR R4, teraudit, siap dipertukarkan.
          </p>
        </div>
      </div>
    </div>
  );
}

const PILLARS = [
  {
    icon: Braces,
    title: "FHIR R4 sejak lahir",
    body: "Bukan tabel bebas yang sulit dipertukarkan. Data klinis disimpan dan dikembalikan sebagai JSON FHIR murni, error berbentuk OperationOutcome.",
  },
  {
    icon: ShieldCheck,
    title: "AI dibatasi arsitektur",
    body: "Scribe hanya membuat draf SOAP dan secara arsitektur tidak punya jalur ke database. Batas ini diperiksa mesin lewat spek AEL, bukan sekadar janji.",
  },
  {
    icon: ScanLine,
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
    short: "Bukan",
    a: "SehatFHIR adalah proyek portofolio/demo. Semua data pasien bersifat fiktif, tanpa klaim kepatuhan regulasi, dan tanpa integrasi SATUSEHAT nyata pada MVP.",
  },
  {
    q: "Apakah AI menulis rekam medis secara otomatis?",
    short: "Tidak pernah",
    a: "AI hanya menyusun draf SOAP; dokter wajib meninjau dan menyetujui sebelum draf menjadi catatan resmi. Secara arsitektur scribe tidak bisa menyentuh database.",
  },
  {
    q: "Apakah dashboard dan login sudah ada?",
    short: "Belum",
    a: "Yang live hari ini: API Patient dan Encounter, validasi FHIR, audit log, dan landing ini. Dashboard klinik dan RBAC adalah milestone berikutnya.",
  },
  {
    q: "Kenapa FHIR R4?",
    short: "Standar dunia",
    a: "FHIR adalah standar pertukaran data kesehatan yang dipakai dunia. Data sebagai resource FHIR sejak awal membuat rekam medis siap dipertukarkan antar-sistem.",
  },
  {
    q: "Data demo saya tersimpan permanen?",
    short: "Tidak",
    a: "Runtime saat ini in-memory; data hilang saat server restart. Adapter PostgreSQL masuk roadmap setelah dashboard.",
  },
];

export function App() {
  const apiStatus = useApiStatus();

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-mint-50 font-sans text-forest-900">
        <header className="sticky top-0 z-10 border-b border-sage-300/40 bg-mint-50/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
            <a href="#" className="flex items-center gap-2 font-display text-xl font-semibold">
              <HeartPulse aria-hidden className="h-6 w-6 text-teal-brand" />
              SehatFHIR
            </a>
            <nav className="hidden items-center gap-7 text-sm font-medium text-sage-500 md:flex">
              <a className="hover:text-forest-900" href="#alur">Alur</a>
              <a className="hover:text-forest-900" href="#gerbang">Validasi</a>
              <a className="hover:text-forest-900" href="#api">API live</a>
              <a className="hover:text-forest-900" href="#roadmap">Roadmap</a>
              <a className="hover:text-forest-900" href="#faq">FAQ</a>
            </nav>
            <div className="flex items-center gap-3">
              <ApiBadge status={apiStatus} />
              <a
                href={REPO_URL}
                className="hidden items-center gap-2 rounded-full bg-gold-400 px-4 py-2 text-sm font-bold text-forest-900 hover:bg-gold-500 sm:inline-flex"
              >
                <Code2 aria-hidden className="h-4 w-4" />
                GitHub
              </a>
            </div>
          </div>
        </header>

        <main>
          {/* Hero */}
          <section className="mx-auto w-full max-w-6xl px-6 pb-20 pt-16 text-center lg:pt-24">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            >
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-brand">
                Mini-EMR klinik · HL7 FHIR R4 · AI Clinical Scribe
              </p>
              <h1 className="mx-auto mt-5 max-w-4xl font-display text-5xl font-semibold leading-[1.05] tracking-tight lg:text-7xl">
                Rekam medis yang lahir sebagai FHIR, ditulis dokter — bukan AI.
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-sage-500">
                SehatFHIR menyimpan data klinis sebagai resource FHIR R4 yang
                tervalidasi, dan membatasi AI hanya sebagai penyusun draf SOAP
                yang wajib disetujui dokter. API-nya live dan bisa kamu coba
                sekarang.
              </p>
              <div className="mt-9 flex flex-wrap justify-center gap-3">
                <a
                  href={API_URL ? `${API_URL}/` : "#api"}
                  className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3.5 font-bold text-forest-900 shadow-lg shadow-gold-400/30 hover:bg-gold-500"
                >
                  Coba API live
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </a>
                <a
                  href="#alur"
                  className="inline-flex items-center gap-2 rounded-full border border-sage-300 bg-white px-6 py-3.5 font-semibold text-forest-900 hover:border-teal-brand"
                >
                  Lihat alurnya
                </a>
              </div>
              <p className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-sage-500">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck aria-hidden className="h-4 w-4 text-emerald-600" />
                  CI hijau di GitHub
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <LockKeyhole aria-hidden className="h-4 w-4 text-teal-brand" />
                  Arsitektur terverifikasi AEL
                </span>
                <span>Demo — semua data fiktif</span>
              </p>
            </motion.div>

            <HeroMockup />
          </section>

          {/* Pillars */}
          <section id="alur" className="bg-white">
            <div className="mx-auto w-full max-w-6xl px-6 py-20">
              <Reveal>
                <h2 className="mx-auto max-w-3xl text-center font-display text-4xl font-semibold leading-tight lg:text-5xl">
                  Masalahnya bukan kurang fitur. Masalahnya data yang terkunci
                  dan AI yang terlalu bebas.
                </h2>
                <p className="mx-auto mt-5 max-w-3xl text-center text-lg leading-relaxed text-sage-500">
                  EMR kecil biasanya menyimpan data dalam format internal yang
                  tidak bisa dipertukarkan, sementara AI scribe yang menulis
                  langsung ke rekam medis adalah risiko klinis. SehatFHIR
                  menyelesaikan dua-duanya di level arsitektur.
                </p>
              </Reveal>
              <div className="mt-12 grid gap-6 md:grid-cols-3">
                {PILLARS.map((pillar, i) => (
                  <Reveal key={pillar.title} delay={i * 0.12}>
                    <article className="h-full rounded-[24px] border border-mint-100 bg-mint-50 p-7">
                      <pillar.icon aria-hidden className="h-8 w-8 text-teal-brand" />
                      <h3 className="mt-5 font-display text-2xl font-semibold">
                        {pillar.title}
                      </h3>
                      <p className="mt-3 leading-relaxed text-sage-500">
                        {pillar.body}
                      </p>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* Validation gate */}
          <section id="gerbang" className="mx-auto w-full max-w-6xl px-6 py-20">
            <Reveal>
              <h2 className="mx-auto max-w-3xl text-center font-display text-4xl font-semibold leading-tight lg:text-5xl">
                Tidak ada data yang lewat tanpa diperiksa.
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-center text-lg leading-relaxed text-sage-500">
                Setiap resource melewati gerbang validasi FHIR R4 sebelum
                disimpan. Yang tidak valid ditolak sebagai{" "}
                <span className="font-mono text-base">OperationOutcome</span>,
                bukan diam-diam tersimpan.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-12">
                <ValidationGate />
              </div>
            </Reveal>
          </section>

          {/* Live API */}
          <section id="api" className="bg-forest-900 text-emerald-50">
            <div className="mx-auto grid w-full max-w-6xl items-start gap-12 px-6 py-20 lg:grid-cols-2">
              <Reveal>
                <div>
                  <h2 className="font-display text-4xl font-semibold leading-tight lg:text-5xl">
                    Bukan mockup — API-nya live.
                  </h2>
                  <p className="mt-5 text-lg leading-relaxed text-emerald-100/80">
                    Endpoint di samping berjalan sungguhan di server demo.
                    Registrasi pasien, pencarian, dan pembuatan kunjungan bisa
                    dicoba langsung; data yang kamu buat bersifat fiktif dan
                    hilang saat server restart.
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <ApiBadge status={apiStatus} dark />
                    {API_URL ? (
                      <span className="font-mono text-sm text-emerald-100/70">
                        {API_URL}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-7 flex items-start gap-2 text-sm leading-relaxed text-emerald-100/70">
                    <Pill aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                    Stack: Bun + Hono (API) · React + Vite (web) ·
                    PostgreSQL/Drizzle (skema siap, runtime in-memory) · spek
                    arsitektur AEL diperiksa di CI.
                  </p>
                </div>
              </Reveal>
              <Reveal delay={0.15}>
                <div className="overflow-hidden rounded-[24px] border border-white/15 bg-white/5">
                  {ENDPOINTS.map(([method, path, desc]) => (
                    <div
                      key={path}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 px-6 py-5 last:border-b-0"
                    >
                      <span
                        className={`w-14 font-mono text-sm font-bold ${
                          method === "POST" ? "text-gold-400" : "text-emerald-200"
                        }`}
                      >
                        {method}
                      </span>
                      <span className="font-mono text-sm">{path}</span>
                      <span className="w-full text-sm text-emerald-100/60 sm:w-auto sm:flex-1 sm:text-right">
                        {desc}
                      </span>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </section>

          {/* Roadmap */}
          <section id="roadmap" className="mx-auto w-full max-w-6xl px-6 py-20">
            <Reveal>
              <h2 className="mx-auto max-w-3xl text-center font-display text-4xl font-semibold leading-tight lg:text-5xl">
                Status jujur: yang jalan dan yang menyusul.
              </h2>
            </Reveal>
            <div className="mt-12 grid gap-6 md:grid-cols-2">
              <Reveal>
                <article className="h-full rounded-[24px] border border-emerald-200 bg-emerald-50/70 p-8">
                  <h3 className="font-display text-2xl font-semibold text-emerald-900">
                    Sudah jalan
                  </h3>
                  <ul className="mt-5 space-y-3.5">
                    {ROADMAP_DONE.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <BadgeCheck aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                        <span className="leading-relaxed text-forest-900">{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
              <Reveal delay={0.12}>
                <article className="h-full rounded-[24px] border border-amber-200 bg-amber-50/70 p-8">
                  <h3 className="font-display text-2xl font-semibold text-amber-900">
                    Milestone berikutnya
                  </h3>
                  <ul className="mt-5 space-y-3.5">
                    {ROADMAP_NEXT.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <ArrowRight aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                        <span className="leading-relaxed text-forest-900">{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            </div>
          </section>

          {/* FAQ */}
          <section id="faq" className="bg-white">
            <div className="mx-auto w-full max-w-4xl px-6 py-20">
              <Reveal>
                <h2 className="text-center font-display text-4xl font-semibold leading-tight lg:text-5xl">
                  Pertanyaan yang wajar ditanyakan.
                </h2>
              </Reveal>
              <div className="mt-10 divide-y divide-mint-100">
                {FAQ.map((item) => (
                  <details key={item.q} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
                      <span className="font-semibold text-forest-900">{item.q}</span>
                      <span className="shrink-0 rounded-full bg-mint-50 px-3 py-1 text-sm font-bold text-teal-brand">
                        {item.short}
                      </span>
                    </summary>
                    <p className="mt-3 max-w-3xl leading-relaxed text-sage-500">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          {/* Final CTA */}
          <section className="mx-auto w-full max-w-6xl px-6 py-20">
            <Reveal>
              <div className="overflow-hidden rounded-[32px] bg-forest-900 px-8 py-14 text-center text-white">
                <div className="mx-auto max-w-md">
                  <EcgLine dark />
                </div>
                <h2 className="mx-auto mt-6 max-w-2xl font-display text-4xl font-semibold leading-tight lg:text-5xl">
                  Lihat sendiri buktinya: API live, kode terbuka, arsitektur
                  terverifikasi.
                </h2>
                <div className="mt-9 flex flex-wrap justify-center gap-3">
                  <a
                    href={API_URL ? `${API_URL}/` : "#api"}
                    className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3.5 font-bold text-forest-900 hover:bg-gold-500"
                  >
                    Coba API live
                    <ArrowRight aria-hidden className="h-4 w-4" />
                  </a>
                  <a
                    href={REPO_URL}
                    className="inline-flex items-center gap-2 rounded-full border border-white/30 px-6 py-3.5 font-semibold text-white hover:bg-white/10"
                  >
                    <Code2 aria-hidden className="h-4 w-4" />
                    Baca kodenya
                  </a>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        <footer className="border-t border-sage-300/40">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-9 text-sm text-sage-500">
            <p className="flex items-center gap-2">
              <HeartPulse aria-hidden className="h-4 w-4 text-teal-brand" />
              SehatFHIR — proyek portofolio Rizqi Noor Fauzan
            </p>
            <p>
              Demo dengan data fiktif. Bukan sistem produksi, tanpa klaim
              kepatuhan regulasi.
            </p>
          </div>
          <p
            aria-hidden
            className="select-none overflow-hidden text-center font-display text-[18vw] font-semibold leading-[0.75] text-forest-900/5"
          >
            SehatFHIR
          </p>
        </footer>
      </div>
    </MotionConfig>
  );
}
