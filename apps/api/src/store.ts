import { InMemoryFhirRepository, type FhirRepository } from "@sehatfhir/db";

/**
 * Process-wide repository for the local scaffold. Swapping in the
 * Postgres/Drizzle adapter later only changes this file.
 */
const globalStore = globalThis as typeof globalThis & {
  sehatfhirRepo?: FhirRepository;
};

export const repo: FhirRepository =
  globalStore.sehatfhirRepo ?? new InMemoryFhirRepository();

globalStore.sehatfhirRepo = repo;

/**
 * Fictional demo clinic day, seeded once per process so the dashboard
 * opens on a living queue. All names are invented; the in-memory
 * repository resets on restart.
 */
const seedFlag = globalThis as typeof globalThis & { sehatfhirSeeded?: boolean };
if (!seedFlag.sehatfhirSeeded) {
  seedFlag.sehatfhirSeeded = true;
  const people: Array<[string, string, string, string, string, string]> = [
    // id, given, family, gender, birthDate, complaint
    ["budi", "Budi", "Saputra", "male", "1990-05-17", "Demam dua hari"],
    ["ratna", "Ratna", "Wijaya", "female", "1994-09-03", "Kontrol tekanan darah"],
    ["agus", "Agus", "Pratama", "male", "1985-01-28", "Batuk dan pilek"],
    ["sinta", "Sinta", "Maharani", "female", "2001-07-12", "Nyeri perut"],
    ["dedi", "Dedi", "Kurniawan", "male", "1978-11-30", "Sakit kepala"],
    ["maya", "Maya", "Anggraini", "female", "1997-03-21", "Kontrol gula darah"],
  ];
  const statuses = ["in-progress", "arrived", "planned", "planned", "finished", "planned"] as const;
  void (async () => {
    for (const [index, [id, given, family, gender, birthDate, complaint]] of people.entries()) {
      await repo.create({
        resourceType: "Patient",
        id,
        active: true,
        identifier: [{ system: "urn:sehatfhir:kartu-berobat", value: `KB-${1000 + index}` }],
        name: [{ given: [given], family }],
        gender: gender as "male" | "female",
        birthDate,
      });
      await repo.create({
        resourceType: "Encounter",
        id: `kunjungan-${id}`,
        status: statuses[index],
        class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "AMB", display: "ambulatory" },
        subject: { reference: `Patient/${id}`, display: `${given} ${family}` },
        period: { start: new Date().toISOString() },
        reasonCode: [{ text: complaint }],
        queueNumber: `A-${String(11 + index).padStart(3, "0")}`,
      });
    }
  })();
}
