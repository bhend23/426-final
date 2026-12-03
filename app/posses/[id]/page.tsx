import type { Metadata } from "next";
import PosseGame from "@/components/game/posse-game";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Today's game" };

export default async function PossePage({ params }: PageProps<"/posses/[id]">) {
  await requireUser();
  const { id } = await params;
  return <PosseGame groupId={id} />;
}
