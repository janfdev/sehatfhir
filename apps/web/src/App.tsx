import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "";

type ApiStatus = "checking" | "online" | "offline";

export function App() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>("checking");

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/health`)
      .then((res) => {
        if (!cancelled) setApiStatus(res.ok ? "online" : "offline");
      })
      .catch(() => {
        if (!cancelled) setApiStatus("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center bg-slate-50 px-6 py-16 text-slate-900">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
        SehatFHIR
      </p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight">
        Mini-EMR klinik berbasis HL7 FHIR R4
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-slate-600">
        Scaffold Milestone 1: registrasi pasien dan kunjungan sebagai resource
        FHIR R4 murni, tervalidasi sebelum disimpan, dengan audit log di setiap
        akses. Semua data demo bersifat fiktif.
      </p>
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 font-mono text-sm leading-7 shadow-sm">
        <p>POST /api/fhir/Patient</p>
        <p>GET&nbsp; /api/fhir/Patient?name=budi</p>
        <p>GET&nbsp; /api/fhir/Patient/:id</p>
        <p>POST /api/fhir/Encounter</p>
      </div>
      <p className="mt-6 flex items-center gap-2 text-sm text-slate-600">
        <span
          aria-hidden
          className={`inline-block h-2.5 w-2.5 rounded-full ${
            apiStatus === "online"
              ? "bg-emerald-500"
              : apiStatus === "offline"
                ? "bg-red-500"
                : "bg-amber-400"
          }`}
        />
        {apiStatus === "online"
          ? "API terhubung"
          : apiStatus === "offline"
            ? "API belum terhubung"
            : "Memeriksa API…"}
        {API_URL ? <span className="font-mono text-xs">{API_URL}</span> : null}
      </p>
      <p className="mt-4 text-sm text-slate-500">
        Stack: Bun + Hono (API) · React + Vite (web) · PostgreSQL/Drizzle ·
        arsitektur terverifikasi AEL. Dashboard klinik, RBAC, dan AI Scribe
        menyusul di milestone berikutnya.
      </p>
    </main>
  );
}
