import { prisma } from "@/lib/prisma";
import { synthesizeWolofTts, getTtsModelName } from "@/lib/tts";

export type TtsServiceResult =
  | {
      ok: true;
      audioBase64: string;
      mimeType: string;
      generationId: string;
    }
  | {
      ok: false;
      code: "missing_token" | "synthesis_failed";
      message: string;
    };

export async function generateAndStoreTts(args: {
  userId: string;
  text: string;
  messageId?: string;
}): Promise<TtsServiceResult> {
  const model = getTtsModelName();

  const generation = await prisma.audioGeneration.create({
    data: {
      userId: args.userId,
      messageId: args.messageId ?? null,
      provider: "huggingface",
      model,
      inputText: args.text.slice(0, 4000),
      status: "PENDING",
    },
  });

  if (!process.env.HF_API_TOKEN) {
    await prisma.audioGeneration.update({
      where: { id: generation.id },
      data: { status: "FAILED", error: "missing_token" },
    });
    return {
      ok: false,
      code: "missing_token",
      message:
        "TTS Hugging Face non configuré : ajoute HF_API_TOKEN dans .env.",
    };
  }

  try {
    const result = await synthesizeWolofTts(args.text);
    await prisma.audioGeneration.update({
      where: { id: generation.id },
      data: { status: "SUCCESS" },
    });
    return {
      ok: true,
      audioBase64: result.audioBase64,
      mimeType: result.mimeType,
      generationId: generation.id,
    };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "unknown_error";
    await prisma.audioGeneration.update({
      where: { id: generation.id },
      data: { status: "FAILED", error: errorMessage.slice(0, 500) },
    });
    return {
      ok: false,
      code: "synthesis_failed",
      message: "Synthèse vocale impossible pour le moment.",
    };
  }
}
