import { describe, expect, it } from "vitest";
import {
  fallbackResponse,
  greetingResponse,
  languageEnumFromMariama,
  safeParseMariamaJson,
} from "../src/lib/mariama-prompt";

describe("safeParseMariamaJson", () => {
  it("parses a strict JSON response", () => {
    const raw = JSON.stringify({
      language: "wo",
      mode: "voice_short",
      tts_text: "Salaam",
      display_text: "Salaam",
      sensitive_data_warning: false,
    });
    const parsed = safeParseMariamaJson(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.language).toBe("wo");
  });

  it("parses a JSON inside ```json fences", () => {
    const raw = `\`\`\`json
{
  "language": "fr",
  "mode": "voice_short",
  "tts_text": "Salut",
  "display_text": "Salut",
  "sensitive_data_warning": false
}
\`\`\``;
    const parsed = safeParseMariamaJson(raw);
    expect(parsed?.language).toBe("fr");
  });

  it("parses JSON embedded in text", () => {
    const raw = `Voilà ma réponse: {"language":"mixed","mode":"explanation","tts_text":"hi","display_text":"hi","sensitive_data_warning":false} merci`;
    const parsed = safeParseMariamaJson(raw);
    expect(parsed?.mode).toBe("explanation");
  });

  it("returns null for malformed JSON", () => {
    expect(safeParseMariamaJson("oops")).toBeNull();
    expect(safeParseMariamaJson("{ not json")).toBeNull();
  });

  it("returns null for missing fields", () => {
    const raw = JSON.stringify({ language: "wo" });
    expect(safeParseMariamaJson(raw)).toBeNull();
  });
});

describe("fallbackResponse", () => {
  it("returns a wolof greeting fallback", () => {
    const r = fallbackResponse("");
    expect(r.language).toBe("wo");
    expect(r.tts_text.length).toBeGreaterThan(0);
    expect(r.sensitive_data_warning).toBe(false);
  });

  it("greetingResponse is well-formed", () => {
    const r = greetingResponse();
    expect(r.tts_text).toBe(r.display_text);
    expect(r.mode).toBe("voice_short");
  });
});

describe("languageEnumFromMariama", () => {
  it("maps wo/fr/mixed", () => {
    expect(languageEnumFromMariama("wo")).toBe("WOLOF");
    expect(languageEnumFromMariama("fr")).toBe("FRENCH");
    expect(languageEnumFromMariama("mixed")).toBe("MIXED");
  });
});
