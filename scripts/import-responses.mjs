import { readFile } from "node:fs/promises";
import { neon } from "@neondatabase/serverless";

import { parseResponseCsv } from "./response-csv.mjs";

const connectionString = process.env["DATABASE_URL"];
if (!connectionString) throw new Error("Missing DATABASE_URL.");

const csvPath = process.argv[2];
if (!csvPath) throw new Error("Usage: npm run db:import -- <responses.csv>");

const records = parseResponseCsv(await readFile(csvPath, "utf8"));
const db = neon(connectionString);
let imported = 0;
for (let offset = 0; offset < records.length; offset += 100) {
  const batch = records.slice(offset, offset + 100);
  const inserted = await db`
    INSERT INTO public.survey_responses (
      id,
      created_at,
      books_last_3_months,
      sources,
      genres,
      wanted_titles,
      fee_two_weeks,
      deposit_ok,
      would_pick_up,
      phone,
      agreed_to_terms,
      flagged_as_bot
    )
    SELECT
      rows.id::uuid,
      rows.created_at::timestamptz,
      rows.books_last_3_months,
      ARRAY(SELECT jsonb_array_elements_text(rows.sources)),
      ARRAY(SELECT jsonb_array_elements_text(rows.genres)),
      rows.wanted_titles,
      rows.fee_two_weeks,
      rows.deposit_ok,
      rows.would_pick_up,
      rows.phone,
      rows.agreed_to_terms,
      rows.flagged_as_bot
    FROM jsonb_to_recordset(${JSON.stringify(batch)}::jsonb) AS rows(
      id text,
      created_at text,
      books_last_3_months text,
      sources jsonb,
      genres jsonb,
      wanted_titles text,
      fee_two_weeks integer,
      deposit_ok integer,
      would_pick_up text,
      phone text,
      agreed_to_terms boolean,
      flagged_as_bot boolean
    )
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `;
  imported += inserted.length;
}

console.log(`Imported ${imported} of ${records.length} response rows.`);
