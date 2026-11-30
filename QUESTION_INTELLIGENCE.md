# Question Intelligence

## Purpose

Question Intelligence makes ANSWER-FIRST improve from real visitor demand without allowing unapproved information to become public. It connects approved business knowledge, repeated visitor interests, helpfulness feedback and the homepage question gallery.

The system is designed to answer known questions immediately from approved material, guide unknown questions into the knowledge-gap workflow, and show only reviewed questions in public discovery experiences.

## Visitor experience

The Home screen uses the expanding challenge-card design as its Question Intelligence showcase when no service is selected. It presents approved questions and concise answer previews, with curated fallback content when live gallery records are unavailable. When sufficient activity exists, eligible questions can be ranked using visitor activity.

Exploring a card opens the existing answer workspace. Selecting a service hides the showcase and returns the four service-specific questions with Evaluate, Trust and Act.

The gallery never displays unapproved questions, raw visitor text, invented popularity totals or star ratings. A card is labelled **Approved answer**, **Featured**, or **Most explored** only when its status and activity support that label.

## Information model

### Knowledge documents

`knowledge_documents` remains the source of truth for approved company information and answers. The answer service retrieves these records directly for recognised library questions, avoiding unnecessary language-model generation.

### Question Intelligence Library

`question_intelligence` contains the approved public question layer:

| Field | Meaning |
|---|---|
| Canonical question | The public wording displayed in the gallery |
| Linked document ID | The approved knowledge record that supplies the answer |
| Category | Service or business topic shown to visitors |
| Answer preview | Reviewed short answer shown on the gallery card |
| Approval status | Draft, under review, approved, or archived |
| Gallery status | Hidden, curated, or eligible for activity-led ranking |
| Display priority | Editorial ordering for curated questions |
| Last reviewed | Freshness and review control |

`question_intelligence_aliases` maps equivalent phrasings to the same canonical question. For example, “Do you offer fractional HR?” can resolve to “When is fractional Human Capital leadership appropriate?” without creating a duplicate popular-question count.

### Anonymous interaction events

`question_events` records only the approved question ID and a non-personal event type:

- asked
- answered
- opened
- helpful
- not helpful
- resource opened

It does not store visitor identity, IP address, session identifier or raw free-text question. Unsupported free-text demand remains in the separate, controlled `knowledge_gaps` inbox so the business can decide whether it should be turned into an approved public answer.

## Answer flow

```text
Visitor question or gallery card
        |
Canonical question or alias match?
        | yes                         | no
        v                             v
Approved linked document       Approved knowledge retrieval
        |                             |
        +---------- grounded answer --+
                       |
                 Record anonymous events
                       |
             Helpful feedback or resource use
```

If no approved knowledge supports the request, ANSWER-FIRST does not publish a response as reusable public content. It records a knowledge gap and guides the visitor to a suitable human next step.

## Ranking and publication rules

The public gallery ranks only approved records with a gallery status of `curated` or `eligible`.

- **Curated** questions appear first while traffic is new or sparse.
- **Eligible** questions can rise through activity in the latest 90-day period.
- Editorial priority breaks ties and lets the business keep strategically important questions visible.
- A question must have an approved answer preview and linked approved document before it can be displayed.

The current gallery intentionally shows labels rather than raw counts. This avoids displaying misleading popularity statistics on low-traffic installations.

## Administration workflow

When creating knowledge in the admin dashboard, an administrator can enter a canonical visitor question and choose **Feature this approved question in the public gallery**. Publishing then creates:

1. an approved knowledge document;
2. its Question Intelligence Library record;
3. an initial alias matching the canonical wording.

Additional phrasing variants can be managed in the Question Intelligence dashboard. It also flags likely duplicates. A reviewer may deliberately merge a duplicate into the retained canonical question: aliases, anonymous activity, attributed feedback and conversion history move to the retained question and the duplicate is archived. This action is confirmation-gated and should be used only after human review.

Knowledge gaps should be reviewed for repeated, non-sensitive demand. Once an answer is verified, an administrator creates an approved knowledge item, adds the canonical question, verifies its answer preview and optionally features it in the gallery.

## Database and deployment

Migration `0007_question_intelligence.sql` creates the library, aliases, anonymous event store, indexes and the ranked public-gallery function.

Apply migrations before using the administration controls:

```bash
npx supabase@latest db push --remote
```

The public gallery endpoint is `/api/question-gallery`. It safely returns an empty list until the migration and approved library records are available; the homepage then retains curated fallback questions.

## Success measures

For the implementation checklist, controlled live-question scenarios, article workflow and evidence register, see [DASHBOARD_COMPLETION_AND_LIVE_TEST_PLAN.md](DASHBOARD_COMPLETION_AND_LIVE_TEST_PLAN.md).

The system should be evaluated by useful visitor outcomes rather than raw question volume:

- share of questions answered with approved knowledge;
- helpful versus not-helpful response feedback;
- resource opens following an answer;
- conversion from a question to a consultation or contact action;
- repeat knowledge gaps that identify content, service or commercial-information opportunities;
- review freshness of public library questions.

## Implementation status

### Visual library work in progress

The Question Intelligence tab now opens a Question & Answer Manager. It combines configured service-card questions, canonical library questions, questions attached to knowledge documents, question-bank entries and identifiable demonstration search examples. Demo examples are labelled; search examples are not necessarily exact-match answers. Other knowledge documents are not automatically treated as questions. Questions without an exact linked record are identified. For linked documents, reviewers can edit the direct answer title, summary, key points, insight and underlying content. Saving requires migration `0013_answer_manager.sql`, records the previous document in a private revision table and checks for concurrent edits. Saving an approved public document can affect live answers immediately and can affect other questions sharing it. It is not a draft workflow, and the revision table does not yet have a restore interface. The gallery preview is a separate field and is not automatically rewritten by answer edits.

Existing review and reporting controls remain below the manager. Migration 0012 provides the separate ranking endpoint. Live answer testing, guided draft publication and full document revision restore remain future work. Direct exact matches use approved fields; broader retrieval may generate wording. No mockup data has been imported. Test permissions and end-to-end answer behaviour after applying the migration before relying on the manager in production.

Canonical question controls for aliases, approval, gallery status, priority, review date and question-version restore are in the selected-question inspector. Cross-question duplicate and alert queues remain below the library, alongside knowledge-gap, publishing and resource tools. Question version history does not restore knowledge-answer revisions.

The first production controls are implemented in migrations `0007` through `0011` and the existing Admin dashboard:

- approved canonical questions, aliases, public-gallery status and editorial priority;
- direct approved-answer resolution, anonymous event tracking and a five-unique-visitor threshold before an eligible question is labelled **Most explored**;
- anonymous rate limiting, redaction of emails, phone numbers and obvious sensitive identifiers before unsupported questions enter the knowledge-gap inbox;
- answer latency, grounded/not-found/failure telemetry and helpfulness events;
- a Question Intelligence dashboard section for category, status, priority, named ownership, review date, alias management, human-reviewed duplicate suggestions, anomaly visibility and latest-version restore. Newly published library questions automatically assign the publishing administrator as owner and schedule a one-year review;
- audit records for reviewed library changes; and
- answer-version snapshots with a database restore function, plus automatic gallery exclusion when the linked knowledge record is no longer public, approved, current or reviewed;
- a public not-helpful reason picker for missing information, unclear answers, wrong matching or the need for human advice, plus a confidentiality reminder beside the question input; and
- 30-day and 90-day reporting metrics for questions, feedback, answer coverage, latency, conversions and open gaps; and
- question attribution for calls, WhatsApp, meetings, demos, resource opens and submitted contact forms.
- a review queue that automatically opens an owner-facing alert after three attributed not-helpful responses in 30 days, or ten rate-limited requests in 24 hours; alerts can be acknowledged or resolved in the dashboard; and
- a confirmation-gated duplicate merge workflow that transfers aliases, anonymous metrics, feedback and conversion attribution, then archives the duplicate.

Apply migrations `0008_question_intelligence_operations.sql`, `0009_question_intelligence_lifecycle.sql`, `0010_question_attributed_enquiries.sql` and `0011_question_intelligence_alerts_and_merges.sql` after `0007` before using these controls. The Mavuka production database has applied migrations `0007` through `0011` (confirmed 20 November 2026). The retention function is intentionally not automatic: schedule `select prune_question_intelligence_data();` through the organisation's approved database-job mechanism after agreeing the retention periods.

Use [QUESTION_INTELLIGENCE_POLICY_TEMPLATE.md](QUESTION_INTELLIGENCE_POLICY_TEMPLATE.md) to record those governance decisions before enabling automated retention in production.

## Operating decisions that remain

The product controls are implemented. The following are business-owned decisions rather than changes that should be silently automated in production:

1. Choose the approved scheduler and retention periods, then schedule `select prune_question_intelligence_data();` using the organisation's database-job mechanism. The policy template records the decision and supports privacy/data-access handling.
2. Review and publish only approved gallery-linked articles, guides, PDFs and thought leadership. Existing resource attribution is already captured; a 3D book carousel remains a presentation option once sufficient approved material exists, not a substitute for content approval.
3. Turn repeated, non-sensitive knowledge gaps into article, guide or sales-enablement briefs only through human review. Nothing in Question Intelligence auto-publishes content.
4. Add service, organisation-stage, format, language or region filters only after approved content has reliable matching metadata; empty filters would create a misleading discovery experience.
