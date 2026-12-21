import Link from "next/link";
import { redirect } from "next/navigation";
import { TopBar } from "@/components/top-bar";
import { currentPlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { lookupInvite } from "@/lib/rivalries";

export const metadata = { title: "Join a rivalry · Pool Score Tracker" };

// Rule A1: until the invite is accepted, nothing of the rivalry shows but the inviter's name, and only for an unused link.
export default async function JoinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const player = await currentPlayer();
  const invite = await lookupInvite(db(), player?.id ?? null, token);
  const bar = <TopBar action={player ? { href: "/account", label: "Account" } : undefined} />;

  if (invite.state === "unknown") {
    return (
      <>
        {bar}
        <main className="wrap">
          <div className="panel">
            <h1>We can’t find that invite</h1>
            <p>The link may be incomplete. Ask your mate to send it again.</p>
            <Link className="btn" href={player ? "/rivalries" : "/sign-in"}>
              {player ? "Your rivalries" : "Sign in"}
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (invite.state === "used") {
    if (invite.usedByViewer) redirect(`/rivalries/${invite.rivalryId}`);
    return (
      <>
        {bar}
        <main className="wrap">
          <div className="panel">
            <h1>This invite has already been used</h1>
            <p>Ask your mate to send a new one from their rivalry page.</p>
            <Link className="btn" href={player ? "/rivalries" : "/sign-in"}>
              {player ? "Your rivalries" : "Sign in"}
            </Link>
          </div>
        </main>
      </>
    );
  }

  const next = encodeURIComponent(`/join/${token}`);
  if (player && player.id === invite.inviterId) redirect(`/rivalries/${invite.rivalryId}`);

  return (
    <>
      {bar}
      <main className="wrap">
        <div className="form">
          <h1>{`${invite.inviterName} wants to keep score with you`}</h1>
          <p className="lede">A private pool rivalry between the two of you. You both log games, and you both see the score. Nobody else can.</p>
          {player ? (
            <>
              <form method="post" action={`/api/join/${token}`}>
                <button type="submit" className="btn">
                  Join the rivalry
                </button>
              </form>
              <Link className="quiet block" href="/rivalries">
                Not now
              </Link>
            </>
          ) : (
            <>
              <Link className="btn" href={`/sign-up?next=${next}`}>
                Create an account to join
              </Link>
              <Link className="btn second" href={`/sign-in?next=${next}`}>
                Sign in to join
              </Link>
            </>
          )}
        </div>
      </main>
    </>
  );
}
