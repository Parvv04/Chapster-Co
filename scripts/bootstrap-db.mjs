import postgres from "postgres";

const connectionString = process.env["DATABASE_URL_DIRECT"];
if (!connectionString) {
  throw new Error(
    "Missing DATABASE_URL_DIRECT. Set the direct PostgreSQL connection before setup.",
  );
}

const sql = postgres(connectionString, { max: 1, prepare: false });

try {
  for (const role of ["anon", "authenticated", "service_role"]) {
    await sql.unsafe(
      `DO $$ BEGIN CREATE ROLE ${role} NOLOGIN; EXCEPTION WHEN duplicate_object THEN NULL; END $$;`,
    );
  }
} finally {
  await sql.end();
}
