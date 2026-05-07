import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { MobileShell } from "@/components/layout/MobileShell";
import { listUserConversations } from "@/server/services/conversation.service";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");

  const conversations = await listUserConversations(session.user.id);
  const totalMessages = conversations.reduce(
    (sum, c) => sum + (c._count?.messages ?? 0),
    0,
  );

  return (
    <MobileShell>
      <section className="space-y-6">
        <header>
          <h1 className="text-xl font-semibold text-brand-800">
            Tableau de bord
          </h1>
          <p className="text-sm text-neutral-600">
            Bonjour {session.user.name ?? session.user.email ?? "👋"}, voici un
            résumé de tes échanges avec Mariama.
          </p>
        </header>

        <div className="grid gap-3 sm:grid-cols-2">
          <StatCard label="Conversations" value={conversations.length} />
          <StatCard label="Messages échangés" value={totalMessages} />
        </div>

        <div className="rounded-2xl border border-brand-100 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-brand-800">
              Dernières conversations
            </h2>
            <Link
              href="/chat"
              className="text-sm font-medium text-brand-700 hover:underline"
            >
              Nouvelle conversation →
            </Link>
          </div>

          {conversations.length === 0 ? (
            <p className="text-sm text-neutral-600">
              Tu n'as pas encore parlé avec Mariama. Commence dès maintenant.
            </p>
          ) : (
            <ul className="divide-y divide-brand-100">
              {conversations.slice(0, 8).map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {c.title}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {formatDate(c.updatedAt)} ·{" "}
                      {c._count?.messages ?? 0} messages
                    </p>
                  </div>
                  <Link
                    href="/chat"
                    className="text-xs font-medium text-brand-700 hover:underline"
                  >
                    Ouvrir
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </MobileShell>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-brand-700">{value}</p>
    </div>
  );
}
