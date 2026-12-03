import type { Metadata } from "next";
import CreatePosseForm from "@/components/create-posse-form";
import { NeonMug } from "@/components/pixel/neon-sign";
import SignScreen from "@/components/sign-screen";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Create a posse" };

export default async function CreatePossePage() {
  await requireUser();
  return (
    <SignScreen>
      <CreatePosseForm mug={<NeonMug className="sign-mug" />} />
    </SignScreen>
  );
}
