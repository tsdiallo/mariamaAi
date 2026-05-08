import {
  buildFrenchOnlySystemPrompt,
  buildSystemPrompt,
  fallbackResponse,
  greetingResponse,
  safeParseMariamaJson,
  type MariamaResponse,
} from "@/lib/mariama-prompt";
import { detectSensitiveContent } from "@/lib/security";
import {
  detectWolof,
  isTranslationEnabled,
  translate,
} from "@/server/services/translation.service";
import type { PreferredLanguage, ResponseMode } from "@prisma/client";

export type GenerateInput = {
  userMessage: string;
  history: { role: "user" | "assistant"; content: string }[];
  preferredLanguage: PreferredLanguage;
  responseMode: ResponseMode;
};

export async function generateMariamaReply(
  input: GenerateInput,
): Promise<MariamaResponse> {
  const provider = (process.env.AI_PROVIDER ?? "mock").toLowerCase();
  const sensitive = detectSensitiveContent(input.userMessage);

  if (isTranslationEnabled() && provider === "huggingface") {
    try {
      const reply = await runTranslationPipeline(input);
      if (reply) {
        if (sensitive.hit) reply.sensitive_data_warning = true;
        return reply;
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(
        "[mariama] translation pipeline failed, falling back:",
        String(err),
      );
    }
  }

  if (provider === "openai" && process.env.OPENAI_API_KEY) {
    try {
      const reply = await callOpenAi(input);
      if (reply) {
        if (sensitive.hit) reply.sensitive_data_warning = true;
        return reply;
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn("[mariama] OpenAI failed, falling back:", String(err));
    }
  }

  if (provider === "huggingface" && process.env.HF_API_TOKEN) {
    try {
      const reply = await callHuggingFace(input);
      if (reply) {
        if (sensitive.hit) reply.sensitive_data_warning = true;
        return reply;
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn("[mariama] HuggingFace failed, falling back:", String(err));
    }
  }

  return mockReply(input, sensitive.hit);
}

async function runTranslationPipeline(
  input: GenerateInput,
): Promise<MariamaResponse | null> {
  const inputLang = detectWolof(input.userMessage);
  const userExplicitlyAskedFrench =
    /\bfran[cç]ais\b|\bparle[- ]moi en fr/i.test(input.userMessage);

  const userInputInFrench =
    inputLang === "fr"
      ? input.userMessage
      : (await translate(input.userMessage, "wo->fr")) ?? input.userMessage;

  const translatedHistory = await Promise.all(
    input.history.slice(-8).map(async (m) => ({
      role: m.role,
      content:
        m.role === "user" && detectWolof(m.content) !== "fr"
          ? (await translate(m.content, "wo->fr")) ?? m.content
          : m.content,
    })),
  );

  const frenchReply = await callHuggingFace(
    {
      ...input,
      userMessage: userInputInFrench,
      history: translatedHistory,
      preferredLanguage: "FRENCH",
    },
    { systemPrompt: buildFrenchOnlySystemPrompt({ responseMode: input.responseMode }) },
  );
  if (!frenchReply) return null;

  const wantsWolofOutput =
    !userExplicitlyAskedFrench &&
    (input.preferredLanguage === "WOLOF" ||
      (input.preferredLanguage === "MIXED" && inputLang !== "fr"));

  if (!wantsWolofOutput) {
    return { ...frenchReply, language: "fr" };
  }

  const wolofText = await translate(frenchReply.display_text, "fr->wo");
  if (!wolofText) {
    return { ...frenchReply, language: "fr" };
  }

  return {
    ...frenchReply,
    language: "wo",
    display_text: wolofText,
    tts_text: wolofText,
  };
}

async function callHuggingFace(
  input: GenerateInput,
  opts: { systemPrompt?: string } = {},
): Promise<MariamaResponse | null> {
  const model = process.env.HF_LLM_MODEL ?? "Qwen/Qwen2.5-7B-Instruct";
  const systemPrompt =
    opts.systemPrompt ??
    buildSystemPrompt({
      preferredLanguage: input.preferredLanguage,
      responseMode: input.responseMode,
    });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...input.history.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: "user" as const, content: input.userMessage },
  ];

  const res = await fetch(
    "https://router.huggingface.co/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_API_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 512,
        response_format: { type: "json_object" },
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`hf_llm_error:${res.status}:${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const raw = data.choices?.[0]?.message?.content ?? "";
  return safeParseMariamaJson(raw);
}

async function callOpenAi(input: GenerateInput): Promise<MariamaResponse | null> {
  const model = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
  const systemPrompt = buildSystemPrompt({
    preferredLanguage: input.preferredLanguage,
    responseMode: input.responseMode,
  });

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...input.history.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    })),
    { role: "user" as const, content: input.userMessage },
  ];

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`openai_error:${res.status}:${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const raw = data.choices?.[0]?.message?.content ?? "";
  const parsed = safeParseMariamaJson(raw);
  return parsed;
}

function mockReply(
  input: GenerateInput,
  sensitive: boolean,
): MariamaResponse {
  const lower = input.userMessage.toLowerCase().trim();

  if (!lower) return greetingResponse();

  if (lower.includes("français") || lower.includes("francais")) {
    return {
      language: "fr",
      mode: "voice_short",
      tts_text:
        "D'accord, je te parle en français. Dis-moi ce que tu veux savoir.",
      display_text:
        "D'accord, je te parle en français. Dis-moi ce que tu veux savoir.",
      sensitive_data_warning: sensitive,
    };
  }

  if (lower.includes("salam") || lower.includes("nan nga def")) {
    return {
      language: "wo",
      mode: "voice_short",
      tts_text:
        "Wa salaam alaykum. Maa ngi fi rekk, alhamdulilaay. Kii nga bëgg ma laaj?",
      display_text:
        "Wa salaam alaykum. Maa ngi fi rekk, alhamdulilaay. Kii nga bëgg ma laaj ?",
      sensitive_data_warning: sensitive,
    };
  }

  if (sensitive) {
    return {
      language: "wo",
      mode: "voice_short",
      tts_text:
        "Boul ma yónne mukk sa baat-jëfandiku, sa kaartu bànk wala sa code secret. Liggéey ngir sa kaaraange.",
      display_text:
        "Ne me partage jamais ton mot de passe, ta carte bancaire ou un code secret. C'est pour ta sécurité.",
      sensitive_data_warning: true,
    };
  }

  const fallback = fallbackResponse(input.userMessage);
  fallback.sensitive_data_warning = sensitive;
  return fallback;
}
