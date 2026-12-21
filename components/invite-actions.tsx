"use client";

import { useState } from "react";

/** Copy and Share for the invite link. Share uses the phone's own menu where there is one. */
export function InviteActions({ link, rivalName }: { link: string; rivalName: string }) {
  const [copied, setCopied] = useState(false);
  const [canShare] = useState(() => typeof navigator !== "undefined" && typeof navigator.share === "function");

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    try {
      await navigator.share({ title: "Pool Score Tracker", text: `Keep score with me, ${rivalName}.`, url: link });
    } catch {
      // The player closed the share menu; nothing to do.
    }
  }

  return (
    <>
      <button type="button" className="btn" onClick={copy}>
        {copied ? "Link copied" : "Copy invite link"}
      </button>
      <p className="vh" role="status">
        {copied ? "Link copied" : ""}
      </p>
      {canShare ? (
        <button type="button" className="btn second" onClick={share}>
          Share…
        </button>
      ) : null}
    </>
  );
}
