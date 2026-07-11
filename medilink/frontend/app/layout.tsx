import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "MediLink — Find & Book Doctors",
  description: "Find doctors, compare hospitals, read verified reviews, and book appointments online.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50 text-gray-900">
        <header className="border-b bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="text-xl font-bold text-primary">
              MediLink
            </Link>
            <nav className="flex gap-4 text-sm">
              <Link href="/search">Find a doctor</Link>
              <Link href="/hospitals">Hospitals</Link>
              <Link href="/appointments">My appointments</Link>
              <Link href="/login">Login</Link>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
