import { MobileShell } from "@/components/layout/MobileShell";
import { PublicDemoChat } from "@/components/chat/PublicDemoChat";

export const dynamic = "force-dynamic";

export default function DemoPage() {
  return (
    <MobileShell>
      <section className="flex flex-1 flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold text-brand-800">
            Mariama — Démo publique
          </h1>
          <p className="text-sm text-neutral-600">
            Aucun login. Cerveau : Qwen2.5-7B-Instruct via Hugging Face. TTS
            wolof : Hugging Face. Limite : 10 messages / minute par IP.
          </p>
        </header>
        <PublicDemoChat />
      </section>
    </MobileShell>
  );
}
