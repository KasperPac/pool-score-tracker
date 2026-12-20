import Link from "next/link";

export function BackIcon() {
  return (
    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12.5 4 6.5 10l6 6" />
    </svg>
  );
}

/** The top bar (rule L7). `title` is generic on every page that holds no rivalry data. */
export function TopBar({ title = "Pool Score Tracker", back, action }: { title?: string; back?: { href: string; label: string }; action?: { href: string; label: string } }) {
  return (
    <header className="bar">
      {back ? (
        <Link className="act" href={back.href}>
          <BackIcon />
          {back.label}
        </Link>
      ) : (
        <span />
      )}
      <p className="title" translate="no">
        {title}
      </p>
      {action ? (
        <Link className="act end" href={action.href}>
          {action.label}
        </Link>
      ) : (
        <span />
      )}
    </header>
  );
}
