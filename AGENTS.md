## Project rules

- Survey answers are written only from server code (`src/lib/survey.server.ts` via the `submitSurvey` server function); the table has no browser access. Why: visitors must never read or change other people's answers.
- The survey's validation lives in one shared schema (`src/lib/survey.ts`) used by both the form and the server function. Why: browser and server can't drift apart.

- Response data is checked against an encrypted owner session in every server read and export; a password change invalidates sessions. Why: a page gate alone cannot protect survey answers.
- Community graphs use database aggregates, and visitor results are withheld below the minimum group size. Why: totals must include all responses without disclosing individual answers.
