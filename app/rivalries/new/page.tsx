import { Field } from "@/components/field";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";

export const metadata = { title: "Start a rivalry · Pool Score Tracker" };

type Search = Promise<{ error?: string; rival?: string }>;

export default async function NewRivalryPage({ searchParams }: { searchParams: Search }) {
  await requirePlayer("/rivalries/new");
  const { error, rival } = await searchParams;
  const rivalError = error === "rival-missing" ? "Type your rival’s name, so the score can say who you’re playing." : undefined;

  return (
    <>
      <TopBar title="New rivalry" back={{ href: "/rivalries", label: "Rivalries" }} />
      <main className="wrap">
        <div className="form">
          <h1>Start a rivalry</h1>
          <p className="lede">Who are you playing? You get a link to send them next.</p>
          <form method="post" action="/api/rivalries" noValidate>
            <Field id="rival" label="Your rival’s name" type="text" autoComplete="off" defaultValue={rival} hint="Shown as “You v …” until they join with their own name." error={rivalError} focus={!!rivalError} />
            <button type="submit" className="btn">
              Start rivalry
            </button>
          </form>
        </div>
      </main>
    </>
  );
}
