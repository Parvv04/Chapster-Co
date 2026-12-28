import assert from "node:assert/strict";
import test from "node:test";

import { parseResponseCsv } from "./response-csv.mjs";

const header =
  '"Response ID","Received (UTC)","Books in 3 months","Book sources","Genres","Titles or authors","2-week fee (INR)","Deposit (INR)","Pickup","Phone","Consent","Flagged as bot"';

test("parses exported rows with quoted text, multiline titles, and safe phone escaping", () => {
  const id = "de305d54-75b4-431b-adb2-eb6b9e546014";
  const csv = `${header}\r\n"${id}","2026-01-02T03:04:05.000Z","3_5","Buy online; Library","Fiction","A, ""quoted"" title\ncontinued",20,50,yes,"'+91 98765 43210",true,false\r\n`;

  assert.deepEqual(parseResponseCsv(csv), [
    {
      id,
      created_at: "2026-01-02T03:04:05.000Z",
      books_last_3_months: "3_5",
      sources: ["Buy online", "Library"],
      genres: ["Fiction"],
      wanted_titles: 'A, "quoted" title\ncontinued',
      fee_two_weeks: 20,
      deposit_ok: 50,
      would_pick_up: "yes",
      phone: "+91 98765 43210",
      agreed_to_terms: true,
      flagged_as_bot: false,
    },
  ]);
});

test("rejects malformed or unexpected CSV files", () => {
  assert.throws(() => parseResponseCsv("not the Chapster export"), /must be exported/);
  assert.throws(() => parseResponseCsv(`${header}\n"unterminated`), /unterminated quoted field/);
});
