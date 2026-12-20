import Link from "next/link";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { listRivalries } from "@/lib/rivalries";

export const metadata = { title: "Your rivalries · Pool Score Tracker" };

export default async function RivalriesPage() {
  const player = await requirePlayer("/rivalries");
  const rivalries = await listRivalries(db(), player.id);

  return (
    <>
      <TopBar action={{ href: "/account", label: "Account" }} />
      <main className="wrap">
        {rivalries.length === 0 ? (
          <div className="panel">
            <h1>No rivalries yet</h1>
            <p>Start one and invite a mate.</p>
            <Link className="btn" href="/rivalries/new">
              Start a rivalry
            </Link>
          </div>
        ) : (
          <div className="form">
            <h1>Your rivalries</h1>
            <ul>
              {rivalries.map((rivalry) => (
                <li key={rivalry.id}>
                  <Link className="link" href={`/rivalries/${rivalry.id}`}>
                    {`You v ${rivalry.rivalName}`}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </>
  );
}
