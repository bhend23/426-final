"use client";

import { useState, type FormEvent } from "react";
import ErrorText from "@/components/error-text";
import { LoginForm as LoginModel } from "@/server/models/inputs";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

export default function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);

    const parsed = LoginModel.safeParse(Object.fromEntries(form));
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    setPending(true);
    try {
      const supabase = createSupabaseComponentClient();
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) setError(error.message);
      else setLoggedIn(true); // TODO: go to the home page once it exists
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setPending(false);
  }

  if (loggedIn) return <p role="status">You&apos;re logged in.</p>;

  return (
    // method="post" keeps passwords out of the URL if submitted before hydration
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-3">
      <h1>Log in</h1>
      <label className="block">
        Email <input name="email" type="email" autoComplete="email" />
      </label>
      <label className="block">
        Password{" "}
        <input
          name="password"
          type="password"
          autoComplete="current-password"
        />
      </label>
      <ErrorText message={error} />
      <button type="submit" disabled={pending}>
        Log in
      </button>
    </form>
  );
}
