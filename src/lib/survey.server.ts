import { query } from "./database.server";
import type { SurveyInput } from "./survey";

export async function saveSurveyResponse(data: SurveyInput): Promise<{ ok: boolean }> {
  const id = crypto.randomUUID();
  const isBot = data.trap.length > 0;

  await query`
    INSERT INTO public.survey_responses (
      id,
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
    ) VALUES (
      ${id},
      ${data.booksLast3Months},
      ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(data.sources)}::jsonb)),
      ARRAY(SELECT jsonb_array_elements_text(${JSON.stringify(data.genres)}::jsonb)),
      ${data.wantedTitles === "" ? null : data.wantedTitles},
      ${data.feeTwoWeeks},
      ${data.depositOk},
      ${data.wouldPickUp},
      ${data.phone === "" ? null : data.phone},
      ${data.agreed},
      ${isBot}
    )
  `;
  if (isBot) return { ok: true };

  return { ok: true };
}
