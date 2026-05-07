import { describe, expect, it } from "vitest";
import {
  chatMessageSchema,
  loginSchema,
  registerSchema,
  settingsSchema,
  ttsSchema,
} from "../src/lib/validators";

describe("registerSchema", () => {
  it("accepts a valid input", () => {
    const r = registerSchema.safeParse({
      name: "Aïssatou",
      email: "aissatou@example.com",
      password: "supersecret",
    });
    expect(r.success).toBe(true);
  });

  it("rejects a short password", () => {
    const r = registerSchema.safeParse({
      name: "Aïssatou",
      email: "aissatou@example.com",
      password: "short",
    });
    expect(r.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const r = registerSchema.safeParse({
      name: "X",
      email: "not-an-email",
      password: "longpassword",
    });
    expect(r.success).toBe(false);
  });

  it("normalizes email to lowercase", () => {
    const r = registerSchema.safeParse({
      name: "Aïssatou",
      email: "Aissatou@Example.COM",
      password: "supersecret",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.email).toBe("aissatou@example.com");
  });
});

describe("loginSchema", () => {
  it("accepts an email + password", () => {
    const r = loginSchema.safeParse({
      email: "user@test.com",
      password: "longpassword",
    });
    expect(r.success).toBe(true);
  });
});

describe("chatMessageSchema", () => {
  it("accepts a non-empty message", () => {
    const r = chatMessageSchema.safeParse({ message: "Salaam" });
    expect(r.success).toBe(true);
  });

  it("rejects an empty message", () => {
    const r = chatMessageSchema.safeParse({ message: "   " });
    expect(r.success).toBe(false);
  });

  it("rejects a too long message", () => {
    const r = chatMessageSchema.safeParse({
      message: "a".repeat(2001),
    });
    expect(r.success).toBe(false);
  });
});

describe("ttsSchema", () => {
  it("rejects an empty text", () => {
    const r = ttsSchema.safeParse({ text: "" });
    expect(r.success).toBe(false);
  });

  it("accepts a normal text", () => {
    const r = ttsSchema.safeParse({ text: "Salaam." });
    expect(r.success).toBe(true);
  });
});

describe("settingsSchema", () => {
  it("accepts valid enums", () => {
    const r = settingsSchema.safeParse({
      preferredLanguage: "WOLOF",
      responseMode: "VOICE_SHORT",
      saveHistory: true,
    });
    expect(r.success).toBe(true);
  });

  it("rejects invalid enums", () => {
    const r = settingsSchema.safeParse({
      preferredLanguage: "ENGLISH",
      responseMode: "VOICE_SHORT",
      saveHistory: true,
    });
    expect(r.success).toBe(false);
  });
});
