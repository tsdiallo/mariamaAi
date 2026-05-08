"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Mariama";

const links = [
  { href: "/voice", label: "Voix" },
  { href: "/chat", label: "Chat" },
  { href: "/dashboard", label: "Tableau de bord" },
  { href: "/settings", label: "Paramètres" },
];

export function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const isAuthed = status === "authenticated" && Boolean(session?.user);

  return (
    <header className="sticky top-0 z-30 border-b border-brand-100 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
        <Link
          href={isAuthed ? "/chat" : "/"}
          className="flex items-center gap-2 font-semibold text-brand-700"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-white">
            M
          </span>
          <span>{APP_NAME}</span>
        </Link>

        <div className="flex items-center gap-2 text-sm">
          {isAuthed ? (
            <>
              <ul className="hidden gap-1 sm:flex">
                {links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-neutral-700 hover:bg-brand-100",
                        pathname?.startsWith(l.href) &&
                          "bg-brand-100 text-brand-800",
                      )}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded-md border border-brand-200 px-3 py-1.5 text-brand-700 hover:bg-brand-100"
              >
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-md px-3 py-1.5 text-brand-700 hover:bg-brand-100"
              >
                Se connecter
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-brand-500 px-3 py-1.5 text-white hover:bg-brand-600"
              >
                S'inscrire
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
