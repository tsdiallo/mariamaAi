import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SessionProvider } from "@/components/providers/SessionProvider";

export const metadata: Metadata = {
  title: "Mariama — Assistante IA wolof / français",
  description:
    "Mariama est une assistante IA vocale bilingue wolof / français pour les utilisateurs sénégalais et francophones.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
