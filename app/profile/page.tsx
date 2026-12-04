import type { Metadata } from "next";
import ProfileTab from "@/components/profile-tab";
import SignScreen, { TitleSign } from "@/components/sign-screen";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Your tab" };

export default async function ProfilePage() {
  await requireUser();
  return (
    <SignScreen>
      <div className="sign-builder" data-neon="yellow">
        <TitleSign>Your tab</TitleSign>
        <ProfileTab />
      </div>
    </SignScreen>
  );
}
