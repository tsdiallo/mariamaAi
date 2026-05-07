import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { MobileShell } from "@/components/layout/MobileShell";
import { SettingsForm } from "@/components/settings/SettingsForm";
import { getOrCreateProfile } from "@/server/services/user.service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/settings");

  const profile = await getOrCreateProfile(session.user.id);

  return (
    <MobileShell>
      <section className="space-y-6">
        <header>
          <h1 className="text-xl font-semibold text-brand-800">Paramètres</h1>
          <p className="text-sm text-neutral-600">
            Personnalise la façon dont Mariama te parle.
          </p>
        </header>

        <SettingsForm
          initial={{
            preferredLanguage: profile.preferredLanguage,
            responseMode: profile.responseMode,
            saveHistory: profile.saveHistory,
          }}
        />
      </section>
    </MobileShell>
  );
}
