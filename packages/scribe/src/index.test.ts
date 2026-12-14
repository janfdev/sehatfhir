import { describe, expect, it } from "vitest";
import { validateSoapDraft } from "./index";

describe("soap draft validation", () => {
  it("accepts a complete draft", () => {
    const result = validateSoapDraft({
      subjective: "Batuk dan pilek sejak tiga hari.",
      objective: "Suhu 37,8 C, tenggorokan kemerahan.",
      assessment: "ISPA akut.",
      plan: "Paracetamol, istirahat, kontrol bila memburuk.",
      candidateIcd10: ["J06.9"],
    });
    expect(result.valid).toBe(true);
  });

  it("rejects a draft with an empty section", () => {
    const result = validateSoapDraft({
      subjective: "",
      objective: "x",
      assessment: "x",
      plan: "x",
      candidateIcd10: [],
    });
    expect(result.valid).toBe(false);
  });

  it("rejects non ICD-10 candidate codes", () => {
    const result = validateSoapDraft({
      subjective: "x",
      objective: "x",
      assessment: "x",
      plan: "x",
      candidateIcd10: ["bukan-kode"],
    });
    expect(result.valid).toBe(false);
  });
});
