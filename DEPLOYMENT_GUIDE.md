# Deployment handover: GitHub + Netlify

## Recommended site name

`blue-lily-listing-launch-studio`

## Step 1: Upload to GitHub

Upload all files and folders from the project package to a new GitHub repository. Do not upload an `.env` file or any API key.

## Step 2: Connect the repository to Netlify

From Netlify, import the GitHub repository as a new project. The included `netlify.toml` file supplies the required publish and function directory settings.

## Step 3: Check the public version before enabling AI

The deployed tool will immediately support:

- source-pack capture;
- verification tracking;
- prompt generation and copy/download;
- launch-plan tracking;
- lead CSV export;
- seller report generation and browser print-to-PDF;
- local browser data storage and JSON backup.

## Step 4: Turn on AI generation only when approved

Set the two secret environment variables in Netlify, not in GitHub:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`

After adding the variables, trigger a new deployment. The app's `/api/generate-plan` route then calls the Netlify serverless function.

## Step 5: Internal operating controls

Before distributing the tool across the office, confirm:

- approved agency and practitioner details for marketing CTAs;
- the office process for mandatory disclosure and public fact approval;
- the POPIA process for lead records and electronic direct marketing;
- whether agents may use the AI-generation option and what information may be inserted.

## Upgrading later

A later version can connect to an approved shared database, Google Drive filing structure, seller report PDF branding, user access control or a marketing-assets module. This version intentionally starts without cloud client-data storage.
