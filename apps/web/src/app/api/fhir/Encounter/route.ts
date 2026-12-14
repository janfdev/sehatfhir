import { createEncounter } from "@/lib/fhir-service";
import { fhirJson } from "@/lib/respond";
import { repo } from "@/lib/store";

export async function POST(request: Request): Promise<Response> {
  const input: unknown = await request.json().catch(() => null);
  return fhirJson(await createEncounter(repo, input));
}
