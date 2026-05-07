import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "../src/lib/password";

describe("password utils", () => {
  it("hashes a valid password", async () => {
    const hash = await hashPassword("longpassword");
    expect(hash).toBeTypeOf("string");
    expect(hash).not.toEqual("longpassword");
    expect(hash.length).toBeGreaterThan(20);
  });

  it("rejects short passwords", async () => {
    await expect(hashPassword("short")).rejects.toThrow("password_too_short");
  });

  it("verifies a correct password", async () => {
    const hash = await hashPassword("supersecret123");
    const ok = await verifyPassword("supersecret123", hash);
    expect(ok).toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("supersecret123");
    const ok = await verifyPassword("wrongpassword", hash);
    expect(ok).toBe(false);
  });

  it("returns false for empty input", async () => {
    expect(await verifyPassword("", "anything")).toBe(false);
    expect(await verifyPassword("anything", "")).toBe(false);
  });
});
