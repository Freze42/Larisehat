import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "StrideCoach — Running Dashboard",
  description: "A full-stack running planner with authentication, CRUD training resources, and PostgreSQL persistence.",
};

export const viewport: Viewport = {
  themeColor: "#020617",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className="bg-slate-950 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
