import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing and verification", () => {
  it("hashes and verifies matching passwords and rejects mismatches", async () => {
    const hash = await hashPassword("SahuResidency@2026!");
    expect(hash).not.toBe("SahuResidency@2026!");
    expect(await verifyPassword("SahuResidency@2026!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });
});
