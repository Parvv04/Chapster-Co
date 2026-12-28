import { createHash, timingSafeEqual } from "node:crypto";
import { getRequestHeader, setResponseHeader, useSession } from "@tanstack/react-start/server";

import { query } from "./database.server";
import { summarySchema, csvCell } from "./responses";

type SummaryRow = { summary: unknown };
type CountRow = { count: number | string };
type ResponseRow = {
  id: string;
  created_at: Date | string;
  books_last_3_months: string | null;
  sources: string[];
  genres: string[];
  wanted_titles: string | null;
  fee_two_weeks: number | null;
  deposit_ok: number | null;
  would_pick_up: string | null;
  phone: string | null;
  agreed_to_terms: boolean;
  flagged_as_bot: boolean;
};

function passwordHash(value: string) {
  return createHash("sha256").update(value).digest();
}

function expectedHash() {
  const password = process.env["RESPONSES_PASSWORD"];
  return password && password.length >= 12 ? passwordHash(password) : null;
}

function session() {
  const secret = process.env["RESPONSES_SESSION_SECRET"];
  if (!secret || secret.length < 32) throw new Error("Private page is not configured");
  // TanStack's request-scoped server API is not a React hook.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useSession<{ passwordHash?: string }>({
    password: secret,
    name: "shelfmates-owner-v1",
    maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" },
  });
}

export async function ownerAccess() {
  setResponseHeader("Cache-Control", "private, no-store");
  const expected = expectedHash();
  if (!expected || !process.env["RESPONSES_SESSION_SECRET"]) return false;
  const current = await session();
  const actual = current.data.passwordHash;
  return Boolean(
    actual &&
    /^[a-f0-9]{64}$/i.test(actual) &&
    timingSafeEqual(Buffer.from(actual, "hex"), expected),
  );
}

export async function unlockResponses(password: string) {
  setResponseHeader("Cache-Control", "private, no-store");
  const expected = expectedHash();
  if (!expected)
    return { ok: false, message: "The owner password needs to be set (at least 12 characters)." };

  const address =
    getRequestHeader("x-nf-client-connection-ip") ?? getRequestHeader("cf-connecting-ip") ?? "none";
  const keys = [`owner:${address}`, "owner:global"];
  for (const [index, key] of keys.entries()) {
    const [attempt] = await query<{ allowed: boolean }>`
      SELECT public.take_response_access_attempt(
        ${key},
        ${index === 0 ? 30 : 3000},
        ${index === 0 ? "15 minutes" : "1 hour"}::interval
      ) AS allowed
    `;
    if (attempt?.allowed !== true)
      return { ok: false, message: "Too many attempts. Please try again later." };
  }

  if (!timingSafeEqual(passwordHash(password), expected))
    return { ok: false, message: "That password isn't right. Please try again." };

  await query`DELETE FROM public.response_access_attempts WHERE key = ${keys[0]}`;
  await query`SELECT public.return_response_access_attempt(${keys[1]})`;
  const current = await session();
  await current.update({ passwordHash: expected.toString("hex") });
  return { ok: true, message: "" };
}

export async function lockResponses() {
  const current = await session();
  await current.clear();
  setResponseHeader("Cache-Control", "private, no-store");
  return { ok: true };
}

export async function readSummary() {
  const [row] = await query<SummaryRow>`SELECT public.survey_summary() AS summary`;
  if (!row) throw new Error("Couldn't load the community totals");
  return summarySchema.parse(row.summary);
}

async function requireOwner() {
  if (!(await ownerAccess())) throw new Error("Please unlock the private page first");
}

export async function readResponses(page: number) {
  if (!(await ownerAccess())) return { unlocked: false as const };

  const offset = (page - 1) * 25;
  const [[countRow], rows] = await Promise.all([
    query<CountRow>`SELECT count(*)::int AS count FROM public.survey_responses`,
    query<ResponseRow>`
      SELECT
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
      FROM public.survey_responses
      ORDER BY created_at DESC, id
      LIMIT 25 OFFSET ${offset}
    `,
  ]);
  return {
    unlocked: true as const,
    rows,
    count: Number(countRow?.count ?? 0),
    summary: await readSummary(),
  };
}

export async function exportResponses(cursor?: string) {
  await requireOwner();
  const rows = cursor
    ? await query<ResponseRow>`
        SELECT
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
        FROM public.survey_responses
        WHERE id > ${cursor}::uuid
        ORDER BY id
        LIMIT 500
      `
    : await query<ResponseRow>`
        SELECT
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
        FROM public.survey_responses
        ORDER BY id
        LIMIT 500
      `;

  const headers = [
    "Response ID",
    "Received (UTC)",
    "Books in 3 months",
    "Book sources",
    "Genres",
    "Titles or authors",
    "2-week fee (INR)",
    "Deposit (INR)",
    "Pickup",
    "Phone",
    "Consent",
    "Flagged as bot",
  ];
  const lines = cursor ? [] : [headers.map(csvCell).join(",")];
  for (const row of rows)
    lines.push(
      [
        row.id,
        row.created_at,
        row.books_last_3_months,
        row.sources,
        row.genres,
        row.wanted_titles,
        row.fee_two_weeks,
        row.deposit_ok,
        row.would_pick_up,
        row.phone,
        row.agreed_to_terms,
        row.flagged_as_bot,
      ]
        .map(csvCell)
        .join(","),
    );
  return { csv: lines.join("\r\n"), cursor: rows.length ? rows[rows.length - 1]!.id : null };
}
