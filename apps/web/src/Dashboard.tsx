import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Community,
  Healthcare,
  Microphone,
  Notes,
  Pause,
} from "iconoir-react";
import { ApprovalCard } from "./components/approval-card";
import { Toaster, toast } from "./components/toast-stack";

const API = (import.meta.env.VITE_API_URL as string | undefined) ?? "";

interface Patient {
  id: string;
  name?: Array<{ given?: string[]; family?: string }>;
  gender?: string;
  birthDate?: string;
  identifier?: Array<{ value?: string }>;
}
interface Encounter {
  id: string;
  status: string;
  subject?: { reference?: string; display?: string };
  reasonCode?: Array<{ text?: string }>;
  queueNumber?: string;
}

type Stage = "planned" | "arrived" | "in-progress" | "finished";
const STAGES: Array<{ key: Stage; label: string; action: string }> = [
  { key: "planned", label: "Menunggu", action: "Panggil" },
  { key: "arrived", label: "Dipanggil", action: "Masuk ruang" },
  { key: "in-progress", label: "Diperiksa", action: "Selesaikan" },
  { key: "finished", label: "Selesai", action: "" },
];
const NEXT: Record<Stage, Stage | null> = {
  planned: "arrived",
  arrived: "in-progress",
  "in-progress": "finished",
  finished: null,
};

const TRANSCRIPT = [
  ["dr. Ayu", "Sudah berapa hari demamnya, Pak Budi?"],
  ["Budi", "Dua hari, Dok. Badan pegal, tenggorokan agak sakit."],
  ["dr. Ayu", "Suhu 38,4, tensi 120/80. Tenggorokan kemerahan, paru bersih."],
  ["dr. Ayu", "Kita beri parasetamol tiga kali sehari sesudah makan. Istirahat cukup, kembali bila demam lewat tiga hari."],
] as const;

const SOAP = [
  ["Keluhan", "Demam dua hari, badan pegal, tenggorokan sakit."],
  ["Pemeriksaan", "Suhu 38,4 °C · Tensi 120/80 · Tenggorokan kemerahan · Paru bersih."],
  ["Diagnosis", "Demam, dugaan infeksi saluran napas atas (R50.9)."],
  ["Rencana", "Parasetamol 500 mg 3× sehari sesudah makan. Istirahat. Kontrol bila demam > 3 hari."],
] as const;

function patientName(p?: Patient): string {
  const n = p?.name?.[0];
  return [n?.given?.join(" "), n?.family].filter(Boolean).join(" ") || "Pasien";
}
function age(birthDate?: string): string {
  if (!birthDate) return "";
  const years = Math.floor((Date.now() - Date.parse(birthDate)) / 31557600000);
  return `${years} tahun`;
}

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{shown}</>;
}

type ScribePhase = "idle" | "listening" | "drafting" | "review" | "approved";


const HOURS = [
  ["07", 2], ["08", 6], ["09", 9], ["10", 7], ["11", 5],
  ["13", 4], ["14", 8], ["15", 6], ["16", 3], ["17", 2],
] as const;

function VisitChart() {
  const max = Math.max(...HOURS.map(([, v]) => v));
  return (
    <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold">Kunjungan per jam</h2>
        <p className="text-sm text-neutral-500">Puncak pukul 09.00 — antrean paling panjang sebelum jam sepuluh.</p>
      </div>
      <div className="mt-6 flex h-40 items-end gap-1.5 overflow-hidden sm:gap-3">
        {HOURS.map(([hour, value], i) => (
          <div key={hour} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className="text-xs font-bold tabular-nums">{value}</span>
            <motion.div
              initial={{ height: 0 }}
              whileInView={{ height: `${(value / max) * 72}%` }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.6, delay: i * 0.06, ease: "easeOut" }}
              className={`w-full ${value === max ? "bg-teal-600" : "bg-teal-600"}`}
            />
            <span className="text-[10px] font-medium text-neutral-500 sm:text-xs">{hour}.00</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const NAV = [
  ["Hari ini", true],
  ["Antrean", false],
  ["Pasien", false],
  ["Ruang periksa", false],
  ["Resep", false],
  ["Laporan", false],
  ["Pengaturan", false],
] as const;
const NAV_ICONS = [Activity, CalendarCheck, Community, Healthcare, Notes, BadgeCheck, Pause];

export function Dashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [selectedId, setSelectedId] = useState<string>("budi");
  const [online, setOnline] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [phase, setPhase] = useState<ScribePhase>("idle");
  const [lines, setLines] = useState(0);
  const [typed, setTyped] = useState(0);
  const [soapShown, setSoapShown] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, eRes] = await Promise.all([
          fetch(`${API}/api/fhir/Patient`),
          fetch(`${API}/api/fhir/Encounter`),
        ]);
        const pBundle = await pRes.json();
        const eBundle = await eRes.json();
        setPatients((pBundle.entry ?? []).map((e: { resource: Patient }) => e.resource));
        setEncounters((eBundle.entry ?? []).map((e: { resource: Encounter }) => e.resource));
        setOnline(true);
      } catch {
        setOnline(false);
      }
    })();
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const patientById = useMemo(
    () => new Map(patients.map((p) => [p.id, p])),
    [patients],
  );
  const selected = patientById.get(selectedId);
  const selectedEncounter = encounters.find(
    (e) => e.subject?.reference === `Patient/${selectedId}`,
  );
  const waiting = encounters.filter((e) => e.status === "planned" || e.status === "arrived").length;
  const done = encounters.filter((e) => e.status === "finished").length;

  const advance = (enc: Encounter) => {
    const next = NEXT[enc.status as Stage];
    if (!next) return;
    setEncounters((prev) =>
      prev.map((e) => (e.id === enc.id ? { ...e, status: next } : e)),
    );
    const name = enc.subject?.display ?? "Pasien";
    toast(
      next === "arrived"
        ? `${enc.queueNumber} dipanggil — ${name}`
        : next === "in-progress"
          ? `${name} masuk ruang periksa`
          : `${name} selesai, resep tercetak`,
      { type: "success" },
    );
  };

  const startScribe = () => {
    timers.current.forEach(clearTimeout);
    setPhase("listening");
    setLines(0);
    setTyped(0);
    setSoapShown(0);
    let at = 600;
    TRANSCRIPT.forEach(([, text], i) => {
      timers.current.push(
        window.setTimeout(() => {
          setLines(i + 1);
          setTyped(0);
          const chars = text.length;
          for (let c = 1; c <= chars; c += 2) {
            timers.current.push(window.setTimeout(() => setTyped(c), c * 22));
          }
        }, at),
      );
      at += text.length * 22 + 900;
    });
    timers.current.push(window.setTimeout(() => setPhase("drafting"), at));
    SOAP.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setSoapShown(i + 1), at + 500 + i * 650));
    });
    timers.current.push(
      window.setTimeout(() => setPhase("review"), at + 500 + SOAP.length * 650 + 300),
    );
  };

  const approve = async () => {
    setPhase("approved");
    try {
      const subject = { reference: `Patient/${selectedId}` };
      const encounter = { reference: `Encounter/${selectedEncounter?.id ?? ""}` };
      const posts: Array<[string, unknown]> = [
        ["Observation", { resourceType: "Observation", status: "final", code: { text: "Suhu tubuh" }, subject, encounter, valueQuantity: { value: 38.4, unit: "Cel" } }],
        ["Condition", { resourceType: "Condition", clinicalStatus: { text: "active" }, code: { coding: [{ system: "http://hl7.org/fhir/sid/icd-10", code: "R50.9", display: "Fever" }], text: "Demam" }, subject, encounter }],
        ["MedicationRequest", { resourceType: "MedicationRequest", status: "active", intent: "order", medicationCodeableConcept: { text: "Parasetamol 500 mg" }, subject, encounter, dosageInstruction: [{ text: "3x sehari sesudah makan" }] }],
        ["Composition", { resourceType: "Composition", status: "final", type: { text: "Catatan SOAP" }, subject, encounter, date: new Date().toISOString(), author: [{ display: "dr. Ayu" }], title: `Catatan kunjungan ${patientName(selected)}`, section: SOAP.map(([title, text]) => ({ title, text: { status: "generated", div: `<div>${text}</div>` } })) }],
      ];
      for (const [type, body] of posts) {
        await fetch(`${API}/api/fhir/${type}`, {
          method: "POST",
          headers: { "content-type": "application/fhir+json" },
          body: JSON.stringify(body),
        });
      }
      toast("Catatan tersimpan ke riwayat pasien", { type: "success" });
    } catch {
      toast("Catatan belum tersimpan — periksa koneksi", { type: "error" });
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-neutral-50 text-neutral-900">
      <Toaster position="bottom-right" />
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Buka menu" onClick={() => setMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white lg:hidden">
              <span aria-hidden className="grid gap-1"><span className="block h-0.5 w-5 bg-neutral-900" /><span className="block h-0.5 w-5 bg-neutral-900" /><span className="block h-0.5 w-5 bg-neutral-900" /></span>
            </button>
          <a href="/" className="flex items-center gap-2.5 font-display text-[22px] font-bold tracking-tight">
            <img src="/logo-mark.svg" alt="" aria-hidden className="h-9 w-9" />
            SehatFHIR
          </a>
          </div>
          <p className="flex items-center gap-2 text-sm font-medium text-neutral-500">
            <span aria-hidden className={`h-2 w-2 rounded-full ${online ? "bg-emerald-600" : online === false ? "bg-red-500" : "bg-amber-400"}`} />
            {online ? "Sistem aktif" : online === false ? "Sistem sedang istirahat" : "Memeriksa sistem…"}
            <span className="ml-4 font-display text-base font-bold text-ink-900">Selasa pagi, klinik dr. Ayu</span>
          </p>
        </div>
      </header>


      <AnimatePresence>
        {menuOpen ? (
          <>
            <motion.button type="button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-neutral-900/50 lg:hidden" />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto bg-white px-4 py-6 shadow-xl lg:hidden"
            >
              <div className="flex items-center justify-between px-2">
                <p className="flex items-center gap-2 font-display text-lg font-bold">
                  <img src="/logo-mark.svg" alt="" aria-hidden className="h-8 w-8" /> SehatFHIR
                </p>
                <button type="button" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-lg font-bold">×</button>
              </div>
              <p className="mt-6 px-3 text-xs font-bold uppercase tracking-widest text-neutral-500">Klinik dr. Ayu</p>
              <nav className="mt-3 grid gap-1" aria-label="Menu dashboard">
                {NAV.map(([label, active], i) => {
                  const Icon = NAV_ICONS[i];
                  return (
                    <a key={label} href="#" aria-current={active ? "page" : undefined} onClick={() => setMenuOpen(false)}
                      className={`rounded-lg px-3 py-2.5 font-medium ${active ? "bg-neutral-900 text-white" : "text-neutral-600 hover:bg-neutral-100"}`}>
                      <span className="flex items-center gap-2.5"><Icon className="h-5 w-5" />{label}</span>
                    </a>
                  );
                })}
              </nav>
              <div className="mt-8 rounded-2xl border border-teal-100 bg-teal-50 p-4">
                <p className="font-display font-bold">Daftar tunggu demo</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-500">Klinik lain menunggu giliran mencoba SehatFHIR.</p>
              </div>
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
      <nav aria-label="Menu dashboard mobile" className="flex gap-2 overflow-x-auto border-b border-neutral-200 bg-white px-4 py-3 lg:hidden">
        {NAV.map(([label, active]) => (
          <a key={label} href="#" aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${active ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-600"}`}>
            {label}
          </a>
        ))}
      </nav>
      <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[220px_1fr]">
        <aside className="sticky top-0 hidden h-screen overflow-y-auto border-r border-neutral-200/10 px-4 py-8 lg:block">
          <p className="px-3 text-xs font-bold uppercase tracking-widest text-neutral-500">Klinik dr. Ayu</p>
          <nav className="mt-4 grid gap-1" aria-label="Menu dashboard">
            {NAV.map(([label, active], i) => {
              const Icon = NAV_ICONS[i];
              return (
              <a
                key={label}
                href="#"
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2.5 font-medium ${active ? "bg-neutral-900 text-white" : "text-neutral-500 hover:bg-neutral-100 hover:text-ink-900"}`}
              >
                <span className="flex items-center gap-2.5"><Icon className="h-4.5 w-4.5" />{label}</span>
              </a>
              );
            })}
          </nav>
          <div className="mt-8 rounded-2xl border border-teal-100 bg-teal-50 p-4">
            <p className="font-display font-bold">Daftar tunggu demo</p>
            <p className="mt-1 text-sm leading-relaxed text-neutral-500">Klinik lain menunggu giliran mencoba SehatFHIR.</p>
          </div>
        </aside>
      <main className="w-full min-w-0 px-4 py-8 sm:px-6">
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            [<Community key="i" className="h-6 w-6" />, encounters.length, "Pasien hari ini"],
            [<CalendarCheck key="i" className="h-6 w-6" />, waiting, "Menunggu giliran"],
            [<BadgeCheck key="i" className="h-6 w-6" />, done, "Selesai diperiksa"],
          ].map(([icon, value, label]) => (
            <div key={String(label)} className="flex items-center gap-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <span className="text-teal-700">{icon}</span>
              <p>
                <span className="font-display text-3xl font-bold sm:text-4xl"><CountUp value={Number(value)} /></span>
                <span className="block text-sm font-medium text-neutral-500">{label}</span>
              </p>
            </div>
          ))}
        </section>

        <VisitChart />

        <section aria-label="Papan antrean" className="mt-10">
          <h2 className="font-display text-2xl font-bold">Papan antrean</h2>
          <p className="mt-1 text-sm text-neutral-500">Klik kartu untuk membuka pasiennya. Tombolnya memindahkan antrean ke tahap berikutnya.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STAGES.map((stage) => (
              <div key={stage.key} className="rounded-2xl border border-neutral-200 bg-neutral-100/60 p-3">
                <p className="px-1 pb-3 font-display font-bold uppercase tracking-wide">{stage.label}</p>
                <div className="grid gap-3">
                  <AnimatePresence>
                    {encounters
                      .filter((e) => e.status === stage.key)
                      .map((enc) => {
                        const pid = enc.subject?.reference?.replace("Patient/", "") ?? "";
                        const patient = patientById.get(pid);
                        return (
                          <motion.article
                            key={enc.id}
                            layout
                            initial={{ opacity: 0, y: 14 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ type: "spring", stiffness: 320, damping: 28 }}
                            className={`cursor-pointer rounded-xl border bg-white p-4 shadow-sm ${selectedId === pid ? "border-teal-600 ring-1 ring-teal-600/30 shadow-sm" : "border-neutral-200"}`}
                            onClick={() => setSelectedId(pid)}
                          >
                            <p className="flex items-baseline justify-between">
                              <span className="font-display text-xl font-bold">{enc.queueNumber}</span>
                              <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{patient?.identifier?.[0]?.value}</span>
                            </p>
                            <p className="mt-1 font-semibold">{patientName(patient)}</p>
                            <p className="text-sm text-neutral-500">{enc.reasonCode?.[0]?.text}</p>
                            {stage.action ? (
                              <button
                                type="button"
                                onClick={(ev) => { ev.stopPropagation(); advance(enc); }}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-bold text-white hover:bg-teal-800"
                              >
                                {stage.action} <ArrowRight className="h-4 w-4" />
                              </button>
                            ) : (
                              <p className="mt-3 inline-block rotate-[-3deg] rounded-md border border-teal-700 px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-teal-700">Selesai</p>
                            )}
                          </motion.article>
                        );
                      })}
                  </AnimatePresence>
                  {encounters.every((e) => e.status !== stage.key) ? (
                    <p className="px-1 py-4 text-sm text-neutral-500">Tidak ada pasien di tahap ini.</p>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <p className="flex items-center gap-2 font-display text-xl font-bold">
              <Healthcare className="h-6 w-6 text-teal-700" /> Ruang periksa
            </p>
            <div className="mt-5 border-b border-dotted border-neutral-200/30 pb-4">
              <p className="font-display text-3xl font-bold">{patientName(selected)}</p>
              <p className="mt-1 text-sm text-neutral-500">
                {selected?.gender === "female" ? "Perempuan" : "Laki-laki"} · {age(selected?.birthDate)} · Kartu {selected?.identifier?.[0]?.value} · Antrean {selectedEncounter?.queueNumber}
              </p>
              <p className="mt-2 font-medium">{selectedEncounter?.reasonCode?.[0]?.text}</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={startScribe}
                disabled={phase === "listening" || phase === "drafting"}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-bold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {phase === "listening" ? <Pause className="h-5 w-5" /> : <Microphone className="h-5 w-5" />}
                {phase === "listening" ? "Mendengarkan…" : phase === "drafting" ? "Menyusun draf…" : "Mulai konsultasi"}
              </button>
              <div aria-hidden className="flex h-10 items-center gap-1">
                {Array.from({ length: 24 }).map((_, i) => (
                  <motion.span
                    key={i}
                    className="w-1 rounded bg-teal-600"
                    animate={
                      phase === "listening"
                        ? { height: [6, 10 + ((i * 7) % 26), 8, 14 + ((i * 11) % 22), 6] }
                        : { height: 6 }
                    }
                    transition={
                      phase === "listening"
                        ? { duration: 0.9, repeat: Infinity, delay: i * 0.045, ease: "easeInOut" }
                        : { duration: 0.3 }
                    }
                  />
                ))}
              </div>
            </div>
            <p className="mt-3 flex items-center gap-2 text-sm text-neutral-500">
              <Activity className="h-4 w-4" />
              AI mendengar dan menyusun draf. Audio tidak disimpan. Dokter yang menyetujui.
            </p>

            <div className="mt-6 grid gap-3" aria-live="polite">
              {TRANSCRIPT.slice(0, lines).map(([speaker, text], i) => (
                <motion.p
                  key={speaker + i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${speaker === "dr. Ayu" ? "justify-self-start bg-teal-50" : "justify-self-end bg-amber-50"}`}
                >
                  <span className="mb-0.5 block text-xs font-bold uppercase tracking-wider text-neutral-500">{speaker}</span>
                  {i === lines - 1 && phase === "listening" ? text.slice(0, typed) : text}
                  {i === lines - 1 && phase === "listening" ? <span className="animate-pulse">▍</span> : null}
                </motion.p>
              ))}
              {phase === "idle" ? (
                <p className="border border-dashed border-neutral-200/30 p-4 text-sm text-neutral-500">
                  Tekan "Mulai konsultasi" untuk melihat alurnya: suara menjadi transkrip, transkrip menjadi draf catatan, draf menunggu persetujuan dokter.
                </p>
              ) : null}
            </div>
          </div>

          <div className="relative rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <p className="flex items-center gap-2 font-display text-xl font-bold">
              <Notes className="h-6 w-6 text-teal-700" /> Catatan kunjungan
            </p>
            {phase === "idle" || phase === "listening" ? (
              <p className="mt-5 text-neutral-500">
                {phase === "listening" ? "Draf akan tersusun begitu konsultasi selesai…" : "Belum ada draf. Catatan lahir dari konsultasi, bukan dari formulir kosong."}
              </p>
            ) : (
              <>
                <div className="mt-5 grid gap-4">
                  {SOAP.slice(0, soapShown).map(([title, text]) => (
                    <motion.div
                      key={title}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ type: "spring", stiffness: 260, damping: 26 }}
                      className="rounded-xl border border-neutral-200 border-l-4 border-l-teal-600 bg-neutral-50 p-4"
                    >
                      <p className="text-xs font-bold uppercase tracking-widest text-teal-700">{title}</p>
                      <p className="mt-1 leading-relaxed">{text}</p>
                    </motion.div>
                  ))}
                </div>
                {phase === "review" ? (
                  <div className="mt-6">
                    <ApprovalCard
                      title="Simpan catatan ini ke riwayat pasien?"
                      description="Draf disusun AI dari konsultasi. Periksa dulu — yang tersimpan adalah yang dokter setujui."
                      details={[
                        { label: "Pasien", value: patientName(selected) },
                        { label: "Diagnosis", value: "Demam (R50.9)" },
                        { label: "Resep", value: "Parasetamol 500 mg, 3× sehari" },
                      ]}
                      approveLabel="Setujui & simpan"
                      denyLabel="Tolak draf"
                      onApprove={approve}
                      onDeny={() => { setPhase("idle"); setSoapShown(0); setLines(0); toast("Draf ditolak, tidak ada yang tersimpan", { type: "info" }); }}
                    />
                  </div>
                ) : null}
                {phase === "approved" ? (
                  <motion.p
                    initial={{ scale: 1.7, rotate: -16, opacity: 0 }}
                    animate={{ scale: 1, rotate: -6, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="mt-8 inline-block rounded-lg border-2 border-teal-700 px-4 py-2 font-display text-xl font-bold uppercase tracking-widest text-teal-700"
                  >
                    Disetujui dokter
                  </motion.p>
                ) : null}
              </>
            )}
          </div>
        </section>

        <footer className="mt-14 flex flex-wrap gap-x-6 gap-y-2 border-t border-neutral-200/15 py-6 text-sm font-semibold">
          <a href="/" className="underline underline-offset-4">Kembali ke beranda</a>
          <span className="text-neutral-500">Dibuat oleh Rizqi Noor Fauzan</span>
        </footer>
      </main>
      </div>
    </div>
  );
}
