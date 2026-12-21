import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Field } from "@/components/field";
import { TopBar } from "@/components/top-bar";
import { currentPlayer } from "@/lib/auth";
import { FORM_ECHO_COOKIE, readFormEcho } from "@/lib/auth-response";
import { safeNextPath } from "@/lib/validate";

export const metadata = { title: "Sign in · Pool Score Tracker" };

type Search = Promise<{ error?: string; next?: string }>;

export default async function SignInPage({ searchParams }: { searchParams: Search }) {
  const { error, next: rawNext } = await searchParams;
  const { email } = readFormEcho((await cookies()).get(FORM_ECHO_COOKIE)?.value);
  const next = safeNextPath(rawNext);
  if (await currentPlayer()) redirect(next ?? "/rivalries");

  // Rule A2: someone signed out who opened a rivalry's address is told why, and nothing of the rivalry shows.
  const forRivalry = next?.startsWith("/rivalries/") ?? false;
  const mismatch = error === "mismatch" ? "That email and password don’t match. Check both and try again." : undefined;

  return (
    <>
      <TopBar />
      <main className="wrap">
        <div className="form">
          <h1>Sign in</h1>
          {forRivalry ? <p className="lede">Sign in to see this rivalry.</p> : null}
          <form method="post" action="/api/auth/sign-in" noValidate>
            {next ? <input type="hidden" name="next" value={next} /> : null}
            <Field id="email" label="Email" type="email" autoComplete="email" defaultValue={email} />
            <Field id="password" label="Password" type="password" autoComplete="current-password" error={mismatch} focus={!!mismatch} />
            <button type="submit" className="btn">
              Sign in
            </button>
          </form>
          <p className="note">
            New here?{" "}
            <Link className="link inline" href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}>
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}
