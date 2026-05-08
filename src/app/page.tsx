import Link from "next/link";
import { MobileShell } from "@/components/layout/MobileShell";

export default function HomePage() {
  return (
    <MobileShell>
      <section className="flex flex-1 flex-col items-center justify-center gap-8 py-10 text-center">
        <div className="space-y-4">
          <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-700">
            Wolof / Français
          </span>
          <h1 className="text-3xl font-bold text-brand-800 sm:text-4xl">
            Salaam, man maa di Mariama.
          </h1>
          <p className="text-base text-neutral-700 sm:text-lg">
            Ton assistante IA vocale bilingue wolof / français. Pose tes
            questions, écoute les réponses, garde l'historique si tu veux.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:max-w-xs">
          <Link
            href="/voice"
            className="w-full rounded-lg bg-brand-500 px-4 py-3 text-center font-medium text-white shadow-sm hover:bg-brand-600"
          >
            🎙 Parler à Mariama
          </Link>
          <Link
            href="/register"
            className="w-full rounded-lg border border-brand-200 bg-white px-4 py-3 text-center font-medium text-brand-700 hover:bg-brand-100"
          >
            Créer un compte
          </Link>
          <Link
            href="/login"
            className="w-full rounded-lg border border-brand-200 bg-white px-4 py-3 text-center font-medium text-brand-700 hover:bg-brand-100"
          >
            Se connecter
          </Link>
        </div>

        <ul className="grid w-full gap-3 sm:grid-cols-3">
          <FeatureCard
            title="Bilingue"
            text="Mariama parle wolof et français, simplement et naturellement."
          />
          <FeatureCard
            title="Voix naturelle"
            text="Synthèse vocale wolof via Hugging Face."
          />
          <FeatureCard
            title="Privé"
            text="Tu choisis si tu veux sauvegarder ton historique."
          />
        </ul>
      </section>
    </MobileShell>
  );
}

function FeatureCard({ title, text }: { title: string; text: string }) {
  return (
    <li className="rounded-xl border border-brand-100 bg-white p-4 text-left shadow-sm">
      <p className="text-sm font-semibold text-brand-700">{title}</p>
      <p className="mt-1 text-sm text-neutral-600">{text}</p>
    </li>
  );
}
