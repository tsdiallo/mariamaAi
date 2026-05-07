"use client";

import { forwardRef, useState, type SelectHTMLAttributes } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { settingsSchema, type SettingsInput } from "@/lib/validators";

type Props = {
  initial: SettingsInput;
};

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  options: { value: string; label: string }[];
};

const SelectField = forwardRef<HTMLSelectElement, SelectProps>(
  function SelectField({ label, error, options, ...props }, ref) {
    return (
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-neutral-800">{label}</span>
        <select
          ref={ref}
          {...props}
          className="w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-neutral-900 shadow-sm"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {error && (
          <span className="mt-1 block text-xs text-red-600">{error}</span>
        )}
      </label>
    );
  },
);

export function SettingsForm({ initial }: Props) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: initial,
  });
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [deleting, setDeleting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);

  async function onSubmit(values: SettingsInput) {
    setStatus("idle");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    setStatus(res.ok ? "saved" : "error");
  }

  async function onDeleteHistory() {
    if (
      !window.confirm(
        "Supprimer tout ton historique de conversations ? Cette action est définitive.",
      )
    )
      return;
    setDeleting(true);
    setDeleteMsg(null);
    try {
      const res = await fetch("/api/settings", { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setDeleteMsg(
          `Historique supprimé (${data.deletedConversations ?? 0} conversations).`,
        );
      } else {
        setDeleteMsg("Suppression impossible.");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4 rounded-2xl border border-brand-100 bg-white p-5 shadow-sm"
      >
        <SelectField
          label="Langue préférée"
          {...register("preferredLanguage")}
          error={errors.preferredLanguage?.message}
          options={[
            { value: "WOLOF", label: "Wolof" },
            { value: "FRENCH", label: "Français" },
            { value: "MIXED", label: "Wolof / Français" },
          ]}
        />

        <SelectField
          label="Mode de réponse"
          {...register("responseMode")}
          error={errors.responseMode?.message}
          options={[
            { value: "VOICE_SHORT", label: "Voix courte" },
            { value: "EXPLANATION", label: "Explication détaillée" },
            { value: "TECHNICAL", label: "Technique" },
          ]}
        />

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            {...register("saveHistory")}
            className="h-4 w-4 rounded border-neutral-300 text-brand-500"
          />
          <span>Sauvegarder mon historique de conversation</span>
        </label>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-brand-600 disabled:opacity-60"
          >
            {isSubmitting ? "Enregistrement…" : "Enregistrer"}
          </button>
          {status === "saved" && (
            <span className="text-sm text-emerald-600">
              Préférences mises à jour.
            </span>
          )}
          {status === "error" && (
            <span className="text-sm text-red-600">Erreur, réessaie.</span>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-red-700">Zone sensible</h2>
        <p className="mt-1 text-sm text-neutral-600">
          Supprimer toutes les conversations sauvegardées.
        </p>
        <button
          type="button"
          onClick={onDeleteHistory}
          disabled={deleting}
          className="mt-3 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 disabled:opacity-60"
        >
          {deleting ? "Suppression…" : "Supprimer mon historique"}
        </button>
        {deleteMsg && (
          <p className="mt-2 text-sm text-neutral-700">{deleteMsg}</p>
        )}
      </div>
    </div>
  );
}
