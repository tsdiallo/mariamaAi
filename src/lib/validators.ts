import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(80, "Nom trop long"),
  email: z.string().trim().toLowerCase().email("Email invalide"),
  password: z
    .string()
    .min(8, "Mot de passe trop court (min. 8)")
    .max(128, "Mot de passe trop long"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email invalide"),
  password: z.string().min(8, "Mot de passe trop court").max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const chatMessageSchema = z.object({
  conversationId: z.string().cuid().optional(),
  message: z
    .string()
    .trim()
    .min(1, "Message vide")
    .max(2000, "Message trop long"),
});
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;

export const ttsSchema = z.object({
  messageId: z.string().cuid().optional(),
  text: z.string().trim().min(1, "Texte vide").max(1000, "Texte trop long"),
});
export type TtsInput = z.infer<typeof ttsSchema>;

export const settingsSchema = z.object({
  preferredLanguage: z.enum(["WOLOF", "FRENCH", "MIXED"]),
  responseMode: z.enum(["VOICE_SHORT", "EXPLANATION", "TECHNICAL"]),
  saveHistory: z.boolean(),
});
export type SettingsInput = z.infer<typeof settingsSchema>;
