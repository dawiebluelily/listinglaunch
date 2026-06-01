# Blue Lily Listing Launch Studio

A private branded operating tool for Blue Lily Properties agents to convert a verified residential listing fact pack into a controlled launch workflow for the South African market.

## What is built into the tool

- Dashboard showing source-pack, verification and launch readiness.
- Source Pack capture form for property facts, mandate information, costs, documents, media and seller instructions.
- Verification Dashboard with missing-fact alerts, risky-claim scanner, source register and pre-publication checklist.
- Prompt Studio generating seven copy-ready campaign prompts from the captured facts.
- Optional AI generation through a secure Netlify serverless function.
- Fourteen-day Launch Plan tracker with evidence and notes fields.
- Lead Follow-up Log with CSV export and POPIA reminder.
- Weekly Seller Marketing Report generator with print/PDF output.
- JSON project backup/import and browser local saving.
- Official source section and downloadable Word operating manual.

## Important operating position

This app is a marketing workflow and drafting tool. It does not give legal, tax, valuation or compliance advice. Public-facing material should be approved only after the relevant property facts, costs, mandates, mandatory documents, advertising wording, direct-marketing controls and official-source checks are complete.

The tool deliberately does not store client data in an online database. Draft project information is saved in the browser using local storage. Agents should not capture identity documents, banking details, signatures or unnecessary personal data.

## Folder structure

```
blue-lily-listing-launch-studio/
├── public/
│   ├── index.html
│   ├── assets/
│   │   ├── app.js
│   │   ├── styles.css
│   │   ├── logo.svg
│   │   └── favicon.svg
│   └── resources/
│       └── Blue_Lily_SA_Listing_Marketing_Prompt_System_Clean_Arial.docx
├── netlify/functions/
│   └── generate-plan.mjs
├── netlify.toml
├── package.json
└── .gitignore
```

## Deploy through GitHub to Netlify

1. Create a new GitHub repository and upload the contents of this project folder to the repository root.
2. In Netlify, choose **Add new project** and then **Import an existing project**.
3. Select GitHub and choose the repository.
4. Netlify reads `netlify.toml`; the publish directory is already set to `public` and functions are set to `netlify/functions`.
5. Deploy the project.

The tool runs without an API key for forms, verification, prompt generation, launch tracking, lead logging and reports.

## Activate optional AI generation

The **Generate with AI** button is routed through a Netlify Function so that the API key is never placed in browser code.

In Netlify, open the project environment variable settings and add:

- `OPENAI_API_KEY` = your secret API key
- `OPENAI_MODEL` = the API model your organisation has approved for this tool

Then redeploy the site. Do not put secret keys into `app.js`, `index.html`, GitHub files or any public repository.

## Local testing

The static interface can be reviewed by opening `public/index.html` directly in a browser. To test the serverless AI route locally, use Netlify CLI with environment variables configured:

```bash
npm install
npm run dev
```

## Data and POPIA workflow notes

- Treat listing facts and marketing claims as draft information until checked.
- Record sources and access dates for location, cost and regulatory claims.
- Apply the approved POPIA process before direct marketing or storing lead data.
- Never paste unnecessary personal or confidential documents into the app or an AI prompt.

## Official sources referenced in the operating workflow

- Property Practitioners Act 22 of 2019 and PPRA mandatory disclosure resources.
- Information Regulator South Africa: Guidance Note on Direct Marketing under POPIA.
- Statistics South Africa: Census and small-area population estimate resources.
- SARS: current Transfer Duty rates and guidance.

## Version

Version 1.0 | Prepared for Blue Lily Properties | June 2026
