import Link from "next/link";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { listRivalries, scoreLine } from "@/lib/rivalries";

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
            <ul className="list">
              {rivalries.map((rivalry) => (
                <li key={rivalry.id}>
                  <Link href={`/rivalries/${rivalry.id}`}>
                    <div>
                      <b>{`You v ${rivalry.rivalName}`}</b>
                      {scoreLine(rivalry) ? <small>{scoreLine(rivalry)}</small> : null}
                      {rivalry.rivalJoined ? null : <small>{`${rivalry.rivalName} hasn’t joined yet`}</small>}
                    </div>
                    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M7.5 4l6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="btn" href="/rivalries/new">
              Start a rivalry
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
