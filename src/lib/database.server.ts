import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | undefined;

export function getDatabase() {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) {
    throw new Error(
      "Missing DATABASE_URL. Configure PostgreSQL in your local env or Netlify settings.",
    );
  }
  client ??= neon(connectionString);
  return client;
}

export async function query<T extends Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...parameters: unknown[]
): Promise<T[]> {
  const rows = await getDatabase()(strings, ...parameters);
  return rows as T[];
}
