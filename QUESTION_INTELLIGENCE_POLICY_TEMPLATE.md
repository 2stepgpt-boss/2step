# Question Intelligence Governance Policy

## Purpose

This policy governs public question answers, anonymous interaction analytics, knowledge gaps and visitor feedback in ANSWER-FIRST.

## Decisions required before production activation

| Decision | Approved value | Accountable owner | Review date |
|---|---|---|---|
| Analytics-event retention period | Pending | Pending | Pending |
| Resolved knowledge-gap retention period | Pending | Pending | Pending |
| Privacy and data-access request contact | Pending | Pending | Pending |
| Public-answer approval roles | Pending | Pending | Pending |
| Knowledge-review owner | Pending | Pending | Pending |
| Retention-job schedule | Pending | Pending | Pending |

## Recommended baseline

- Retain anonymous question events, answer metrics and conversions for 12 months.
- Retain resolved or ignored knowledge gaps for 12 months, then remove them with `prune_question_intelligence_data(365, 365)`.
- Limit publishing, featuring, archiving and restoring public answers to administrators and reviewers.
- Give editors draft capability only.
- Review public answers at least annually, or sooner when source material changes.
- Treat personal, employee, applicant, client, health, disciplinary, legal and commercial detail as unsuitable for the public question pad.

## Privacy requests

The designated privacy contact must acknowledge a request, assess whether data is held in enquiries or knowledge gaps, and coordinate deletion or access in accordance with the organisation's applicable legal obligations. Anonymous analytics do not intentionally contain visitor identity.

## Publication control

An answer may appear in the gallery only when it has an approved linked knowledge record, reviewed preview, approved owner and current review date. Withdrawn, expired, non-public and overdue records are excluded automatically.

## Incident response

Review unexpected rate-limit activity, spikes in not-helpful feedback or sudden changes in answer failures. Hide affected questions when answer quality or source validity is uncertain, then restore only after review.
