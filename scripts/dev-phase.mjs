// Usage: npm run dev:phase -- <group id> <answering|voting|revealed>
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("dev:phase only runs against local Supabase");
}
const [gid, phase] = process.argv.slice(2);
const { error } = await createClient(url, process.env.SUPABASE_SECRET_KEY).rpc(
  "dev_set_phase",
  { gid, phase },
);
if (error) throw error;
console.log(`Round is now ${phase}`);
