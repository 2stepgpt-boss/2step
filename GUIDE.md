# ANSWER-FIRST — Installation Guide

**Reference installation:** Mavuka People Advisory
**Template status:** Default Installation V1 in active refinement
**Stack:** Astro, React, TypeScript, Tailwind CSS, Supabase, optional Groq, Vercel

## Product model

ANSWER-FIRST is a reusable intelligent business website. Each customer receives an independent repository, Supabase project, Vercel deployment, knowledge library, Storage bucket and credentials. The shared template supplies the interaction model; the customer owns its brand, services, approved information, media and contact routes.

The visitor journey is:

`Select a service or ask a question → receive a grounded answer → view approved resources → take a practical next step`

## Current public experience

### Desktop application frame

The public application frame fills the browser viewport. It does not stretch the browser page. Home, Quick Info, Articles, Contact and Answer views scroll inside their own content area when content exceeds the available height. Mobile keeps normal document scrolling for usability on smaller screens.

### Home

Home is the question pad. It has:

- a direct question input;
- six installation-configured service selectors;
- four focused question cards per selected service;
- three decision cards: **Why [Business]**, **Expected outcome**, **Take action**;
- a compact lower service selector for switching services;
- card-specific approved resource badges where resources exist.

The current Mavuka example uses these six services:

1. Fractional HC Leadership
2. People & Culture Transformation
3. HR Function Optimisation
4. Organisational Design & Operating Model
5. Recruitment Services
6. HR Practice Management Setup

The six labels and their four cards are installation configuration. They are the single source for both the visitor interface and the dashboard resource-attachment selector.

### Quick Info & Action

Quick Info is a shared-answer entry point, not a separate chatbot. It provides inline question inputs for:

- Products
- How We Work
- Results & Case Studies

The action column provides Book a Demo, Request a Quote, Call Now and WhatsApp. Availability is handled as part of booking. Quotes follow a discovery conversation so the business can scope the request properly.

### Articles

Articles appear inside the public application frame as visual article cards. The articles area hides the main ask bar and service selectors. Each card provides:

- category and title;
- a Read article route to its crawlable SEO page;
- an **Ask about this article** prompt that opens the shared answer workspace.

### Contact

Contact hides the main ask bar and service selectors. It contains a consultation form with Name, Email and message fields. The bottom action row offers both **Request a consultation** and **Speak to a human** via WhatsApp.

### Answer workspace

Every question, card and prompt enters one shared answer workspace. It contains a title, summary, approved resources, key points, key insight, helpfulness feedback, refinement, follow-up, copy and a human-contact action. Long answers scroll inside the workspace; the outer frame remains inside the viewport.

## Knowledge and answer controls

Answers are scoped to the active `INSTALLATION_ID`. Public retrieval uses only knowledge records that are approved, public, effective and unexpired.

Supabase full-text retrieval locates source records. If `GROQ_API_KEY` is configured, Groq creates a concise response using the retrieved sources only. It must not invent facts, clients, pricing, credentials, dates, availability or contact details. Unsupported questions are recorded as knowledge gaps and the visitor is directed to a human.

## Resources

Resources are connected to the 24 visible question cards: four cards across each of the six configured services. In the dashboard, administrators select the card and explicit resource format before adding a resource.

Supported formats:

- PDF
- DOCX document
- video
- audio
- image
- checklist
- comparison
- external link

Uploaded assets are stored in the private `knowledge-media` Supabase Storage bucket. The answer API generates temporary signed URLs for approved visitor resources. Resource format badges appear only where a real linked resource exists.

## Admin dashboard

The reusable `/admin` route is installation-scoped. Its current V1 includes:

- administrator access and sign-out to the public home page;
- overview metrics for knowledge gaps, published knowledge and media;
- a Knowledge Gaps inbox for unanswered questions;
- publishing a knowledge answer and resolving a linked gap;
- media upload/linking to one of the current 24 question cards;
- format selection and Supabase Storage upload;
- article draft creation.

See `ADMIN_DASHBOARD_FEATURES.md` for completed items and next phases. See `ADMIN_DASHBOARD_SETUP.md` for deployment configuration.

## Required environment variables

```env
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<server-only-secret>
INSTALLATION_ID=<installation-uuid>
GROQ_API_KEY=<optional-server-only-key>
ADMIN_ALLOWED_EMAILS=owner@business.com,editor@business.com
```

Never expose the service-role or Groq keys to browser code or commit them to Git.

## Database migrations

Apply all migrations for every new customer project:

```powershell
npx supabase@latest db push --remote
```

The current migration sequence includes core knowledge, enhanced answer fields, approved resources, feedback, the admin dashboard and the DOCX `document` resource format.

## New customer installation

1. Clone the tested template into a separate customer repository.
2. Create a separate Supabase project and Vercel project.
3. Configure environment variables and apply all migrations.
4. Replace brand, logo, hero copy, navigation, services, four-card question sets and contact destinations.
5. Load and approve the customer's knowledge, articles and resources.
6. Create dashboard administrators and configure Supabase Auth redirect URLs.
7. Test answer grounding, resource links, contact actions, responsive layout and dashboard workflows.
8. Deploy the independent customer installation.

## Repository map

```text
src/components/QuestionPad.tsx        Public app, service cards and answer workspace
src/components/ArticleCards.tsx       In-app article-card presentation
src/components/ContactForm.tsx        Consultation and human-contact form actions
src/components/AdminDashboard.tsx     Installation-scoped content dashboard
src/installations/mavuka/             Mavuka configuration and knowledge reference files
src/pages/api/answer.ts               Retrieval, grounded answer and resource signing
src/pages/api/admin/                  Dashboard APIs
supabase/migrations/                  Independent customer schema migrations
ADMIN_DASHBOARD_FEATURES.md            Dashboard roadmap and completed V1 items
ADMIN_DASHBOARD_SETUP.md               Admin deployment setup
```
