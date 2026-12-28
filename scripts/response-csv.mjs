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

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field === "") {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error("The responses CSV has an unterminated quoted field.");
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function unescapeSpreadsheetCell(value) {
  return value.replace(/^'(\s*[=+@-])/, "$1");
}

function parseBoolean(value, field) {
  if (value === "true" || value === "Yes") return true;
  if (value === "false" || value === "No") return false;
  throw new Error(`Invalid ${field} value in the responses CSV.`);
}

function parseInteger(value, field) {
  if (value === "") return null;
  if (!/^\d+$/.test(value)) throw new Error(`Invalid ${field} value in the responses CSV.`);
  return Number(value);
}

function parseDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid response timestamp in the CSV.");
  return date.toISOString();
}

export function parseResponseCsv(input) {
  const text = input.replace(/^\uFEFF/, "");
  const [headerRow, ...dataRows] = parseCsv(text);
  if (
    !headerRow ||
    headerRow.length !== headers.length ||
    headers.some((header, index) => headerRow[index] !== header)
  ) {
    throw new Error("The CSV must be exported from the Chapster & Co. responses page.");
  }

  return dataRows
    .filter((row) => row.some((value) => value !== ""))
    .map((row, index) => {
      if (row.length !== headers.length) {
        throw new Error(`CSV row ${index + 2} has an unexpected number of columns.`);
      }
      const [
        id,
        createdAt,
        books,
        sources,
        genres,
        wantedTitles,
        fee,
        deposit,
        pickup,
        phone,
        agreed,
        flagged,
      ] = row.map(unescapeSpreadsheetCell);
      if (!/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) {
        throw new Error(`Invalid response ID on CSV row ${index + 2}.`);
      }
      return {
        id,
        created_at: parseDate(createdAt),
        books_last_3_months: books || null,
        sources: sources ? sources.split("; ") : [],
        genres: genres ? genres.split("; ") : [],
        wanted_titles: wantedTitles || null,
        fee_two_weeks: parseInteger(fee, "fee"),
        deposit_ok: parseInteger(deposit, "deposit"),
        would_pick_up: pickup || null,
        phone: phone || null,
        agreed_to_terms: parseBoolean(agreed, "consent"),
        flagged_as_bot: parseBoolean(flagged, "bot flag"),
      };
    });
}
