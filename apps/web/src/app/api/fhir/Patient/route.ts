import { createPatient, searchPatients } from "@/lib/fhir-service";
import { fhirJson } from "@/lib/respond";
import { repo } from "@/lib/store";

export async function POST(request: Request): Promise<Response> {
  const input: unknown = await request.json().catch(() => null);
  return fhirJson(await createPatient(repo, input));
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  return fhirJson(
    await searchPatients(repo, {
      name: params.get("name") ?? undefined,
      identifier: params.get("identifier") ?? undefined,
    }),
  );
}
