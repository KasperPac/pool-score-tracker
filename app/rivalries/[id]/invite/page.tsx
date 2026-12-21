import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { InviteActions } from "@/components/invite-actions";
import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";
import { db } from "@/lib/db";
import { siteOrigin } from "@/lib/origin";
import { getRivalry, isLiveInviteOf, issueInvite } from "@/lib/rivalries";

export const metadata = { title: "Invite · Pool Score Tracker" };

export default async function InvitePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { id } = await params;
  const { t } = await searchParams;
  const player = await requirePlayer(`/rivalries/${id}/invite`);
  const rivalry = await getRivalry(db(), player.id, id);
  // Not a rivalry of yours, or the rival has already joined: nothing to invite. The rivalry page decides what to show.
  if (!rivalry || rivalry.rivalJoined || rivalry.viewerSeat !== 1) redirect(`/rivalries/${id}`);

  // Only a hash of an invite is stored, so a link can't be shown again. Opening this page without a live link makes a new one.
  const token = t && (await isLiveInviteOf(db(), player.id, id, t)) ? t : await issueInvite(db(), player.id, id);
  if (!token) redirect(`/rivalries/${id}`);
  const link = `${siteOrigin(await headers())}/join/${token}`;

  return (
    <>
      <TopBar title="New rivalry" back={{ href: "/rivalries", label: "Rivalries" }} />
      <main className="wrap">
        <div className="form">
          <h1>{`Invite ${rivalry.rivalName}`}</h1>
          <p className="lede">{`Send ${rivalry.rivalName} this link. When ${rivalry.rivalName} opens it and signs up, you both see the same score.`}</p>
          <p className="linkbox" translate="no" data-testid="invite-link">
            {link}
          </p>
          <InviteActions link={link} rivalName={rivalry.rivalName} />
          <p className="note">{`Waiting for ${rivalry.rivalName} to join. You can log games now; ${rivalry.rivalName} sees them after joining.`}</p>
          <Link className="link" href={`/rivalries/${id}`}>
            Go to the rivalry
          </Link>
        </div>
      </main>
    </>
  );
}
