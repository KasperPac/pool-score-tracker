import type { Metadata, Viewport } from "next";
import "./poolscore-tokens.css"; // the design tokens, loaded once here (rule T1)
import "./fonts.css";
import "./screens.css";
import { UndoProvider } from "@/components/undo-bar";

export const metadata: Metadata = {
  title: "Pool Score Tracker",
  description: "Keep score against a mate, at any pub.",
};

export const viewport: Viewport = {
  // Must equal --color-bg in poolscore-tokens.css (rule C8); tests/unit/design-source.test.ts checks it.
  themeColor: "#131619",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <UndoProvider>{children}</UndoProvider>
      </body>
    </html>
  );
}
