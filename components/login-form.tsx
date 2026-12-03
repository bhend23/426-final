"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import ErrorText from "@/components/error-text";
import { zoomToTable } from "@/components/pixel/zoom-to-table";
import { LoginForm as LoginModel, SignupForm } from "@/server/models/inputs";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { api } from "@/utils/trpc/api";

type Result = { error: string } | "signed-in" | "confirm-email";

export default function LoginForm() {
  const supabase = createSupabaseComponentClient();
  const router = useRouter();
  const apiUtils = api.useUtils();
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<"signed-in" | "confirm-email" | null>(null);

  async function logIn(form: FormData): Promise<Result> {
    const parsed = LoginModel.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    return error ? { error: error.message } : "signed-in";
  }

  async function signUp(form: FormData): Promise<Result> {
    const parsed = SignupForm.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const { username, email, password } = parsed.data;
    const available = await apiUtils.profiles.isUsernameAvailable.fetch(
      { username },
      { staleTime: 0 },
    );
    if (!available) return { error: "That username is taken" };

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } }, // read by the profile trigger
    });
    if (error) return { error: error.message };
    return data.session ? "signed-in" : "confirm-email";
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setPending(true);
    try {
      const result = await (isSignup ? signUp(form) : logIn(form));
      if (typeof result === "string") {
        setDone(result);
        if (result === "signed-in") {
          await zoomToTable();
          router.push("/");
        }
      } else setError(result.error);
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  if (done === "confirm-email") {
    return (
      <p role="status" className="on-scene text-center text-2xl">
        Check your email to confirm your account.
      </p>
    );
  }

  return (
    <>
      {/* data-signed-in hides the title and form and makes the crowd jump */}
      <p role="status" className="sr-only" data-signed-in={done ?? undefined}>
        {done && "You're logged in."}
      </p>
      {/* method="post" keeps passwords out of the URL if submitted before hydration */}
      <form method="post" onSubmit={onSubmit} noValidate className="space-y-5">
        {isSignup && (
          <Field label="Username" name="username" autoComplete="username" />
        )}
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <Field
          // Remount so a password typed for one mode isn't reused in the other
          key={isSignup ? "new" : "current"}
          label="Password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
        />
        <ErrorText message={error} />
        <div className="space-y-4 pt-2">
          <button
            type="submit"
            disabled={pending}
            className="pixel-button pixel-button-primary"
          >
            {isSignup ? "Create account" : "Log in"}
          </button>
          <button
            type="button"
            disabled={pending}
            className="pixel-button pixel-button-secondary"
            onClick={() => {
              setIsSignup(!isSignup);
              setError(null);
            }}
          >
            {isSignup ? "Back to log in" : "Sign up"}
          </button>
        </div>
      </form>
    </>
  );
}

function Field({
  label,
  ...input
}: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block text-lg">
      <span className="on-scene">{label}</span>
      <input className="pixel-input" {...input} />
    </label>
  );
}
