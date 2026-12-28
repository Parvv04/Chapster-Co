# Chapster & Co.

Chapster & Co. is a TanStack Start app hosted on Netlify. It stores survey responses in PostgreSQL through Neon’s serverless driver; the database connection is server-only.

## Set up PostgreSQL

1. Create a Neon PostgreSQL project and open its **Connect** dialog. Copy both the **pooled** connection string (its host ends in `-pooler`) and the **direct** connection string. Use the same database and role for both.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL` to the pooled string and `DATABASE_URL_DIRECT` to the direct string. Also set `RESPONSES_PASSWORD` and `RESPONSES_SESSION_SECRET`.
3. Keep the existing owner password (at least 12 characters). Generate the session secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Sessions must be unlocked again after the host changes.
4. Install dependencies with `npm install` (or `bun install` if Bun is available), then initialize the database with `npm run db:setup`. Setup uses the direct URL for database roles and migrations; the app and CSV importer use the pooled URL.

The database bootstrap creates the roles required by the existing PostgreSQL migrations. The migration command applies the schema and aggregate/rate-limit functions.

## Move existing responses

Before replacing the currently hosted app, unlock its responses page and download the CSV export. Keep the CSV private; it contains phone numbers. After setting `DATABASE_URL` and running `npm run db:setup`, import it with:

```sh
npm run db:import -- path/to/responses.csv
```

The import preserves response IDs and timestamps and skips rows already present, so it can be safely rerun.

## Deploy to Netlify

The Netlify Vite plugin and [netlify.toml](./netlify.toml) configure the server functions and client output. In Netlify’s environment variables, set:

- `DATABASE_URL` to the Neon connection string
- `RESPONSES_PASSWORD` to the owner password
- `RESPONSES_SESSION_SECRET` to a random secret of at least 32 characters

Do not add `DATABASE_URL_DIRECT` to Netlify; it is only needed on your computer to initialize the schema. Then deploy the site. No Supabase credentials or Lovable services are used by the app.
