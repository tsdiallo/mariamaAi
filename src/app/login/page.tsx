import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { MobileShell } from "@/components/layout/MobileShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { GoogleLoginButton } from "@/components/auth/GoogleLoginButton";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) redirect("/chat");

  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );

  return (
    <MobileShell>
      <section className="mx-auto w-full max-w-sm space-y-6 py-8">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold text-brand-800">Connexion</h1>
          <p className="text-sm text-neutral-600">
            Retrouve Mariama et continue ta conversation.
          </p>
        </div>

        <div className="space-y-4 rounded-2xl border border-brand-100 bg-white p-5 shadow-sm">
          <GoogleLoginButton enabled={googleEnabled} />

          <div className="flex items-center gap-3 text-xs text-neutral-400">
            <div className="h-px flex-1 bg-neutral-200" />
            <span>ou</span>
            <div className="h-px flex-1 bg-neutral-200" />
          </div>

          <Suspense
            fallback={<p className="text-sm text-neutral-500">Chargement…</p>}
          >
            <LoginForm />
          </Suspense>
        </div>

        <p className="text-center text-sm text-neutral-600">
          Pas encore de compte ?{" "}
          <Link
            href="/register"
            className="font-medium text-brand-700 hover:underline"
          >
            S'inscrire
          </Link>
        </p>
      </section>
    </MobileShell>
  );
}
