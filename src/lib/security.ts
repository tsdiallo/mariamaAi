const SENSITIVE_PATTERNS: { type: string; regex: RegExp }[] = [
  { type: "credit_card", regex: /\b(?:\d[ -]*?){13,19}\b/ },
  { type: "iban", regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/i },
  { type: "seed_phrase", regex: /\b(?:[a-z]{3,10}\s+){11,23}[a-z]{3,10}\b/i },
  {
    type: "secret_keyword",
    regex:
      /(mot[\s-]?de[\s-]?passe|password|api[\s-]?key|seed[\s-]?phrase|code[\s-]?secret|cni|carte[\s-]?nationale)/i,
  },
];

export type SensitiveCheckResult = {
  hit: boolean;
  types: string[];
};

export function detectSensitiveContent(text: string): SensitiveCheckResult {
  const types: string[] = [];
  for (const { type, regex } of SENSITIVE_PATTERNS) {
    if (regex.test(text)) types.push(type);
  }
  return { hit: types.length > 0, types };
}

export function safeLogPayload<T extends Record<string, unknown>>(
  payload: T,
): Record<string, unknown> {
  const REDACT_KEYS = [
    "password",
    "passwordHash",
    "token",
    "access_token",
    "refresh_token",
    "id_token",
    "secret",
    "apiKey",
    "api_key",
    "authorization",
  ];
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (REDACT_KEYS.some((k) => key.toLowerCase().includes(k.toLowerCase()))) {
      out[key] = "[REDACTED]";
    } else {
      out[key] = value;
    }
  }
  return out;
}
