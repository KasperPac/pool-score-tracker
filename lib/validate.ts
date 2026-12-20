export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 60;
export const EMAIL_MAX = 254;

export type SignUpProblem = "name-missing" | "email-invalid" | "password-short" | "password-long";

export interface SignUpInput {
  name: string;
  email: string;
  password: string;
}

// One @, something either side, a dot in the domain, no spaces. Whether the address works is not checked here.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export function normaliseEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isEmail(value: string): boolean {
  return value.length <= EMAIL_MAX && EMAIL_PATTERN.test(value);
}

export function validateSignUp(input: SignUpInput): SignUpProblem[] {
  const problems: SignUpProblem[] = [];
  const name = input.name.trim();
  if (name.length === 0 || name.length > NAME_MAX) problems.push("name-missing");
  if (!isEmail(normaliseEmail(input.email))) problems.push("email-invalid");
  if (input.password.length < PASSWORD_MIN) problems.push("password-short");
  else if (input.password.length > PASSWORD_MAX) problems.push("password-long");
  return problems;
}

/** Only addresses inside this app: never a full URL, never "//host", so sign-in can't send anyone elsewhere. */
export function safeNextPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  return value;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
