import type { Metadata } from "next";
import FindPosse from "@/components/find-posse";
import SignScreen, { TitleSign } from "@/components/sign-screen";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Find a posse" };

export default async function FindPossePage() {
  await requireUser();
  return (
    <SignScreen>
      <div className="sign-builder" data-neon="yellow">
        <TitleSign>Find a posse</TitleSign>
        <FindPosse />
      </div>
    </SignScreen>
  );
}
