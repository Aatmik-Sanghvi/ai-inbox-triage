import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClearBox — Inbox Triage & Human Approval Console",
  description:
    "Human-in-the-loop inbox triage, routing, sales lead capture, and n8n platform connections for ClearBox.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f7f4ee] text-[#1f1b16]">
        {children}
      </body>
    </html>
  );
}
