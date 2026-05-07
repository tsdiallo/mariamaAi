import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { MobileShell } from "@/components/layout/MobileShell";
import { ChatWindow } from "@/components/chat/ChatWindow";

export default async function ChatPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/chat");

  return (
    <MobileShell>
      <section className="flex flex-1 flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold text-brand-800">
            Discute avec Mariama
          </h1>
          <p className="text-sm text-neutral-600">
            Wolof, français, ou un mélange — comme tu veux.
          </p>
        </header>
        <ChatWindow />
      </section>
    </MobileShell>
  );
}
