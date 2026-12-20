import Link from "next/link";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";

export const metadata = { title: "Start a rivalry · Pool Score Tracker" };

export default async function NewRivalryPage() {
  await requirePlayer("/rivalries/new");
  // Starting a rivalry is the next part of the build; the empty list already points here.
  return (
    <>
      <TopBar back={{ href: "/rivalries", label: "Rivalries" }} />
      <main className="wrap">
        <div className="panel">
          <h1>Starting a rivalry is coming soon</h1>
          <p>You can’t start one yet. Check back shortly.</p>
          <Link className="btn" href="/rivalries">
            Your rivalries
          </Link>
        </div>
      </main>
    </>
  );
}
