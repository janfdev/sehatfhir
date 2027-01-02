import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { useEffect, useState } from "react";
import { MotionConfig, motion, useScroll, useTransform } from "motion/react";
import { ArrowRight, Check, Github, Linkedin } from "iconoir-react";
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
    q: "Bagaimana cara mencoba SehatFHIR?",
    short: "Daftar tunggu",
    a: "Dashboard SehatFHIR bersifat privat untuk klinik yang sudah memiliki akun. Klinik yang ingin mencoba dapat masuk daftar tunggu demo gratis di halaman ini; undangan kami kirim bergiliran lewat email.",
  },
  {
    q: "Siapa saja yang bisa melihat data pasien?",
    short: "Sesuai peran",
    a: "Owner, admin, dokter, perawat, apoteker, dan tim IT punya akses sesuai perannya, dan setiap akses ke rekam medis tercatat.",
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


const SCENES = ["antrean", "konsultasi", "catatan", "setuju"] as const;

function LiveDashboard() {
  const [scene, setScene] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => setScene((v) => (v + 1) % SCENES.length), 3400);
    return () => window.clearInterval(id);
  }, [paused]);
  const stage = SCENES[scene];
  const queue = [
    ["A-011", "Budi Saputra", stage === "antrean" ? "Dipanggil" : "Diperiksa"],
    ["A-012", "Ratna Wijaya", "Menunggu"],
    ["A-013", "Agus Pratama", "Menunggu"],
  ] as const;
  return (
    <figure
      className="relative border-2 border-ink-900 bg-white shadow-[8px_8px_0_0_#21313a]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <figcaption className="flex items-center justify-between border-b-2 border-ink-900 bg-cream-100 px-5 py-3">
        <span className="font-display font-bold">Dashboard operasional — Poli Umum</span>
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-deep">
          <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-coral-500" />
          {stage === "antrean" ? "Antrean" : stage === "konsultasi" ? "Konsultasi" : stage === "catatan" ? "Draf AI" : "Disetujui"}
        </span>
      </figcaption>
      <div className="grid min-h-[260px] sm:min-h-[300px] gap-0 sm:grid-cols-[0.85fr_1.15fr]">
        <div className="border-b border-ink-900/10 p-5 sm:border-b-0 sm:border-r">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-500">Antrean pagi ini</p>
          <div className="mt-3 grid gap-2.5">
            {queue.map(([num, name, status], i) => (
              <motion.div
                key={num}
                layout
                animate={{ x: stage !== "antrean" && i === 0 ? 6 : 0, opacity: status === "Menunggu" && stage !== "antrean" ? 0.55 : 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
                className={`flex items-center justify-between border-2 px-3 py-2.5 ${i === 0 ? "border-coral-600 bg-cream-50" : "border-ink-900/15"}`}
              >
                <span>
                  <span className="font-display font-bold">{num}</span>
                  <span className="block text-sm font-medium">{name}</span>
                </span>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${status === "Menunggu" ? "text-ink-500" : "text-coral-600"}`}>{status}</span>
              </motion.div>
            ))}
          </div>
          <p className="mt-4 text-sm text-ink-500">6 pasien hari ini · 1 selesai</p>
        </div>
        <div className="relative p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-500">Ruang periksa — Budi Saputra</p>
          <div aria-hidden className="mt-4 flex h-9 items-center gap-1">
            {Array.from({ length: 28 }).map((_, i) => (
              <motion.span
                key={i}
                className="w-1 rounded bg-teal-deep"
                animate={stage === "konsultasi" ? { height: [6, 10 + ((i * 7) % 24), 8, 14 + ((i * 11) % 20), 6] } : { height: 6 }}
                transition={stage === "konsultasi" ? { duration: 0.9, repeat: Infinity, delay: i * 0.04, ease: "easeInOut" } : { duration: 0.3 }}
              />
            ))}
          </div>
          <div className="mt-3 min-h-[74px] text-[15px] leading-relaxed">
            {stage === "antrean" ? (
              <p className="text-ink-500">Budi dipanggil masuk. Riwayatnya sudah terbuka di layar dr. Ayu — kunjungan lalu, obat, alergi.</p>
            ) : stage === "konsultasi" ? (
              <>
                <p><span className="font-bold">dr. Ayu:</span> "Sudah berapa hari demamnya, Pak Budi?"</p>
                <p className="mt-1"><span className="font-bold">Budi:</span> "Dua hari, Dok. Badan pegal…"<span className="animate-pulse">▍</span></p>
              </>
            ) : (
              <div className="grid gap-2">
                {[
                  ["Keluhan", "Demam dua hari, badan pegal"],
                  ["Pemeriksaan", "Suhu 38,4 °C · Tensi 120/80"],
                  ["Rencana", "Parasetamol 500 mg, 3× sehari"],
                ].map(([title, text], i) => (
                  <motion.p
                    key={title}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.35, type: "spring", stiffness: 260, damping: 26 }}
                    className="border-l-4 border-teal-deep bg-cream-50 px-3 py-2"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-widest text-teal-deep">{title}</span>
                    <span className="block font-medium">{text}</span>
                  </motion.p>
                ))}
              </div>
            )}
          </div>
          {stage === "setuju" ? (
            <motion.p
              initial={{ scale: 1.7, rotate: -16, opacity: 0 }}
              animate={{ scale: 1, rotate: -6, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 18 }}
              className="absolute bottom-5 right-5 rounded-lg border-[3px] border-teal-deep bg-white/80 px-3 py-1 font-display text-base font-bold uppercase tracking-widest text-teal-deep"
            >
              Disetujui dokter
            </motion.p>
          ) : null}
        </div>
      </div>
      <div className="flex gap-2 border-t border-ink-900/10 px-5 py-3">
        {SCENES.map((name, i) => (
          <Button variant="outline"
            key={name}
            type="button"
            aria-label={`Adegan ${name}`}
            onClick={() => setScene(i)}
            className={`h-1.5 flex-1 ${i === scene ? "bg-coral-500" : "bg-ink-900/15"}`}
          />
        ))}
      </div>
    </figure>
  );
}


function WaitlistForm({ dark = false }: { dark?: boolean }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [position, setPosition] = useState<number | null>(null);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setState("sending");
    const data = new FormData(event.currentTarget);
    try {
      const res = await fetch(`${API_URL}/api/waitlist`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          clinic: data.get("clinic"),
          email: data.get("email"),
        }),
      });
      if (!res.ok) throw new Error("invalid");
      const body = await res.json();
      setPosition(body.position ?? null);
      setState("done");
    } catch {
      setState("error");
    }
  };
  if (state === "done") {
    return (
      <p className={`border-2 p-5 font-semibold ${dark ? "border-white/40 bg-white/10 text-white" : "border-teal-deep bg-teal-soft text-teal-deep"}`}>
        Terima kasih — Anda masuk daftar tunggu demo gratis{position ? ` di urutan ke-${position}` : ""}. Kami hubungi lewat email saat giliran klinik Anda tiba.
      </p>
    );
  }
  const input = `w-full rounded-xl border-2 px-4 py-3 font-medium outline-none focus:border-coral-500 ${dark ? "border-white/30 bg-white text-ink-900 placeholder:text-ink-500" : "border-ink-900/25 bg-white placeholder:text-ink-500"}`;
  return (
    <form onSubmit={submit} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">Nama Anda<Input name="name" required placeholder="Nama Anda" className={input} /></label>
        <label className="grid gap-1 text-sm font-semibold">Nama klinik / rumah sakit<Input name="clinic" required placeholder="Nama klinik" className={input} /></label>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="grid flex-1 gap-1 text-sm font-semibold">Email<Input name="email" type="email" required placeholder="Email Anda" className={input} /></label>
        <Button variant="outline"
          type="submit"
          disabled={state === "sending"}
          className="shrink-0 rounded-full bg-coral-500 px-6 py-3 font-bold text-white hover:bg-coral-600 disabled:opacity-60"
        >
          {state === "sending" ? "Mendaftarkan…" : "Minta demo gratis"}
        </Button>
      </div>
      {state === "error" ? (
        <p className={`text-sm font-semibold ${dark ? "text-apricot-300" : "text-coral-600"}`}>
          Belum berhasil terkirim. Periksa isian Anda, lalu coba lagi.
        </p>
      ) : (
        <p className={`text-sm ${dark ? "text-emerald-50/75" : "text-ink-500"}`}>
          Demo diberikan bergiliran. Data Anda hanya dipakai untuk menghubungi soal demo, tidak dibagikan ke pihak lain.
        </p>
      )}
    </form>
  );
}

export function App() {
  const apiStatus = useApiStatus();
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-cream-50 font-sans text-ink-900">
        <header className="border-b border-ink-900/10">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 sm:py-5">
            <a href="#" className="flex items-center gap-2.5 font-display text-[22px] font-bold tracking-tight">
              <img src="/logo-mark.svg" alt="" aria-hidden className="h-9 w-9" />
              SehatFHIR
            </a>
            <div className="flex items-center gap-6">
              <p className="hidden items-center gap-2 text-sm font-medium text-ink-500 sm:flex">
                <span aria-hidden className={`h-2 w-2 rounded-full ${apiStatus === "online" ? "bg-emerald-600" : apiStatus === "offline" ? "bg-red-500" : "bg-amber-400"}`} />
                {apiStatus === "online" ? "Sistem aktif" : apiStatus === "offline" ? "Sistem sedang istirahat" : "Memeriksa sistem…"}
              </p>
              <a href="#demo" className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-coral-600">
                Minta demo gratis
              </a>
            </div>
          </div>
        </header>

        <main>
          <section className="mx-auto w-full max-w-6xl px-6 pb-16 pt-10 lg:pt-14">
            <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr]">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: "easeOut" }}>
                <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-teal-deep">
                  Sistem penunjang untuk rumah sakit & klinik
                </p>
                <h1 className="mt-3 font-display text-[38px] font-bold leading-[1.02] sm:text-6xl tracking-tight sm:text-6xl">
                  Catatan klinik yang
                  <br />
                  tersusun sendiri.
                  <br />
                  <span className="text-coral-500">Dokter tinggal menyetujui.</span>
                </h1>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}>
                <p className="text-lg leading-relaxed text-ink-500">
                  SehatFHIR membantu rumah sakit dan klinik mengurangi antrean dan pekerjaan manual: antrean poli dan pengambilan obat yang terlihat jelas, catatan konsultasi yang disusun AI lalu disetujui dokter, dan rekam medis standar FHIR yang siap terhubung ke sistem lain.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <a href="#demo" className="inline-flex items-center gap-2 rounded-full bg-coral-500 px-7 py-3.5 font-bold text-white hover:bg-coral-600">
                    Minta demo gratis
                    <ArrowRight aria-hidden className="h-4 w-4" />
                  </a>
                  <a href="#hari-ini" className="font-bold underline decoration-coral-500 decoration-2 underline-offset-4 hover:text-coral-600">
                    Lihat satu hari di klinik
                  </a>
                </div>
              </motion.div>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.2, ease: "easeOut" }}
              className="mt-8"
            >
              <LiveDashboard />
              <p className="mt-4 text-sm text-ink-500">
                Inilah alur kerja SehatFHIR setiap hari: antrean bergerak, konsultasi ditranskrip, draf catatan tersusun, dokter menyetujui. Arahkan kursor untuk menjeda adegannya.
              </p>
            </motion.div>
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


          <section className="mx-auto w-full max-w-6xl px-6 pb-20">
            <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-teal-deep">Masalah yang diselesaikan</p>
            <h2 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight lg:text-5xl">
              Rumah sakit tidak kekurangan tenaga. Rumah sakit kekurangan alur yang terlihat.
            </h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                ["Antrean tidak terlihat", "Pasien menunggu tanpa tahu gilirannya, loket menjawab pertanyaan yang sama berulang kali.", "A-014 · estimasi 12 menit"],
                ["Dokter mengetik, bukan memeriksa", "Sebagian waktu konsultasi habis untuk formulir dan catatan yang diketik ulang.", "Draf catatan tersusun otomatis"],
                ["Data tercecer antar unit", "Poli, farmasi, dan rekam medis memegang catatan sendiri-sendiri yang tidak saling bicara.", "Satu riwayat standar FHIR"],
              ].map(([title, body, chip]) => (
                <article key={title} className="rounded-3xl border border-ink-900/10 bg-white p-6 shadow-sm">
                  <h3 className="font-display text-2xl font-bold leading-tight">{title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-500">{body}</p>
                  <p className="mt-5 inline-block rounded-full bg-teal-soft px-3.5 py-1.5 text-sm font-bold text-teal-deep">{chip}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="border-y border-ink-900/10 bg-white">
            <div className="mx-auto w-full max-w-6xl px-6 py-20">
              <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-teal-deep">Fitur unggulan</p>
              <h2 className="mt-3 max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight lg:text-5xl">
                Modul penunjang yang bisa dipasang bertahap.
              </h2>
              <p className="mt-4 max-w-2xl leading-relaxed text-ink-500">
                SehatFHIR tidak mengganti sistem rumah sakit yang sudah berjalan. Ia duduk di sampingnya sebagai lapisan penunjang — mulai dari satu modul, lalu bertumbuh.
              </p>
              <div className="mt-12 grid gap-5 lg:grid-cols-2">
                <article className="rounded-3xl bg-cream-100 p-7">
                  <h3 className="font-display text-2xl font-bold">Antrean poli & pengambilan obat</h3>
                  <p className="mt-2 leading-relaxed text-ink-500">Nomor antrean, estimasi tunggu, dan status resep terlihat pasien dan petugas secara real-time. Farmasi memanggil berdasarkan kesiapan obat, bukan urutan kertas.</p>
                  <div className="mt-6 grid gap-2.5">
                    {[["A-014","Budi Saputra","Obat siap diambil","bg-teal-deep text-white"],["A-015","Ratna Wijaya","Sedang disiapkan","bg-apricot-300"],["A-016","Agus Pratama","Menunggu resep","bg-white"]].map(([num,name,status,cls]) => (
                      <div key={num} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm">
                        <span><span className="font-display font-bold">{num}</span><span className="block text-sm text-ink-500">{name}</span></span>
                        <span className={`rounded-full px-3 py-1 text-xs font-bold ${cls}`}>{status}</span>
                      </div>
                    ))}
                  </div>
                </article>
                <article className="rounded-3xl bg-teal-deep p-7 text-white">
                  <h3 className="font-display text-2xl font-bold">AI Clinical Scribe</h3>
                  <p className="mt-2 leading-relaxed text-emerald-50/85">Konsultasi ditranskrip dan disusun menjadi draf catatan terstruktur. Dokter memeriksa dan menyetujui — AI tidak pernah mengambil keputusan medis, audio tidak disimpan.</p>
                  <div aria-hidden className="mt-6 flex h-10 items-center gap-1">
                    {Array.from({length:32}).map((_,i)=>(
                      <motion.span key={i} className="w-1 rounded bg-apricot-300"
                        animate={{height:[6,10+((i*7)%26),8,14+((i*11)%22),6]}}
                        transition={{duration:1.1,repeat:Infinity,delay:i*0.05,ease:"easeInOut"}} />
                    ))}
                  </div>
                  <p className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-[15px]">"Demam dua hari, suhu 38,4. Parasetamol tiga kali sehari sesudah makan."</p>
                  <p className="mt-3 inline-block rotate-[-3deg] rounded-md border-2 border-apricot-300 px-3 py-1 font-display text-sm font-bold uppercase tracking-widest text-apricot-300">Disetujui dokter</p>
                </article>
                <article className="rounded-3xl border border-ink-900/10 bg-white p-7 shadow-sm">
                  <h3 className="font-display text-2xl font-bold">Rekam medis standar FHIR R4</h3>
                  <p className="mt-2 leading-relaxed text-ink-500">Pasien, kunjungan, hasil, diagnosis, resep, dan catatan tersimpan dalam format standar internasional yang sama dengan arah SATUSEHAT — siap dipertukarkan, tidak terkunci vendor.</p>
                  <div className="mt-6 flex flex-wrap gap-2">
                    {["Patient","Encounter","Observation","Condition","MedicationRequest","Composition"].map((r)=>(
                      <span key={r} className="rounded-full border border-teal-deep/30 bg-teal-soft px-3.5 py-1.5 text-sm font-bold text-teal-deep">{r}</span>
                    ))}
                  </div>
                </article>
                <article className="rounded-3xl border border-ink-900/10 bg-white p-7 shadow-sm">
                  <h3 className="font-display text-2xl font-bold">Dashboard operasional</h3>
                  <p className="mt-2 leading-relaxed text-ink-500">Manajemen melihat hari ini dalam satu layar: kunjungan per jam, antrean terpanjang, catatan menunggu persetujuan, dan unit yang paling terbebani.</p>
                  <div className="mt-6 flex h-28 items-end gap-2">
                    {[2,6,9,7,5,4,8,6,3].map((v,i)=>(
                      <motion.div key={i} initial={{height:0}} whileInView={{height:`${v*11}%`}} viewport={{once:true}}
                        transition={{duration:0.6,delay:i*0.06}} className={`flex-1 rounded-t-lg ${v===9?"bg-coral-500":"bg-teal-deep"}`} />
                    ))}
                  </div>
                  <p className="mt-2 text-sm text-ink-500">Puncak kunjungan pukul 09.00</p>
                </article>
              </div>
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
                ["Apoteker & kasir", "Resep masuk antrean farmasi, stok terpantau, tagihan dibuat otomatis dan pasien membayar dengan QRIS."],
                ["Pemilik rumah sakit", "Pendapatan, kunjungan per poli, dan tagihan lunas terlihat dalam satu dashboard, tanpa mengubah data klinis."],
                ["Tim IT", "Pengguna, peran, dan audit log siapa mengubah apa, tanpa akses ke data klinis pasien."],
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
                  SehatFHIR dibuka bergiliran lewat daftar tunggu, supaya setiap klinik didampingi saat mulai. Tinggalkan nama dan email Anda — undangan demo gratis kami kirim saat giliran Anda tiba.
                </p>
                <div id="demo" className="mt-7 scroll-mt-10">
                  <WaitlistForm dark />
                </div>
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

        <footer className="bg-ink-900 text-white">
          <div className="mx-auto w-full max-w-6xl px-6 py-14">
            <div className="grid gap-10 md:grid-cols-[1.3fr_0.7fr_0.7fr]">
              <div>
                <p className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight">
                  <img src="/logo-mark.svg" alt="" aria-hidden className="h-9 w-9" />
                  SehatFHIR
                </p>
                <p className="mt-4 max-w-sm leading-relaxed text-white/70">
                  Sistem penunjang untuk rumah sakit & klinik. Dokter fokus merawat, AI menyusun drafnya, catatan tersimpan rapi dalam standar FHIR.
                </p>
                <div className="mt-6 flex gap-3">
                  <a
                    href="https://github.com/janfdev"
                    aria-label="GitHub Rizqi Noor Fauzan"
                    className="flex h-11 w-11 items-center justify-center border border-white/25 text-white transition hover:border-coral-500 hover:bg-coral-500"
                  >
                    <Github aria-hidden className="h-5 w-5" />
                  </a>
                  <a
                    href="https://www.linkedin.com/in/rizqinoorfauzan/"
                    aria-label="LinkedIn Rizqi Noor Fauzan"
                    className="flex h-11 w-11 items-center justify-center border border-white/25 text-white transition hover:border-coral-500 hover:bg-coral-500"
                  >
                    <Linkedin aria-hidden className="h-5 w-5" />
                  </a>
                </div>
              </div>
              <nav aria-label="Produk" className="grid content-start gap-3">
                <p className="font-display font-bold uppercase tracking-widest text-white/50">Produk</p>
                <a href="#hari-ini" className="font-medium text-white/85 hover:text-white">Satu hari di klinik</a>
                <a href="#pertanyaan" className="font-medium text-white/85 hover:text-white">Pertanyaan umum</a>
                <a href="#demo" className="font-medium text-white/85 hover:text-white">Daftar tunggu demo</a>
              </nav>
              <nav aria-label="Akses" className="grid content-start gap-3">
                <p className="font-display font-bold uppercase tracking-widest text-white/50">Akses</p>
                <p className="leading-relaxed text-white/70">
                  Dashboard bersifat privat, hanya untuk klinik yang sudah memiliki akun.
                </p>
                <a href="/dashboard" className="font-medium text-white/85 underline decoration-coral-500 decoration-2 underline-offset-4 hover:text-white">
                  Masuk untuk pemilik akun
                </a>
              </nav>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-6 text-sm text-white/60">
              <p>© 2027 SehatFHIR — dibuat oleh Rizqi Noor Fauzan · Open source MIT · Data demo fiktif, bukan untuk layanan klinis nyata tanpa penyesuaian dan persetujuan resmi</p>
              <p>Cirebon, Indonesia</p>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
