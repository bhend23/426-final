import type { Metadata } from "next";
import SignScreen, { TitleSign } from "@/components/sign-screen";
import YourPosses from "@/components/your-posses";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Your posses" };

export default async function YourPossesPage() {
  await requireUser();
  return (
    <SignScreen>
      <div className="sign-builder" data-neon="blue">
        <TitleSign>Your posses</TitleSign>
        <YourPosses />
      </div>
    </SignScreen>
  );
}
