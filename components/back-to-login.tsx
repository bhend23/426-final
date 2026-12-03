"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ErrorText from "@/components/error-text";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";

/** Signs out on this device and returns to the login page. */
export default function BackToLogin() {
  const supabase = createSupabaseComponentClient();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setError(null);
    setPending(true);
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      setError("Couldn't log you out. Try again.");
      setPending(false);
      return;
    }
    queryClient.clear(); // so the next person never sees this one's data
    router.replace("/login");
  }

  return (
    <div className="back-to-login">
      <button
        type="button"
        disabled={pending}
        onClick={onClick}
        className="pixel-button pixel-button-secondary"
      >
        Back to login
      </button>
      <ErrorText message={error} />
    </div>
  );
}
