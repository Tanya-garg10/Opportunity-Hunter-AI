import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Opportunity Hunter AI | Find Jobs, Hackathons, Remote Work",
  description: "Next-gen personalized AI recommendation engine powered by Wire and Cerebras LLMs for hyper-targeted opportunity tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <header className="app-header">
          <Link href="/" className="logo">
            Opportunity Hunter <span className="logo-dot"></span>
          </Link>
          <nav className="nav-links">
            <Link href="/" className="nav-link">
              Home
            </Link>
            <Link href="/dashboard" className="nav-link">
              Dashboard
            </Link>
            <Link href="/profile" className="nav-link">
              Profile
            </Link>
          </nav>
        </header>

        <main style={{ minHeight: "calc(100vh - 140px)" }}>{children}</main>

        <footer
          style={{
            textAlign: "center",
            padding: "2rem 1rem",
            color: "var(--text-dim)",
            fontSize: "0.85rem",
            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
            background: "rgba(11, 8, 19, 0.9)",
          }}
        >
          &copy; {new Date().getFullYear()} Opportunity Hunter AI. Powered by Wire &amp; Cerebras.
        </footer>
      </body>
    </html>
  );
}
