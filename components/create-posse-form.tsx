"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import ErrorText from "@/components/error-text";
import { DraftGroup, NEON_COLORS, type NeonColor } from "@/server/models/inputs";
import { api } from "@/utils/trpc/api";

const VISIBILITY = {
  private: { label: "Private", hint: "Friends join with a code" },
  public: { label: "Public", hint: "Anyone can join" },
};

/** Builds a posse's neon sign. `mug` is the drawing on it. */
export default function CreatePosseForm({ mug }: { mug: React.ReactNode }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<NeonColor>("pink");
  const [visibility, setVisibility] = useState<keyof typeof VISIBILITY>("private");
  const [error, setError] = useState<string | null>(null);
  const utils = api.useUtils();
  const createGroup = api.groups.createGroup.useMutation({
    onSuccess: () => utils.groups.invalidate(),
  });
  const posse = createGroup.data;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createGroup.isPending) return;
    const parsed = DraftGroup.safeParse({
      name,
      isPublic: visibility === "public",
      neonColor: color,
    });
    setError(parsed.error?.issues[0].message ?? null);
    if (parsed.success) createGroup.mutate(parsed.data);
  }

  return (
    <div className="sign-builder" data-neon={color}>
      <h1 className="sign-title">{posse ? "Your posse is open" : "Create a posse"}</h1>
      <div className="neon-sign" aria-hidden="true">
        {mug}
        <span className={name.trim() ? "neon-text" : "neon-text neon-off"}>
          {posse?.name ?? (name.trim() || "Your posse")}
        </span>
      </div>
      {posse ? (
        <Created joinCode={posse.joinCode} name={posse.name} />
      ) : (
        <form onSubmit={onSubmit} noValidate className="sign-form">
          <label className="block text-lg">
            Posse name
            <input
              className="pixel-input"
              name="name"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              maxLength={50}
              autoComplete="off"
            />
          </label>
          <fieldset>
            <legend className="text-lg">Who can join</legend>
            <div className="neon-options">
              {(["private", "public"] as const).map((value) => (
                <label key={value} className="neon-option">
                  <input
                    type="radio"
                    name="visibility"
                    className="sr-only"
                    checked={visibility === value}
                    onChange={() => setVisibility(value)}
                  />
                  <span className="text-xl">{VISIBILITY[value].label}</span>
                  <span className="text-base">{VISIBILITY[value].hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-lg">Sign color</legend>
            <div className="neon-colors">
              {NEON_COLORS.map((value) => (
                <label key={value} className="neon-color" data-neon={value}>
                  <input
                    type="radio"
                    name="color"
                    className="sr-only"
                    aria-label={value[0].toUpperCase() + value.slice(1)}
                    checked={color === value}
                    onChange={() => setColor(value)}
                  />
                </label>
              ))}
            </div>
          </fieldset>
          <ErrorText message={error ?? createGroup.error?.message} />
          <button
            type="submit"
            disabled={createGroup.isPending}
            className="pixel-button pixel-button-primary"
          >
            Create posse
          </button>
        </form>
      )}
    </div>
  );
}

function Created({ name, joinCode }: { name: string; joinCode: string | null }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  async function copy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="sign-form text-center">
      <p role="status" className="text-xl">
        {joinCode
          ? `${name} is private. Share this code with your friends.`
          : `${name} is public, so there's no code to share.`}
      </p>
      {joinCode && (
        <>
          <p className="join-code numeric">{joinCode}</p>
          <button
            type="button"
            className="pixel-button pixel-button-primary"
            onClick={() => copy(joinCode)}
          >
            {copied === "yes" ? "Code copied" : "Copy code"}
          </button>
          <p role="status" className="sr-only">
            {copied === "yes" && "Code copied"}
          </p>
          <ErrorText
            message={copied === "failed" ? "Couldn't copy. Select the code instead." : null}
          />
        </>
      )}
      <Link href="/" className="pixel-button pixel-button-secondary">
        Back to the table
      </Link>
    </div>
  );
}
