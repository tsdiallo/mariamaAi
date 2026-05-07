import type { ReactNode } from "react";
import { Navbar } from "@/components/layout/Navbar";

export function MobileShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        {children}
      </main>
    </div>
  );
}
