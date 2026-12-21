import Link from "next/link";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRivalry } from "@/lib/rivalries";

export const metadata = { title: "Pool Score Tracker" };

export default async function RivalryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const player = await requirePlayer(`/rivalries/${id}`);
  const rivalry = await getRivalry(db(), player.id, id);

  // Rule A1: no name, score, venue or game anywhere on this page, including the title and the top bar.
  // The rivalry page itself is built in a later part; until then a player in the rivalry sees the same plain page.
  return (
    <>
      <TopBar
        back={rivalry ? { href: "/rivalries", label: "Rivalries" } : undefined}
        title={rivalry ? `You v ${rivalry.rivalName}` : undefined}
        action={rivalry && !rivalry.rivalJoined && rivalry.viewerSeat === 1 ? { href: `/rivalries/${id}/invite`, label: "Invite" } : { href: "/account", label: "Account" }}
      />
      <main className="wrap">
        <div className="panel">
          {rivalry ? (
            <>
              <h1>{`You v ${rivalry.rivalName}`}</h1>
              {rivalry.rivalJoined ? null : <p>{`${rivalry.rivalName} hasn’t joined yet. You can log games now; ${rivalry.rivalName} sees them after joining.`}</p>}
              <p>Logging games is coming soon.</p>
            </>
          ) : (
            <>
              <h1>You don’t have access to this rivalry</h1>
              <p>A rivalry is private to its two players. If a mate invited you, open the link they sent.</p>
            </>
          )}
          <Link className="btn" href="/rivalries">
            Your rivalries
          </Link>
        </div>
      </main>
    </>
  );
}
