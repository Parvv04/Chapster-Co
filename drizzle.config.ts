import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env["DATABASE_URL_DIRECT"];

if (!databaseUrl) {
  throw new Error(
    "Missing DATABASE_URL_DIRECT. Set it to the direct PostgreSQL connection string for migrations.",
  );
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./drizzle/schema.ts",
  out: "./drizzle/migrations",
  dbCredentials: {
    url: databaseUrl,
  },
});
