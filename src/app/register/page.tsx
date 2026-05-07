import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { MobileShell } from "@/components/layout/MobileShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default async function RegisterPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) redirect("/chat");

  return (
    <MobileShell>
      <section className="mx-auto w-full max-w-sm space-y-6 py-8">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold text-brand-800">Créer un compte</h1>
          <p className="text-sm text-neutral-600">
            Inscris-toi pour discuter avec Mariama.
          </p>
        </div>

        <div className="rounded-2xl border border-brand-100 bg-white p-5 shadow-sm">
          <RegisterForm />
        </div>

        <p className="text-center text-sm text-neutral-600">
          Déjà inscrit ?{" "}
          <Link
            href="/login"
            className="font-medium text-brand-700 hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </section>
    </MobileShell>
  );
}
