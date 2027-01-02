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
  Trash,
  EditPencil,
  Plus,
  Download,
} from "iconoir-react";
import { ApprovalCard } from "./components/approval-card";
import { Toaster, toast } from "./components/toast-stack";
import { KanbanBoard } from "./components/kanban-board";
import { AppShell, AppShellPage } from "./components/app-shell";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./components/ui/table";
import { Calendar } from "./components/ui/calendar";
import { DataTable } from "./components/data-table";
import { QRCodeSVG } from "qrcode.react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "./components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Popover, PopoverContent, PopoverTrigger } from "./components/ui/popover";

const API = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
const authHeaders = () => ({ authorization: `Bearer ${localStorage.getItem("sehatfhir-token") ?? ""}` });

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

function VisitChart({ total, hours }: { total: number; hours: Array<{hour:string;visits:number}> }) {
  const max = Math.max(1, ...hours.map((h) => h.visits));
  return (
    <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold">Kunjungan per jam</h2>
        <p className="text-sm text-neutral-600">{total} kunjungan tercatat hari ini.</p>
      </div>
      <div className="mt-6 flex h-40 items-end gap-1.5 overflow-hidden sm:gap-3">
        {hours.map(({ hour, visits: value }, i) => (
          <div key={hour} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className="text-xs font-bold tabular-nums">{value}</span>
            <motion.div
              initial={{ height: 0 }}
              whileInView={{ height: `${(value / max) * 72}%` }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.6, delay: i * 0.06, ease: "easeOut" }}
              className={`w-full ${value === max ? "bg-teal-600" : "bg-teal-600"}`}
            />
            <span className={`text-[11px] font-medium text-neutral-500 sm:text-xs ${Number(hour)%2? "hidden sm:block":""}`}>{hour}.00</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const NAV = [
  { view: "hari-ini", label: "Dashboard", roles: ["admin", "owner", "it", "doctor", "nurse", "pharmacist"] },
  { view: "antrean", label: "Antrean", roles: ["admin", "doctor", "nurse"] },
  { view: "pasien", label: "Pasien", roles: ["admin", "doctor", "nurse"] },
  { view: "ruang-periksa", label: "Ruang periksa", roles: ["admin", "doctor"] },
  { view: "resep", label: "Resep & farmasi", roles: ["admin", "doctor", "pharmacist"] },
  { view: "jadwal", label: "Jadwal poli", roles: ["admin", "doctor", "nurse"] },
  { view: "stok", label: "Stok obat", roles: ["admin", "pharmacist"] },
  { view: "layar", label: "Layar panggilan", roles: ["admin", "doctor", "nurse", "pharmacist"] },
  { view: "kasir", label: "Kasir & QRIS", roles: ["admin", "pharmacist", "owner"] },
  { view: "laporan", label: "Laporan", roles: ["admin", "doctor", "owner"] },
  { view: "dokter", label: "Dokter & pengguna", roles: ["admin", "it"] },
  { view: "waiting-list", label: "Daftar tunggu demo", roles: ["admin"] },
  { view: "permission", label: "Permission role", roles: ["admin", "it"] },
  { view: "audit", label: "Audit log", roles: ["admin", "it", "owner"] },
  { view: "pengaturan", label: "Pengaturan", roles: ["admin", "owner", "it", "doctor", "nurse", "pharmacist"] },
] as const;
type View = (typeof NAV)[number]["view"];
const NAV_ICONS = [Activity, CalendarCheck, Community, Healthcare, Notes, CalendarCheck, Notes, Activity, BadgeCheck, BadgeCheck, Healthcare, Community, BadgeCheck, Notes, Pause];

export function Dashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [encounters, setEncounters] = useState<Encounter[]>([]);
  const [selectedId, setSelectedId] = useState<string>("budi");
  const [online, setOnline] = useState<boolean | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState<View>("hari-ini");
  const [poli, setPoli] = useState<Array<{id:string;name:string;doctor:string;hours:string;room:string}>>([]);
  const [stock, setStock] = useState<Array<{id:string;name:string;unit:string;stock:number;min:number}>>([]);
  const [report, setReport] = useState<{totalVisits:number;byStatus:Record<string,number>;topDiagnoses:Array<{name:string;count:number}>}|null>(null);
  useEffect(() => {
    if (view === "dokter") loadStaff();
    if (view === "kasir" || view === "laporan") loadBilling();
    if (view === "permission") loadPermissions();
    if (view === "audit") { setLoadingList(true); fetch(`${API}/api/audit`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setAuditRows(d.entries ?? [])).catch(() => {}).finally(() => setLoadingList(false)); }
    if (view === "waiting-list") { setLoadingList(true); fetch(`${API}/api/waitlist`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setWaitlistRows(d.entries ?? [])).catch(() => {}).finally(() => setLoadingList(false)); }
  }, [view]);
  useEffect(() => {
    fetch(`${API}/api/reports/hourly`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setHourly(d.hours ?? [])).catch(() => {});
    fetch(`${API}/api/poli`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setPoli(d.poli ?? [])).catch(() => {});
    fetch(`${API}/api/stock`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setStock(d.stock ?? [])).catch(() => {});
    fetch(`${API}/api/reports/summary`, { headers: authHeaders() }).then((r) => r.json()).then(setReport).catch(() => {});
  }, []);
  const [activityDays, setActivityDays] = useState<7 | 30>(7);
  const [activity, setActivity] = useState<Array<{date:string;visits:number}>>([]);
  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
  const [staff, setStaff] = useState<Array<{id:string;name:string;email:string;role:string}>>([]);
  const [staffForm, setStaffForm] = useState({ name: "", email: "", role: "doctor", password: "" });
  const loadStaff = () => { setLoadingList(true); return fetch(`${API}/api/users`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setStaff(d.users ?? [])).catch(() => {}).finally(() => setLoadingList(false)); };
  const [loadingList, setLoadingList] = useState(false);
  const [auditRows, setAuditRows] = useState<Array<{actor:string;role:string;action:string;resourceType:string;createdAt:string}>>([]);
  const [hourly, setHourly] = useState<Array<{hour:string;visits:number}>>([]);
  const [patientQuery, setPatientQuery] = useState("");
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});
  const loadPermissions = () => { setLoadingList(true); fetch(`${API}/api/permissions`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setPermissions(d.permissions ?? {})).catch(() => {}).finally(() => setLoadingList(false)); };
  const [invoices, setInvoices] = useState<Array<{id:string;patient:string;queue:string;doctorFee:number;medicineFee:number;total:number;status:string;qris?:string}>>([]);
  const [revenue, setRevenue] = useState<{totalRevenue:number;paidCount:number;unpaidCount:number}|null>(null);
  const loadBilling = () => { setLoadingList(true); fetch(`${API}/api/billing`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setInvoices(d.invoices ?? [])).catch(() => {}).finally(() => setLoadingList(false)); fetch(`${API}/api/reports/revenue`, { headers: authHeaders() }).then((r) => r.json()).then(setRevenue).catch(() => {}); };
  const [waitlistRows, setWaitlistRows] = useState<Array<{name:string;clinic:string;email:string}>>([]);
  const [user, setUser] = useState<{ name: string; role: string } | null>(() => {
    try { return JSON.parse(localStorage.getItem("sehatfhir-user") ?? "null"); } catch { return null; }
  });
  const [loginForm, setLoginForm] = useState({ email: "ayu@sehatfhir.id", password: "" });
  const [regOpen, setRegOpen] = useState(false);
  const [reg, setReg] = useState({ name: "", gender: "female", birthDate: "", complaint: "" });
  const [meds, setMeds] = useState<Array<Record<string, any>>>([]);
  const [history, setHistory] = useState<Record<string, unknown[]> | null>(null);

  const loadMeds = async () => {
    try { const r = await fetch(`${API}/api/pharmacy`, { headers: authHeaders() }); const d = await r.json(); setMeds(d.entries ?? []); } catch {}
  };
  useEffect(() => { void loadMeds(); }, []);
  useEffect(() => {
    if (!selectedId) return;
    fetch(`${API}/api/patients/${selectedId}/history`, { headers: authHeaders() }).then((r) => r.json()).then((d) => setHistory(d.history)).catch(() => {});
  }, [selectedId, meds.length]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch(`${API}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify(loginForm) });
    const d = await r.json();
    if (!r.ok) { toast(d.error ?? "Gagal masuk", { type: "error" }); return; }
    localStorage.setItem("sehatfhir-token", d.token);
    localStorage.setItem("sehatfhir-user", JSON.stringify(d.user));
    setUser(d.user);
    toast(`Selamat datang, ${d.user.name}`, { type: "success" });
  };
  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch(`${API}/api/register`, { method: "POST", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify(reg) });
    const d = await r.json();
    if (!r.ok) { toast(d.error ?? "Pendaftaran gagal", { type: "error" }); return; }
    setPatients((prev) => [...prev, d.patient]);
    setEncounters((prev) => [...prev, d.encounter]);
    setSelectedId(d.patient.id);
    setRegOpen(false);
    toast(`Terdaftar — antrean ${d.queueNumber}`, { type: "success" });
  };
  const [phase, setPhase] = useState<ScribePhase>("idle");
  const [lines, setLines] = useState(0);
  const [typed, setTyped] = useState(0);
  const [soapShown, setSoapShown] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [pRes, eRes] = await Promise.all([
          fetch(`${API}/api/fhir/Patient`, { headers: authHeaders() }),
          fetch(`${API}/api/fhir/Encounter`, { headers: authHeaders() }),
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
    void fetch(`${API}/api/queue/${enc.id}`, { method: "PATCH", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify({ status: next }) });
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

  if (!user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-neutral-50 px-4 text-neutral-900">
        <Toaster position="bottom-right" />
        <form onSubmit={login} className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-7 shadow-sm">
          <img src="/logo-mark.svg" alt="" aria-hidden className="h-12 w-12" />
          <h1 className="mt-4 font-display text-3xl font-bold">Masuk dashboard</h1>
          <p className="mt-1 text-sm text-neutral-500">Dashboard privat untuk tim klinik dan rumah sakit.</p>
          <Label className="mt-6 block text-sm font-semibold">Email
            <Input required type="email" value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-neutral-300 px-4 py-3 font-normal outline-none focus:border-teal-700" />
          </Label>
          <Label className="mt-4 block text-sm font-semibold">Kata sandi
            <Input required type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-neutral-300 px-4 py-3 font-normal outline-none focus:border-teal-700" />
          </Label>
          <Button className="mt-6 min-h-11 w-full rounded-full bg-teal-700 px-6 py-3 font-bold text-white hover:bg-teal-800">Masuk</Button>
          <p className="mt-4 text-xs leading-relaxed text-neutral-500">Akun contoh: ayu@sehatfhir.id / dokter123 · sari@sehatfhir.id / perawat123 · bimo@sehatfhir.id / apotek123 · admin@sehatfhir.id / admin123</p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-neutral-50 text-neutral-900">
      <Toaster position="bottom-right" />
      <AppShell
        nav={NAV.filter((n) => user?.role === "admin" || (n.roles as readonly string[]).includes(user?.role ?? "")).map((n) => ({
          id: n.view, label: n.label,
          icon: (() => { const Icon = NAV_ICONS[NAV.indexOf(n)]; return <Icon className="h-5 w-5" />; })(),
          meta: n.view === "antrean" ? waiting : undefined,
        }))}
        current={view}
        onNavigate={(id) => setView(id as View)}
        look={{ sidebar: "full", accent: "#0f766e", onAccent: "#ffffff", corners: "soft", density: "comfortable" }}
        workspaces={[{ id: "klinik", name: "SehatFHIR", detail: "Klinik dr. Ayu", logo: <img src="/logo-mark.svg" alt="SehatFHIR" className="mx-auto h-8 w-8 object-contain" /> }]}
        workspace="klinik"
        user={{ name: user.name, detail: user.role }}
        userMenu={[{ id: "keluar", label: "Keluar", onSelect: () => { localStorage.removeItem("sehatfhir-token"); localStorage.removeItem("sehatfhir-user"); setUser(null); } }]}
        primary={["admin","doctor","nurse"].includes(user?.role ?? "") ? { label: "Pasien baru", onSelect: () => setRegOpen(true) } : undefined}
      >
      <AppShellPage title={NAV.find((n) => n.view === view)?.label ?? "Dashboard"}>
      <main className="w-full min-w-0 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div>
          <h1 className="font-display text-3xl font-bold">{NAV.find((n) => n.view === view)?.label}</h1>
          <p className="mt-1 text-sm text-neutral-500">Masuk sebagai {user.name} · peran {user.role}</p>
        </div>
        {(view === "hari-ini" || view === "laporan") ? (<>
        <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
          {[
            [<Community key="i" className="h-6 w-6" />, encounters.length, "Pasien hari ini"],
            [<CalendarCheck key="i" className="h-6 w-6" />, waiting, "Menunggu giliran"],
            [<BadgeCheck key="i" className="h-6 w-6" />, done, "Selesai diperiksa"],
          ].map(([icon, value, label]) => (
            <div key={String(label)} className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-sm sm:flex sm:items-center sm:gap-4 sm:p-5">
              <span className="block shrink-0 text-teal-700">{icon}</span>
              <p className="mt-2 min-w-0 sm:mt-0">
                <span className="font-display text-2xl font-bold sm:text-4xl"><CountUp value={Number(value)} /></span>
                <span className="block break-words text-xs font-medium leading-snug text-neutral-500 sm:text-sm">{label}</span>
              </p>
            </div>
          ))}
        </section>

        <VisitChart total={encounters.length} hours={hourly} />
        </>) : null}

        
        {(view === "hari-ini" || view === "laporan") ? (
          <section className="mt-6 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold">Aktivitas kunjungan</h2>
              <div className="flex gap-2">
                {([7, 30] as const).map((d) => (
                  <Button variant="outline" key={d} type="button" onClick={() => setActivityDays(d)} className={`rounded-full px-3 py-1.5 text-sm font-bold ${activityDays === d ? "bg-teal-700 text-white" : "bg-neutral-100 text-neutral-600"}`}>{d} hari</Button>
                ))}
              </div>
            </div>
            {activity.every((a) => a.visits === 0) ? <p className="mt-5 rounded-xl bg-neutral-50 p-6 text-neutral-600">Belum ada kunjungan pada periode ini.</p> : <ChartContainer config={{ visits: { label: "Kunjungan", color: "#0f766e" } }} className="mt-5 h-56 w-full">
              <BarChart data={activity.map((a) => ({ tanggal: a.date.slice(5), visits: a.visits }))}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="tanggal" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="visits" fill="#0f766e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>}
          </section>
        ) : null}
        {view === "antrean" ? (
        <section aria-label="Papan antrean" className="mt-10">
          <h2 className="font-display text-2xl font-bold">Papan antrean</h2>
          <p className="mt-1 text-sm text-neutral-500">Seret kartu pasien ke tahap berikutnya — perubahan langsung tersimpan. Klik kartu untuk memilih pasien.</p>
          <div className="mt-5 overflow-x-auto pb-2">
            <KanbanBoard
              label="Papan antrean pasien"
              columns={STAGES.map((stage, i) => ({ id: stage.key, title: stage.label, tone: ((i % 5) + 1) as 1|2|3|4|5, done: stage.key === "finished" }))}
              cards={encounters.filter((e) => STAGES.some((st) => st.key === e.status)).map((e) => ({ id: e.id, column: e.status, enc: e }))}
              cardLabel={(card) => `${card.enc.queueNumber ?? ""} ${card.enc.subject?.display ?? "Pasien"}`}
              onMove={async (card, to) => {
                const r = await fetch(`${API}/api/queue/${card.id}`, { method: "PATCH", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify({ status: to.id }) });
                if (!r.ok) throw new Error("gagal menyimpan");
                setEncounters((prev) => prev.map((e) => (e.id === card.id ? { ...e, status: to.id } : e)));
                toast(`${card.enc.queueNumber} → ${to.title}`, { type: "success" });
              }}
              renderCard={(card) => {
                const enc = card.enc;
                const pid = enc.subject?.reference?.replace("Patient/", "") ?? "";
                const patient = patientById.get(pid);
                return (
                  <div onClick={() => setSelectedId(pid)} className="cursor-pointer">
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl font-bold">{enc.queueNumber}</span>
                      <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{patient?.identifier?.[0]?.value}</span>
                    </p>
                    <p className="mt-1 font-semibold">{patientName(patient)}</p>
                    <p className="text-sm text-neutral-500">{enc.reasonCode?.[0]?.text}</p>
                    {enc.status !== "finished" ? (
                      <Button variant="outline" type="button" onClick={async (ev) => { ev.stopPropagation(); const next = NEXT[enc.status as Stage]; if (!next) return; const r = await fetch(`${API}/api/queue/${enc.id}`, { method: "PATCH", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify({ status: next }) }); if (r.ok) { setEncounters((prev) => prev.map((e) => (e.id === enc.id ? { ...e, status: next } : e))); toast(`${enc.queueNumber} → ${STAGES.find((st) => st.key === next)?.label}`, { type: "success" }); } }} className="mt-3 rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-bold text-white hover:bg-teal-800">
                        {STAGES.find((st) => st.key === enc.status)?.action}
                      </Button>
                    ) : null}
                  </div>
                );
              }}
            />
          </div>
        </section>

        ) : null}
        {view === "ruang-periksa" ? (
        <section className="mt-12 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <p className="flex items-center gap-2 font-display text-xl font-bold">
              <Healthcare className="h-6 w-6 text-teal-700" /> Ruang periksa
            </p>
            <div className="mt-5 border-b border-dotted border-neutral-200/30 pb-4">
              <p className="font-display text-3xl font-bold">{patientName(selected)}</p>
              <p className="mt-1 text-sm text-neutral-500">
                <span className="whitespace-nowrap">{selected?.gender === "female" ? "Perempuan" : "Laki-laki"}</span> · <span className="whitespace-nowrap">{age(selected?.birthDate)}</span> · <span className="whitespace-nowrap">Kartu {selected?.identifier?.[0]?.value}</span> · <span className="whitespace-nowrap">Antrean {selectedEncounter?.queueNumber}</span>
              </p>
              <p className="mt-2 font-medium">{selectedEncounter?.reasonCode?.[0]?.text}</p>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button
                type="button"
                onClick={startScribe}
                disabled={phase === "listening" || phase === "drafting"}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-bold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {phase === "listening" ? <Pause className="h-5 w-5" /> : <Microphone className="h-5 w-5" />}
                {phase === "listening" ? "Mendengarkan…" : phase === "drafting" ? "Menyusun draf…" : "Mulai konsultasi"}
              </Button>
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

          <div className="relative rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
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

        ) : null}

        {view === "resep" ? (
        <section aria-label="Antrean pengambilan obat" className="mt-10 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-display text-2xl font-bold">Antrean pengambilan obat</h2>
          <p className="mt-1 text-sm text-neutral-500">Resep dari ruang periksa masuk ke farmasi. Tandai siap, lalu selesai diambil.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {meds.length === 0 ? <p className="text-neutral-500">Belum ada resep. Setujui catatan dokter untuk membuat resep.</p> : meds.map((m) => (
              <article key={m.id} className="rounded-2xl border border-neutral-200 p-4">
                <p className="font-bold">{m.medicationCodeableConcept?.text ?? "Obat"}</p>
                <p className="text-sm text-neutral-500">{m.subject?.display ?? m.subject?.reference} · {m.dosageInstruction?.[0]?.text ?? ""}</p>
                <p className="mt-2 inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                  {m.status === "completed" ? "Sudah diambil" : m.status === "on-hold" ? "Siap diambil" : "Sedang disiapkan"}
                </p>
                {m.status !== "completed" ? (
                  <Button type="button" className="ml-2 min-h-11 rounded-full bg-neutral-900 px-4 py-2 text-sm font-bold text-white"
                    onClick={async () => {
                      const next = m.status === "active" ? "on-hold" : "completed";
                      await fetch(`${API}/api/pharmacy/${m.id}`, { method: "PATCH", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify({ status: next }) });
                      void loadMeds();
                    }}>
                    {m.status === "active" ? "Obat siap" : "Sudah diambil"}
                  </Button>
                ) : null}
              </article>
            ))}
          </div>
        </section>

        ) : null}
        {view === "pasien" ? (<>
        <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-2xl font-bold">Daftar pasien</h2><Button variant="outline" type="button" onClick={() => setRegOpen(true)} className="min-h-11 rounded-full bg-teal-700 px-5 py-2.5 font-bold text-white">+ Registrasi pasien</Button></div>
          <Input value={patientQuery} onChange={(e) => setPatientQuery(e.target.value)} placeholder="Cari nama atau nomor kartu pasien" className="mt-4 max-w-md rounded-xl border border-neutral-300 px-4 py-3" />
          {patients.filter((pt) => patientName(pt).toLowerCase().includes(patientQuery.toLowerCase()) || (pt.identifier?.[0]?.value ?? "").toLowerCase().includes(patientQuery.toLowerCase())).length === 0 ? <p className="mt-4 rounded-xl bg-neutral-50 p-5 text-neutral-600">Tidak ada pasien yang cocok. Coba kata kunci lain atau daftarkan pasien baru.</p> : null}
          <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{patients.filter((pt) => patientName(pt).toLowerCase().includes(patientQuery.toLowerCase()) || (pt.identifier?.[0]?.value ?? "").toLowerCase().includes(patientQuery.toLowerCase())).map((pt) => (<Button key={pt.id} type="button" variant="ghost" onClick={() => setSelectedId(pt.id ?? "")} className={`h-auto justify-start rounded-2xl border p-4 text-left text-neutral-900 hover:bg-teal-50 ${selectedId === pt.id ? "border-teal-700 bg-teal-50" : "border-neutral-200 bg-white"}`}><span className="font-bold">{patientName(pt)}</span><span className="block text-sm text-neutral-500">{pt.identifier?.[0]?.value} · {pt.gender === "female" ? "Perempuan" : "Laki-laki"} · {age(pt.birthDate)}</span></Button>))}</div>
        </section>
        <section aria-label="Riwayat pasien" className="mt-10 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="font-display text-2xl font-bold">Riwayat {selected ? patientName(selected) : "pasien"}</h2>
          <div className="mt-4 grid gap-2 text-sm sm:grid-cols-5">
            {history ? Object.entries(history).map(([type, rows]) => (
              <p key={type} className="rounded-xl bg-neutral-50 px-3 py-2.5"><span className="font-display text-xl font-bold">{rows.length}</span><span className="block text-neutral-500">{type}</span></p>
            )) : <div className="grid gap-2" aria-label="Memuat riwayat"><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /></div>}
          </div>
        </section>

        </>) : null}
        
        {view === "kasir" ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-display text-2xl font-bold">Kasir & QRIS</h2>
            <p className="mt-1 text-sm text-neutral-600">Tagihan dari kunjungan selesai: jasa dokter + obat. Buat QRIS, lalu simulasi bayar.</p>
            {revenue ? <p className="mt-3 font-bold text-teal-700">Pendapatan terbayar: Rp{revenue.totalRevenue.toLocaleString("id-ID")} · {revenue.paidCount} lunas · {revenue.unpaidCount} belum</p> : null}
            {loadingList ? <div className="mt-4 grid gap-2"><div className="h-16 animate-pulse rounded-xl bg-neutral-200" /><div className="h-16 animate-pulse rounded-xl bg-neutral-200" /></div> : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {invoices.map((inv) => (
                <div key={inv.id} className="rounded-2xl border border-neutral-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><p className="font-bold">{inv.patient}</p><p className="text-sm text-neutral-600">{inv.queue} · Jasa dokter Rp{inv.doctorFee.toLocaleString("id-ID")} · Obat Rp{inv.medicineFee.toLocaleString("id-ID")}</p></div>
                    <span className={inv.status === "paid" ? "rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"}>{inv.status === "paid" ? "Lunas" : "Belum bayar"}</span>
                  </div>
                  <p className="mt-2 text-xl font-bold">Rp{inv.total.toLocaleString("id-ID")}</p>
                  {inv.qris && inv.status !== "paid" ? <div className="mt-3 flex justify-center rounded-xl bg-white p-3"><QRCodeSVG value={inv.qris} size={180} /></div> : null}
                  {inv.status !== "paid" ? (
                    <div className="mt-3 flex gap-2">
                      <Button type="button" variant="outline" onClick={async () => { await fetch(`${API}/api/billing/${inv.id}/qris`, { method: "POST", headers: authHeaders() }); loadBilling(); }}>Buat QRIS</Button>
                      <Button type="button" className="bg-teal-700 font-bold text-white hover:bg-teal-800" onClick={async () => { await fetch(`${API}/api/billing/${inv.id}/pay`, { method: "POST", headers: authHeaders() }); loadBilling(); toast("Pembayaran diterima", { type: "success" }); }}>Simulasi bayar</Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>)}
          </section>
        ) : null}

        {view === "laporan" ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-display text-2xl font-bold">Ringkasan operasional</h2>
            
            <div className="mt-5 flex flex-wrap items-end gap-3">
              <div><Label>Dari tanggal</Label><Popover><PopoverTrigger asChild><Button type="button" variant="outline" className="mt-1 block w-full justify-start font-normal">{reportFrom || "Pilih tanggal"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={reportFrom ? new Date(reportFrom) : undefined} onSelect={(d) => setReportFrom(d ? d.toISOString().slice(0, 10) : "")} /></PopoverContent></Popover></div>
              <div><Label>Sampai tanggal</Label><Popover><PopoverTrigger asChild><Button type="button" variant="outline" className="mt-1 block w-full justify-start font-normal">{reportTo || "Pilih tanggal"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" selected={reportTo ? new Date(reportTo) : undefined} onSelect={(d) => setReportTo(d ? d.toISOString().slice(0, 10) : "")} /></PopoverContent></Popover></div>
              <Button variant="outline" type="button" onClick={async () => { const r = await fetch(`${API}/api/reports/export?from=${reportFrom}&to=${reportTo}`, { headers: authHeaders() }); const blob = await r.blob(); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `laporan-sehatfhir-${reportFrom || "semua"}-${reportTo || "semua"}.csv`; a.click(); URL.revokeObjectURL(a.href); }} className="rounded-lg bg-teal-700 px-4 py-2.5 font-bold text-white hover:bg-teal-800"><Download className="h-4 w-4" /> Export CSV</Button>
              <Button variant="outline" type="button" onClick={() => { const now = new Date(); setReportFrom(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`); setReportTo(now.toISOString().slice(0, 10)); }} className="rounded-lg bg-neutral-100 px-4 py-2.5 font-bold text-neutral-700">Bulan ini</Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <p className="rounded-xl bg-neutral-50 p-4"><span className="font-display text-3xl font-bold">{patients.length}</span><span className="block text-sm text-neutral-500">Pasien terdaftar</span></p>
              <p className="rounded-xl bg-neutral-50 p-4"><span className="font-display text-3xl font-bold">{meds.length}</span><span className="block text-sm text-neutral-500">Resep farmasi</span></p>
              <p className="rounded-xl bg-neutral-50 p-4"><span className="font-display text-3xl font-bold">{done}</span><span className="block text-sm text-neutral-500">Selesai diperiksa</span></p>
            </div>
          </section>
        ) : null}
        
        
        {view === "hari-ini" ? (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-neutral-500">Antrean menunggu</p>
              <p className="mt-2 font-display text-4xl font-bold">{waiting}</p>
              <Button variant="outline" type="button" onClick={() => setView("antrean")} className="mt-3 text-sm font-bold text-teal-700">Buka papan antrean →</Button>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-neutral-500">Pasien terdaftar</p>
              <p className="mt-2 font-display text-4xl font-bold">{patients.length}</p>
              <Button variant="outline" type="button" onClick={() => setView("pasien")} className="mt-3 text-sm font-bold text-teal-700">Lihat pasien →</Button>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-neutral-500">Poli buka hari ini</p>
              <p className="mt-2 font-display text-4xl font-bold">{poli.length}</p>
              <p className="mt-1 text-sm text-neutral-500">{poli.map((x) => x.name).join(" · ")}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-semibold text-neutral-500">Stok hampir habis</p>
              <p className="mt-2 font-display text-4xl font-bold">{stock.filter((m) => m.stock < m.min).length}</p>
              <p className="mt-1 text-sm text-neutral-500">{stock.filter((m) => m.stock < m.min).map((m) => m.name).join(", ") || "Semua stok aman"}</p>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:col-span-2">
              <p className="text-sm font-semibold text-neutral-500">Diagnosis terbanyak</p>
              {report?.topDiagnoses?.length ? report.topDiagnoses.map((d) => (
                <p key={d.name} className="mt-2 flex justify-between text-sm"><span>{d.name}</span><strong>{d.count}</strong></p>
              )) : <p className="mt-2 text-sm text-neutral-500">Belum ada diagnosis tercatat.</p>}
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:col-span-2">
              <p className="text-sm font-semibold text-neutral-500">Sedang dipanggil</p>
              {encounters.filter((e) => e.status === "arrived" || e.status === "in-progress").slice(0, 3).map((e) => (
                <p key={e.id} className="mt-2 flex justify-between text-sm"><span className="font-display text-lg font-bold">{e.queueNumber}</span><span>{e.subject?.display}</span></p>
              ))}
              {encounters.every((e) => e.status !== "arrived" && e.status !== "in-progress") ? <p className="mt-2 text-sm text-neutral-500">Belum ada panggilan.</p> : null}
            </div>
          </section>
        ) : null}
        {view === "jadwal" ? (
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {poli.length === 0 ? <p className="rounded-2xl border border-neutral-200 bg-white p-6 text-neutral-600">Jadwal poli belum tersedia. Admin dapat menambahkannya.</p> : poli.map((p) => (
              <div key={p.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
                <p className="font-display text-xl font-bold">{p.name}</p>
                <p className="mt-1 text-sm text-neutral-500">{p.doctor}</p>
                <p className="mt-3 text-sm font-semibold">{p.hours} · {p.room}</p>
              </div>
            ))}
          </section>
        ) : null}
        {view === "stok" ? (
          <section className="mt-8 overflow-x-auto rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <Table className="w-full text-left text-sm">
              <TableHeader><TableRow><TableHead>Obat</TableHead><TableHead>Stok</TableHead><TableHead>Minimum</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{stock.length === 0 ? <TableRow><TableCell>Stok obat belum tersedia.</TableCell></TableRow> : stock.map((m) => (
                <TableRow>
                  <TableCell>{m.name}</TableCell>
                  <TableCell>{m.stock} {m.unit}</TableCell>
                  <TableCell>{m.min}</TableCell>
                  <TableCell>{m.stock < m.min ? <span className="font-bold text-red-600">Hampir habis</span> : <span className="font-semibold text-teal-700">Aman</span>}</TableCell>
                </TableRow>))}</TableBody>
            </Table>
          </section>
        ) : null}
        {view === "layar" ? (
          <section className="mt-8 rounded-3xl bg-neutral-900 p-8 text-center text-white">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-teal-300">Sedang dipanggil</p>
            {encounters.filter((e) => e.status === "arrived" || e.status === "in-progress").slice(0, 3).map((e) => (
              <div key={e.id} className="mt-6">
                <p className="font-display text-7xl font-bold">{e.queueNumber}</p>
                <p className="mt-1 text-xl">{e.subject?.display}</p>
              </div>
            ))}
            {encounters.every((e) => e.status !== "arrived" && e.status !== "in-progress") ? <p className="mt-6 text-lg">Belum ada panggilan.</p> : null}
          </section>
        ) : null}
        
        {view === "dokter" ? (
          <section className="mt-8">
            {loadingList ? <div className="grid gap-2" aria-label="Memuat data"><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /></div> : null}
            <div className="mt-4 rounded-2xl border border-neutral-200 bg-white p-2 shadow-sm">
              <DataTable rows={staff} noun={["pengguna", "pengguna"]} searchPlaceholder="Cari nama atau email" columns={[
                { key: "name", header: "Nama", searchable: true, editable: true, card: "title" },
                { key: "email", header: "Email", searchable: true, editable: true, card: "subtitle" },
                { key: "role", header: "Peran", searchable: true },
                { key: "aksi", header: "Aksi", cell: (u) => (<span><Button type="button" variant="ghost" className="font-bold text-red-600" onClick={async () => { if (!confirm(`Hapus ${u.name}?`)) return; await fetch(`${API}/api/users/${u.id}`, { method: "DELETE", headers: authHeaders() }); loadStaff(); }}><Trash className="h-4 w-4" /> Hapus</Button></span>) },
              ]} onEdit={async (u, key, value) => { const r = await fetch(`${API}/api/users/${u.id}`, { method: "PATCH", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify({ [key]: value }) }); if (!r.ok) throw new Error("gagal"); loadStaff(); }} />
            </div>
            <form className="mt-6 grid gap-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const r = await fetch(`${API}/api/users`, { method: "POST", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify(staffForm) }); if (r.ok) { setStaffForm({ name: "", email: "", role: "doctor", password: "" }); loadStaff(); toast("Pengguna ditambahkan", { type: "success" }); } else toast("Gagal menambahkan pengguna", { type: "error" }); }}>
              <h3 className="font-display text-lg font-bold sm:col-span-2">Tambah dokter / pengguna</h3>
              <Input required placeholder="Nama, mis. dr. Fauzan" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-2" />
              <Input required type="email" placeholder="Email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-2" />
              <Select value={staffForm.role} onValueChange={(v) => setStaffForm({ ...staffForm, role: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="doctor">Dokter</SelectItem><SelectItem value="nurse">Perawat</SelectItem><SelectItem value="pharmacist">Apoteker</SelectItem><SelectItem value="admin">Admin</SelectItem><SelectItem value="owner">Owner</SelectItem><SelectItem value="it">Tim IT</SelectItem></SelectContent></Select>
              <Input required type="password" placeholder="Kata sandi" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="rounded-lg border border-neutral-300 px-3 py-2" />
              <Button type="submit" className="rounded-lg bg-teal-700 px-4 py-2.5 font-bold text-white hover:bg-teal-800 sm:col-span-2"><Plus className="h-4 w-4" /> Tambah</Button>
            </form>
          </section>
        ) : null}
        {view === "waiting-list" ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-display text-2xl font-bold">Daftar tunggu demo</h2>
            {loadingList ? <div className="mt-4 grid gap-2" aria-label="Memuat data"><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /></div> : null}
            <div className="mt-4 grid gap-2">{waitlistRows.map((w) => <p key={w.email} className="rounded-xl bg-neutral-50 px-4 py-3"><b>{w.name}</b> · {w.clinic} · {w.email}</p>)}</div>
          </section>
        ) : null}
        
        {view === "permission" ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-display text-2xl font-bold">Permission role</h2>
            <p className="mt-1 text-sm text-neutral-600">Admin mengatur menu apa saja yang boleh diakses tiap role. Perubahan tersimpan di database.</p>
            {loadingList ? <div className="mt-4 grid gap-2"><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /></div> : (
            <div className="mt-5 overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Role</TableHead>{NAV.map((n) => <TableHead key={n.view}>{n.label}</TableHead>)}</TableRow></TableHeader>
                <TableBody>
                  {Object.entries(permissions).map(([role, features]) => (
                    <TableRow key={role}>
                      <TableCell className="font-bold capitalize">{role}</TableCell>
                      {NAV.map((n) => (
                        <TableCell key={n.view}>
                          <Button type="button" variant={features.includes(n.view) ? "default" : "outline"} disabled={role === "admin"} className="min-h-9 px-2 text-xs"
                            onClick={async () => {
                              const next = { ...permissions, [role]: features.includes(n.view) ? features.filter((f) => f !== n.view) : [...features, n.view] };
                              setPermissions(next);
                              await fetch(`${API}/api/permissions`, { method: "PUT", headers: { "content-type": "application/json", ...authHeaders() }, body: JSON.stringify({ permissions: next }) });
                              toast("Permission tersimpan", { type: "success" });
                            }}>{features.includes(n.view) ? "Boleh" : "Tidak"}</Button>
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>)}
          </section>
        ) : null}

        
        {view === "audit" ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-display text-2xl font-bold">Audit log</h2>
            <p className="mt-1 text-sm text-neutral-600">Siapa melakukan apa, untuk tim IT dan owner.</p>
            {loadingList ? <div className="mt-4 grid gap-2"><div className="h-10 animate-pulse rounded-lg bg-neutral-200" /></div> : auditRows.length === 0 ? <p className="mt-4 rounded-xl bg-neutral-50 p-5 text-neutral-600">Belum ada aktivitas tercatat pada sesi ini.</p> : (
            <div className="mt-5 grid gap-2">{auditRows.map((a, i) => <p key={i} className="rounded-xl bg-neutral-50 px-4 py-3 text-sm"><b>{a.actor}</b> ({a.role}) · {a.action} · {a.resourceType} · {new Date(a.createdAt).toLocaleString("id-ID")}</p>)}</div>)}
          </section>
        ) : null}

        {view === "pengaturan" ? (
          <section className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <h2 className="font-display text-2xl font-bold">Akun dan permission</h2>
            <p className="mt-3">{user.name} — peran <b>{user.role}</b></p>
            <p className="mt-2 text-sm leading-relaxed text-neutral-500">Menu yang tampil mengikuti peranmu. Dokter: ruang periksa dan laporan. Perawat: antrean dan pasien. Apoteker: resep dan farmasi. Admin: semua menu termasuk daftar tunggu demo.</p>
          </section>
        ) : null}
      </main>
      </AppShellPage>
      </AppShell>

      <AnimatePresence>
        {regOpen ? (
          <>
            <motion.button type="button" aria-label="Tutup pendaftaran" onClick={() => setRegOpen(false)}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-40 bg-neutral-900/50" />
            <motion.form onSubmit={register} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
              className="fixed inset-0 z-50 overflow-y-auto bg-neutral-50 p-4 sm:p-8">
              <div className="mx-auto max-w-2xl rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
              <Button type="button" variant="ghost" onClick={() => setRegOpen(false)} className="mb-3 font-bold text-teal-700">← Kembali</Button>
              <h2 className="font-display text-2xl font-bold">Registrasi pasien baru</h2>
              <p className="mt-1 text-sm text-neutral-600">Halaman pendaftaran tersendiri. Setelah disimpan pasien langsung masuk antrean.</p>
              <Label className="mt-4 block text-sm font-semibold">Nama lengkap
                <Input required value={reg.name} onChange={(e) => setReg({ ...reg, name: e.target.value })} className="mt-1.5 w-full rounded-xl border border-neutral-300 px-4 py-3 font-normal" /></Label>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Label className="block text-sm font-semibold">Jenis kelamin
                  <Select value={reg.gender} onValueChange={(v) => setReg({ ...reg, gender: v })}><SelectTrigger className="mt-1.5 w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="male">Laki-laki</SelectItem><SelectItem value="female">Perempuan</SelectItem></SelectContent></Select></Label>
                <Label className="block text-sm font-semibold">Tanggal lahir
                  <Popover><PopoverTrigger asChild><Button type="button" variant="outline" className="mt-1.5 w-full justify-start font-normal">{reg.birthDate || "Pilih tanggal lahir"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0"><Calendar mode="single" captionLayout="dropdown" selected={reg.birthDate ? new Date(reg.birthDate) : undefined} onSelect={(d) => setReg({ ...reg, birthDate: d ? d.toISOString().slice(0, 10) : "" })} /></PopoverContent></Popover></Label>
              </div>
              <Label className="mt-3 block text-sm font-semibold">Keluhan
                <Input required value={reg.complaint} onChange={(e) => setReg({ ...reg, complaint: e.target.value })} className="mt-1.5 w-full rounded-xl border border-neutral-300 px-4 py-3 font-normal" /></Label>
              <Button className="mt-5 min-h-11 w-full rounded-full bg-teal-700 px-6 py-3 font-bold text-white">Daftarkan & ambil antrean</Button></div>
            </motion.form>
          </>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
