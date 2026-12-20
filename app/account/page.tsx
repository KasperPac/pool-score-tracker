import { TopBar } from "@/components/top-bar";
import { requirePlayer } from "@/lib/auth";

export const metadata = { title: "Account · Pool Score Tracker" };

export default async function AccountPage() {
  const player = await requirePlayer("/account");
  return (
    <>
      <TopBar title="Account" back={{ href: "/rivalries", label: "Rivalries" }} />
      <main className="wrap">
        <div className="form">
          <h1>Your account</h1>
          <dl className="facts">
            <div>
              <dt>Name</dt>
              <dd>{player.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{player.email}</dd>
            </div>
          </dl>
          <form method="post" action="/api/auth/sign-out">
            <button type="submit" className="btn second">
              Sign out
            </button>
          </form>
        </div>
      </main>
    </>
  );
}
