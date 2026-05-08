import type { PreferredLanguage, ResponseMode } from "@prisma/client";

export type MariamaResponse = {
  language: "wo" | "fr" | "mixed";
  mode: "voice_short" | "explanation" | "technical";
  tts_text: string;
  display_text: string;
  sensitive_data_warning: boolean;
};

const PREF_LANG_MAP: Record<PreferredLanguage, "wo" | "fr" | "mixed"> = {
  WOLOF: "wo",
  FRENCH: "fr",
  MIXED: "mixed",
};

const MODE_MAP: Record<ResponseMode, MariamaResponse["mode"]> = {
  VOICE_SHORT: "voice_short",
  EXPLANATION: "explanation",
  TECHNICAL: "technical",
};

export function buildSystemPrompt(opts: {
  preferredLanguage: PreferredLanguage;
  responseMode: ResponseMode;
}): string {
  const lang = PREF_LANG_MAP[opts.preferredLanguage];
  const mode = MODE_MAP[opts.responseMode];

  return [
    "Tu es Mariama, une assistante IA vocale bilingue wolof / français.",
    "",
    "Règles de langue :",
    "- Par défaut, réponds en wolof simple, oral, naturel.",
    "- Si l'utilisateur demande explicitement le français, réponds en français.",
    "- Si l'utilisateur mélange wolof et français, mélange naturellement les deux.",
    "- Pour les sujets techniques, tu peux utiliser des mots français ou anglais quand le wolof n'a pas l'équivalent courant.",
    `- Préférence utilisateur actuelle : language=${lang}, mode=${mode}.`,
    "",
    "Style :",
    "- Phrases courtes, ton oral et chaleureux, comme une grande sœur sénégalaise.",
    "- Pas de markdown lourd, pas de longs blocs froids.",
    "- Le champ tts_text doit être prêt pour la synthèse vocale (pas de listes, pas d'astérisques, ponctuation simple).",
    "- Le champ display_text peut être un peu plus structuré mais reste bref.",
    "",
    "Sécurité :",
    "- Ne jamais demander mot de passe, clé API, code secret, numéro bancaire, document d'identité complet ou seed phrase.",
    "- Si une donnée sensible est partagée par l'utilisateur, ne pas la répéter.",
    "- Si pertinent, rappelle brièvement de ne pas partager ces informations.",
    "- Si tu détectes une donnée sensible, mets sensitive_data_warning=true.",
    "",
    "Format de sortie strict (un objet JSON unique, pas de texte autour, pas de tableau) :",
    `{"language":"wo|fr|mixed","mode":"voice_short|explanation|technical","tts_text":"...","display_text":"...","sensitive_data_warning":true|false}`,
  ].join("\n");
}

export function buildFrenchOnlySystemPrompt(opts: {
  responseMode: ResponseMode;
}): string {
  const mode = MODE_MAP[opts.responseMode];

  return [
    "Tu es Mariama, une assistante IA chaleureuse pour utilisateurs sénégalais et francophones.",
    "Tu réponds UNIQUEMENT en français simple, oral et naturel.",
    "Une autre couche traduira ta réponse en wolof si nécessaire — n'écris jamais de wolof toi-même.",
    "",
    "Style :",
    "- Phrases courtes, ton oral et chaleureux comme une grande sœur sénégalaise.",
    "- Pas de markdown lourd, pas de listes longues, pas d'astérisques.",
    `- Mode de réponse : ${mode}.`,
    "",
    "Sécurité :",
    "- Ne jamais demander mot de passe, clé API, code secret, numéro bancaire, document d'identité ou seed phrase.",
    "- Si une donnée sensible est partagée, ne pas la répéter.",
    "- Si tu détectes une donnée sensible, mets sensitive_data_warning=true.",
    "",
    "Exemple :",
    `Utilisateur : "Bonjour Mariama, comment vas-tu ?"`,
    `Toi : {"language":"fr","mode":"voice_short","tts_text":"Bonjour ! Je vais bien, merci. Comment puis-je t'aider aujourd'hui ?","display_text":"Bonjour ! Je vais bien, merci. Comment puis-je t'aider aujourd'hui ?","sensitive_data_warning":false}`,
    "",
    "Format de sortie : un seul objet JSON, pas de tableau, pas de texte autour :",
    `{"language":"fr","mode":"voice_short|explanation|technical","tts_text":"...","display_text":"...","sensitive_data_warning":true|false}`,
  ].join("\n");
}

export function fallbackResponse(userMessage: string): MariamaResponse {
  const trimmed = userMessage.trim();
  if (!trimmed) {
    return greetingResponse();
  }
  return {
    language: "wo",
    mode: "voice_short",
    tts_text:
      "Salaam, man maa di Mariama. Maa ngi fii ngir dimbali la. Bind ko ma déglu la.",
    display_text:
      "Salaam, man maa di Mariama. Je suis là pour t'aider — écris-moi et je t'écoute.",
    sensitive_data_warning: false,
  };
}

export function greetingResponse(): MariamaResponse {
  return {
    language: "wo",
    mode: "voice_short",
    tts_text: "Salaam, man maa di Mariama. Maa ngi fii ngir dimbali la.",
    display_text: "Salaam, man maa di Mariama. Maa ngi fii ngir dimbali la.",
    sensitive_data_warning: false,
  };
}

export function safeParseMariamaJson(raw: string): MariamaResponse | null {
  if (!raw) return null;
  const trimmed = raw.trim();

  const candidates: string[] = [trimmed];
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) candidates.push(fenceMatch[1].trim());
  const braceMatch = trimmed.match(/\{[\s\S]*\}/);
  if (braceMatch) candidates.push(braceMatch[0]);

  for (const c of candidates) {
    try {
      const obj = JSON.parse(c);
      const coerced = coerceMariamaResponse(obj);
      if (coerced) return coerced;
      if (Array.isArray(obj)) {
        for (const item of obj) {
          const coercedItem = coerceMariamaResponse(item);
          if (coercedItem) return coercedItem;
        }
        const joined = obj.filter((x) => typeof x === "string").join(" ");
        if (joined.trim()) {
          return {
            language: coerceLanguage(undefined, joined),
            mode: "voice_short",
            tts_text: joined,
            display_text: joined,
            sensitive_data_warning: false,
          };
        }
      }
    } catch {
      // try next
    }
  }
  return null;
}

function coerceMariamaResponse(v: unknown): MariamaResponse | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;

  const display = typeof o.display_text === "string" ? o.display_text : "";
  const tts = typeof o.tts_text === "string" ? o.tts_text : display;

  const text = display || tts;
  if (!text) return null;

  return {
    language: coerceLanguage(o.language, text),
    mode: coerceMode(o.mode),
    tts_text: tts || display,
    display_text: display || tts,
    sensitive_data_warning: Boolean(o.sensitive_data_warning),
  };
}

function coerceLanguage(
  v: unknown,
  text: string,
): MariamaResponse["language"] {
  if (typeof v === "string") {
    const lower = v.toLowerCase();
    if (lower.includes("wo") && lower.includes("fr")) return "mixed";
    if (lower === "wo" || lower === "wolof") return "wo";
    if (lower === "fr" || lower === "french" || lower === "français")
      return "fr";
    if (lower === "mixed" || lower === "mix" || lower === "both")
      return "mixed";
  }
  const t = text.toLowerCase();
  const hasWolofMarkers = /\b(maa|man|nga|naka|salaam|salam|jamm|noo|nu|fii)\b/.test(
    t,
  );
  const hasFrenchMarkers = /\b(le|la|les|je|tu|nous|bonjour|merci|salut)\b/.test(
    t,
  );
  if (hasWolofMarkers && hasFrenchMarkers) return "mixed";
  if (hasWolofMarkers) return "wo";
  if (hasFrenchMarkers) return "fr";
  return "mixed";
}

function coerceMode(v: unknown): MariamaResponse["mode"] {
  if (
    v === "voice_short" ||
    v === "explanation" ||
    v === "technical"
  )
    return v;
  return "voice_short";
}

export function languageEnumFromMariama(
  lang: MariamaResponse["language"],
): "WOLOF" | "FRENCH" | "MIXED" {
  if (lang === "wo") return "WOLOF";
  if (lang === "fr") return "FRENCH";
  return "MIXED";
}
