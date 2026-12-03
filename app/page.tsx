import type { Metadata } from "next";
import BackToLogin from "@/components/back-to-login";
import PosseTable, { Beer, Cards } from "@/components/pixel/posse-table";
import { requireUser } from "@/utils/supabase/auth";

export const metadata: Metadata = { title: "Home" };

export default async function HomePage() {
  await requireUser();
  return (
    <main className="table-screen">
      <h1 className="sr-only">POSSE</h1>
      <div className="table-scene">
        <PosseTable />
        {/* TODO: link these once their pages exist */}
        <div className="table-buttons">
          <button type="button" className="table-button">
            <span className="table-item"><Beer /></span>
            <span className="table-label">Find a posse</span>
          </button>
          <button type="button" className="table-button">
            <span className="table-item"><Cards /></span>
            <span className="table-label">Your posses</span>
          </button>
        </div>
      </div>
      <BackToLogin />
    </main>
  );
}
