import { MobileShell } from "@/components/layout/MobileShell";
import { VoiceConversation } from "@/components/voice/VoiceConversation";

export const dynamic = "force-dynamic";

export default function VoicePage() {
  return (
    <MobileShell>
      <section className="flex flex-1 flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold text-brand-800">
            Parle avec Mariama
          </h1>
          <p className="text-sm text-neutral-600">
            Maintiens le bouton pour parler en wolof ou en français. Mariama
            t'écoute, réfléchit, puis te répond à voix haute.
          </p>
        </header>

        <VoiceConversation />
      </section>
    </MobileShell>
  );
}
