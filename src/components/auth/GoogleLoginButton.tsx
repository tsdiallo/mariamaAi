"use client";

import { signIn } from "next-auth/react";

type Props = {
  callbackUrl?: string;
  enabled: boolean;
};

export function GoogleLoginButton({ callbackUrl = "/chat", enabled }: Props) {
  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={() => signIn("google", { callbackUrl })}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-800 shadow-sm transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-60"
      aria-label="Se connecter avec Google"
    >
      <svg
        viewBox="0 0 48 48"
        className="h-5 w-5"
        aria-hidden
      >
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
        />
        <path
          fill="#FF3D00"
          d="M6.3 14.7l6.6 4.8C14.5 16 18.9 13 24 13c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.5 6.1 29.5 4 24 4 16.3 4 9.6 8.3 6.3 14.7z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.3 0 10.1-2 13.7-5.3l-6.3-5.2C29.4 35 26.8 36 24 36c-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.4 39.6 16.1 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.3 5.5l6.3 5.2c.9-.8 8.7-6.3 8.7-14.7 0-1.2-.1-2.3-.4-3.5z"
        />
      </svg>
      <span>{enabled ? "Continuer avec Google" : "Google indisponible"}</span>
    </button>
  );
}
