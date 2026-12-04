import type { Metadata } from "next";
import BackToLogin from "@/components/back-to-login";
import PosseTable, { Beer, Bottles, Cards, Wallet } from "@/components/pixel/posse-table";
import TableButtons from "@/components/table-buttons";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  await requireUser();
  return (
    <main className="table-screen">
      <h1 className="sr-only">POSSE</h1>
      <div className="table-scene">
        <PosseTable />
        <TableButtons beer={<Beer />} bottles={<Bottles />} cards={<Cards />} wallet={<Wallet />} />
      </div>
      <BackToLogin />
    </main>
  );
}
