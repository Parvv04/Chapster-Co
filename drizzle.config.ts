import { defineConfig } from "drizzle-kit";

// Only commands that connect to the database (such as `migrate`) need this. `generate` works from
// the schema files alone, and Netlify runs it without the direct connection string.
const databaseUrl = process.env["DATABASE_URL_DIRECT"];

export default defineConfig({
  dialect: "postgresql",
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  ...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {}),
});
