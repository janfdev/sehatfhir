import type { FhirResponse } from "./fhir-service";

/** FHIR endpoints always answer pure FHIR JSON, never a custom envelope. */
export function fhirJson(response: FhirResponse): Response {
  return new Response(JSON.stringify(response.body), {
    status: response.status,
    headers: { "content-type": "application/fhir+json" },
  });
}
