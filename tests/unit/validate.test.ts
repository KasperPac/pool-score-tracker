import { describe, expect, it } from "vitest";
import { isUuid, safeNextPath, validateSignUp } from "../../lib/validate.ts";

const good = { name: "Alex", email: "alex@example.test", password: "correct-horse" };

describe("sign-up validation", () => {
  it("accepts a good sign-up", () => {
    expect(validateSignUp(good)).toEqual([]);
  });

  it.each(["alex@", "alex", "@example.test", "a lex@example.test", "alex@example", "", "   "])("refuses the email %j", (email) => {
    expect(validateSignUp({ ...good, email })).toEqual(["email-invalid"]);
  });

  it("refuses an empty, whitespace or over-long name", () => {
    expect(validateSignUp({ ...good, name: "" })).toEqual(["name-missing"]);
    expect(validateSignUp({ ...good, name: "   " })).toEqual(["name-missing"]);
    expect(validateSignUp({ ...good, name: "x".repeat(61) })).toEqual(["name-missing"]);
    expect(validateSignUp({ ...good, name: "x".repeat(60) })).toEqual([]);
  });

  it("holds the password to 8 to 128 characters", () => {
    expect(validateSignUp({ ...good, password: "" })).toEqual(["password-short"]);
    expect(validateSignUp({ ...good, password: "1234567" })).toEqual(["password-short"]);
    expect(validateSignUp({ ...good, password: "12345678" })).toEqual([]);
    expect(validateSignUp({ ...good, password: "x".repeat(128) })).toEqual([]);
    expect(validateSignUp({ ...good, password: "x".repeat(129) })).toEqual(["password-long"]);
  });

  it("reports every problem at once", () => {
    expect(validateSignUp({ name: "", email: "x", password: "" })).toEqual(["name-missing", "email-invalid", "password-short"]);
  });
});

describe("safe return address", () => {
  it("keeps addresses inside the app", () => {
    expect(safeNextPath("/rivalries/abc")).toBe("/rivalries/abc");
    expect(safeNextPath("/account")).toBe("/account");
  });

  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "evil", "", undefined, null, 5])("refuses %j", (value) => {
    expect(safeNextPath(value)).toBeNull();
  });
});

describe("uuid check", () => {
  it("tells ids from anything else", () => {
    expect(isUuid("3f0b1c44-5a6e-4f0e-9d6a-0d7b6f1e2a10")).toBe(true);
    expect(isUuid("new")).toBe(false);
    expect(isUuid("1; drop table players")).toBe(false);
  });
});
