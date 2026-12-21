import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Field } from "@/components/field";
import { TopBar } from "@/components/top-bar";
import { currentPlayer } from "@/lib/auth";
import { FORM_ECHO_COOKIE, readFormEcho } from "@/lib/auth-response";
import { PASSWORD_MAX, PASSWORD_MIN, safeNextPath } from "@/lib/validate";

export const metadata = { title: "Create your account · Pool Score Tracker" };

type Search = Promise<{ error?: string; next?: string }>;

export default async function SignUpPage({ searchParams }: { searchParams: Search }) {
  const { error = "", next: rawNext } = await searchParams;
  const { name, email } = readFormEcho((await cookies()).get(FORM_ECHO_COOKIE)?.value);
  const next = safeNextPath(rawNext);
  if (await currentPlayer()) redirect(next ?? "/rivalries");
  const problems = new Set(error.split(","));

  const nameError = problems.has("name-missing") ? "Type your name, so your rival knows who you are." : undefined;
  const emailError = problems.has("email-invalid")
    ? "That doesn’t look like an email address. Check it and try again."
    : problems.has("email-taken")
      ? "There’s already an account with this email. Sign in instead, or use another email."
      : undefined;
  const passwordError = problems.has("password-short")
    ? `Too short. Use at least ${PASSWORD_MIN} characters.`
    : problems.has("password-long")
      ? `Too long. Use ${PASSWORD_MAX} characters or fewer.`
      : undefined;

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="form">
          <h1>Create your account</h1>
          <p className="lede">Keep score against a mate, at any pub.</p>
          <form method="post" action="/api/auth/sign-up" noValidate>
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <Field id="name" label="Your name" type="text" autoComplete="name" defaultValue={name} hint="Your rival sees this name." error={nameError} focus={!!nameError} />
            <Field id="email" label="Email" type="email" autoComplete="email" defaultValue={email} error={emailError} focus={!nameError && !!emailError} />
            <Field id="password" label="Password" type="password" autoComplete="new-password" hint={`At least ${PASSWORD_MIN} characters.`} error={passwordError} focus={!nameError && !emailError && !!passwordError} />
            <button type="submit" className="btn">
              Create account
            </button>
          </form>
          <p className="note">
            Already have an account?{" "}
            <Link className="link inline" href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}>
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
