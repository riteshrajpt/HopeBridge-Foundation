import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.log(
      "Supabase env vars missing. Run the SQL files in supabase/migrations/ and supabase/seed.sql inside the Supabase SQL Editor."
    );
    return;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: existingCauses } = await supabase.from("causes").select("id").limit(1);
  if (existingCauses && existingCauses.length > 0) {
    console.log("Database already seeded. No changes made.");
    return;
  }

  const seedSqlPath = path.join(process.cwd(), "supabase", "seed.sql");
  console.log(
    `To apply seed data cleanly, execute ${seedSqlPath} in your Supabase SQL Editor or psql.`
  );
  console.log("Seed SQL length:", fs.readFileSync(seedSqlPath, "utf8").length, "bytes");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
