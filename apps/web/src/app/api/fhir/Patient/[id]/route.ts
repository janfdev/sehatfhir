import { getPatient } from "@/lib/fhir-service";
import { fhirJson } from "@/lib/respond";
import { repo } from "@/lib/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return fhirJson(await getPatient(repo, id));
}
