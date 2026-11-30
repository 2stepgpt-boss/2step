# ANSWER-FIRST / Mavuka: Development Summary

Last updated: 30 November 2026

## What we are building

ANSWER-FIRST is a question-led website for Mavuka People Advisory. Visitors can describe a business or people challenge in their own words, explore suggested questions, and find relevant information and ways to contact Mavuka. The goal is to connect each answer to approved business knowledge and to learn which information visitors need most.

## Visitor experience developed so far

- A homepage with a question input and six service selectors. Selecting a service reveals its existing questions and the supporting Evaluate, Trust and Act options.
- An expanding-card showcase on the homepage, powered by Question Intelligence. It displays approved questions and answer previews, with curated fallback content when live gallery records are unavailable. Exploring a card opens the existing answer experience.
- An answer flow that searches approved knowledge, offers related resources and asks whether an answer was helpful. Visitors can give a reason when it was not.
- Quick Info & Action, Articles and Contact areas, including contact and consultation options.
- A confidentiality reminder beside the question input.

## Question Intelligence: our special emphasis

Question Intelligence is the system for turning recurring visitor demand into useful, reviewed knowledge. It brings together the questions people ask, approved answers, feedback and follow-up actions. It is not an automatic publisher: people remain responsible for reviewing knowledge and deciding what appears publicly.

### How it works

1. A visitor asks a question or chooses one from the expanding homepage cards.
2. The system checks for an approved canonical question or an equivalent wording, called an alias. A recognised question can be answered using its linked approved knowledge document.
3. Other questions go through approved knowledge retrieval. An unsupported question can enter the private knowledge-gap workflow for review.
4. The system records interaction and feedback signals, helping the team identify demand, answer quality and useful next steps.
5. An administrator reviews knowledge gaps, prepares approved answers and decides whether to feature eligible questions in the homepage showcase.

### What has been developed

- A question library with canonical questions, aliases, categories, linked knowledge, answer previews, approval status, gallery status, priority and review dates.
- Curated and activity-informed discovery. Eligible questions need at least five distinct visitor hashes before receiving the **Most explored** label; raw popularity counts are not displayed on the cards.
- Admin controls inside the existing dashboard for question settings, aliases, review dates, duplicate suggestions, version history and confirmed restores. A reviewer can initiate a confirmed duplicate merge.
- Reporting infrastructure for 30-day and 90-day question activity, answer outcomes, feedback, conversions and other operational measures. The dashboard displays a subset of these metrics.
- Feedback reasons and dashboard alerts for repeated attributed not-helpful responses and elevated rate-limit activity. Alerts appear in the admin review queue; they are not email notifications.
- Attribution for actions including calls, WhatsApp, meetings, demos, resource opens and contact forms where a question can be matched.
- Controls including rate limiting, redaction of some sensitive identifiers in unsupported questions, access restrictions, audit records and version snapshots. These reduce risk but do not guarantee that all sensitive information is detected.

## Administration and content

The existing Admin dashboard includes an overview, knowledge-gap inbox, knowledge publishing, Question Intelligence, resources and article drafts. Administrators can turn a reviewed gap into a knowledge item and optionally feature its canonical question. Resources can be attached to configured service questions. The wider knowledge, resource and article management workflows still have planned improvements; see [ADMIN_DASHBOARD_FEATURES.md](ADMIN_DASHBOARD_FEATURES.md).

## Current deployment and outstanding work

- The user confirmed that Supabase migrations 0007 through 0011 ran successfully. The application changes in this workspace must also be deployed before they are available on the production website. A successful SQL run alone does not deploy the website.
- The retention function exists, but its schedule and retention periods still need an approved operating decision and configuration. See [QUESTION_INTELLIGENCE_POLICY_TEMPLATE.md](QUESTION_INTELLIGENCE_POLICY_TEMPLATE.md).
- Approved gallery content, resources and articles require ongoing human review. The proposed 3D book carousel remains a future presentation idea for approved resources.
- Live end-to-end behaviour, permissions, alert thresholds, attribution and restore/merge workflows should be verified in the deployed environment with representative data. A successful application build alone does not prove these production workflows.

For the detailed design, data model and operating rules, see [QUESTION_INTELLIGENCE.md](QUESTION_INTELLIGENCE.md).

For the remaining completion work and a step-by-step live testing workbook, see [DASHBOARD_COMPLETION_AND_LIVE_TEST_PLAN.md](DASHBOARD_COMPLETION_AND_LIVE_TEST_PLAN.md).

## Running locally

From the `2step-gpt` folder, start the development server with:

```powershell
npm run dev
```

Open the local address printed in the terminal, usually `http://localhost:4321`.
