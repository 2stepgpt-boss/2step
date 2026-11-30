# ANSWER-FIRST: Dashboard Completion and Live Testing Plan

**Project:** Mavuka People Advisory / ANSWER-FIRST

**Status:** Working plan — not yet signed off
**Updated:** 30 November 2026

## 1. The outcome we want

A visitor asks a real question. Mavuka receives an appropriate answer or a clear indication that the answer is not available. The team can find and qualify unanswered demand, review the supporting knowledge, write an exact answer where appropriate, and manage its publication. Related resources and articles can be created and reviewed. The dashboard reflects genuine activity and the team can explain what each number means.

This document is a completion checklist and a live-test workbook. An unchecked item is not evidence that a feature works. Record actual results below as testing proceeds.

## 2. Current position

| Area | What exists | What is still required or unverified |
|---|---|---|
| Visitor questions | Question input, service questions, approved-knowledge retrieval and answer display | Verify real outcomes, exact matching and fallback behaviour in the chosen environment. |
| Knowledge gaps | Unanswered demand can enter the gap inbox; review and ignore actions exist | Verify a genuinely unsupported query reaches the inbox and can be qualified and resolved. Search matching can make a supposedly unknown question return a result. |
| Question library | Manager combines canonical questions, service questions, question-bank records and identifiable demo search examples | Zero canonical records were observed locally on the last check; do not mistake demo or knowledge records for approved canonical questions. |
| Answer editing | Linked knowledge title, summary, key points, insight and content can be edited | Migration 0013 must exist in the target database. Test saving and revisions. Approved public records may change live immediately; there is no draft-publish workflow or revision-restore UI yet. |
| Question controls | Alias, status, gallery, priority, review date and question-version controls are available for canonical questions | Verify permissions, end-to-end effects and restore with safe test data. Question-version restore is not answer-revision restore. |
| Metrics | 30-day summary and ranking endpoints exist | Counts are based on specific recorded events; verify before/after values with a canonical match. They do not represent all questions or unique people. |
| Resources | Admin upload/link flow and visitor resource handling exist | Verify attachment, visibility, signed links and attribution using an approved test resource. |
| Articles | Admin saves drafts to `knowledge_articles`; public pages currently use a separate content source | Dashboard draft creation does **not** publish to the public articles page. Complete an approved publishing path before claiming this works. |
| Login | Local development has a preview shortcut; production uses email authentication | Test real production/staging sign-in, roles and session handling separately. Local preview does not prove security. |

User previously confirmed migrations 0007–0011. The ranking endpoint returned successfully in a local check, but migration 0012's deployment history should be verified. Migration 0013 has not been confirmed in this conversation. A running SQL query does not deploy app code; check both independently.

## 3. Test setup and baseline

**Preferred:** use a staging installation with its own database, admin users and clearly marked test content. Local development is suitable for initial checks, but may be connected to production data: confirm the configured project and installation before submitting or saving anything. Do not place secrets in this document.

Live submissions, feedback, resource opens and contact actions can create real analytics or enquiries. Do not contact a real recipient, send WhatsApp messages, place calls, make bookings or submit real customer details as a test without a controlled test destination. Use synthetic, non-sensitive content.

Record:

| Item | Value / evidence |
|---|---|
| Environment and URL | |
| Database project / installation (no keys) | |
| App version or commit | |
| Test date and tester | |
| SQL 0012 verified? | |
| SQL 0013 verified? | |
| Baseline canonical approved / under review | |
| Baseline 30-day asks / helpful / not helpful | |
| Baseline open gaps / conversions | |
| Existing test records and owner | |

**Evidence rule:** record the question, time, environment, result, expected and observed changes, plus a screenshot or record ID where useful. Do not record personal or sensitive data. Distinguish recorded test activity from actual customer demand; the current application does not provide a general analytics test-mode flag. Agree how test records will be identified and handled before any production test. Do not delete analytics or content without an approved, specific cleanup plan.

## 4. Completion checklist before live sign-off

- [ ] Verify migrations 0012 and 0013 and deploy the intended app version to the chosen environment.
- [ ] Confirm an authorised administrator and reviewer can access the dashboard; confirm unauthorised access is denied and editor permissions are appropriate.
- [ ] Review the imported/seeded knowledge. Clearly distinguish verified Mavuka content from demo examples. The existing `approved` database value alone is not proof that business content was independently verified.
- [ ] Establish at least one genuinely reviewed canonical question, approved public knowledge record, exact answer, owner and review date for testing. Keep it hidden unless approved for public discovery.
- [ ] Verify manager edits save to the intended single knowledge record and preserve a revision. Check shared-document consequences, conflict handling and the separate gallery preview.
- [ ] Provide or agree an audited way to restore a prior **answer** revision. The existing question-version restore does not do this.
- [ ] Complete a safe draft → review → publish process, including a non-public answer test, before presenting those controls as available.
- [ ] Verify dashboard counters, feedback, ranking, gap lifecycle, resource use and action attribution against recorded events.
- [ ] Complete the article publishing connection and review workflow, or explicitly keep article testing limited to drafts.
- [ ] Verify mobile and desktop usability, keyboard access, loading/error/empty states and production authentication.
- [ ] Resolve or triage existing TypeScript errors in `QuestionPad.tsx`; run build, type-check and relevant tests.
- [ ] Approve the retention policy, privacy contact and scheduler before enabling automatic deletion. See [QUESTION_INTELLIGENCE_POLICY_TEMPLATE.md](QUESTION_INTELLIGENCE_POLICY_TEMPLATE.md).

## 5. Live question testing workbook

Use representative business questions approved by Mavuka. These are **test prompts**, not data to seed automatically. Choose or create a controlled canonical question for tests that depend on attribution.

### Q1 — Known exact answer

1. In the manager, find a reviewed canonical question linked to one public, approved and current knowledge document. Record its question wording and expected answer summary.
2. From the visitor page, ask the exact question. Record the displayed answer and sources if available.
3. Compare title, summary, key points and insight with the stored fields. For an exact canonical match, the current implementation intends to return the approved record directly, without Groq rewriting.
4. Refresh the dashboard and compare the matched 30-day question count and ranking with the baseline. An ask event is not a unique visitor.

**Pass:** appropriate approved answer is shown and the matched event is recorded once for this request. **Investigate:** wrong document, stale or duplicate versions, unrelated answer, no event, or wording changed unexpectedly.

### Q2 — Alternative wording and alias

1. As an authorised reviewer, add a meaningful equivalent alias to the test canonical question. Do not use an unrelated phrase.
2. Ask that exact alias from the visitor page and compare the answer with Q1.
3. Confirm the activity is attributed to the same canonical question and contributes to its ranking. Then review the alias and retain or remove it through an approved process; alias removal is not currently exposed in the inspector.

**Pass:** equivalent wording resolves to the intended record. Record the alias and resulting event. Do not infer distinct visitors from the number of asks.

### Q3 — Unsupported question and qualification

1. Ask a deliberately unsupported, non-sensitive question with a unique test marker agreed by the team. Do not submit private employee, client or health details.
2. If a knowledge answer appears, record its source and evaluate it; the current retrieval may match broad terms, so no gap is guaranteed. Choose another carefully scoped prompt only if needed.
3. When the application reports no approved answer, open **Question Intelligence → Tools → Knowledge gaps**. Find the record, note its status and occurrence count, and move it to **Review**.
4. Classify it: relevant to Mavuka; sufficiently common or strategically useful; safe and non-sensitive; answer supported by a reliable source; owner and reviewer identified. Decide **answer**, **investigate**, **combine with an existing question**, or **ignore**. The current UI offers statuses and counts, not a full formal qualification form.
5. Repeat the same question only if testing occurrence counting, and compare the count and `last_seen` time. Document observed behaviour.

**Pass:** a truly unsupported question is recorded without an invented reusable answer and the team can find and review it. **Do not** mark a gap answered merely to make the dashboard look complete.

### Q4 — Create, review and improve an answer

1. Choose an approved test gap. Use **Create answer**, enter the agreed knowledge, short answer and canonical question. The current form's **Publish knowledge** action creates an approved public record; it is not a draft. Use staging or only content authorised for immediate publication.
2. Leave **Feature** off for an initial controlled test. Save; verify the gap's status and linked record, the canonical question and alias, owner and review date.
3. Reopen the canonical question in the manager and compare its stored answer with the intended copy. Ask it again from the visitor page and verify the direct answer.
4. After migration 0013 is confirmed, make a small authorised edit. Confirm the warning, reload and ask again. Check the prior record exists in the private revision table. Note that a gallery preview is separate and may not update automatically.
5. Independently verify the previously approved method for recovering the answer before testing rollback; no answer-revision restore UI is currently available.

**Pass:** an authorised reviewer can find and improve the intended answer, observe its live effect, and identify the previous version. Capture any discrepancy and stop publication until resolved.

### Q5 — Feedback, rankings and alerts

1. Ask the controlled canonical question once and submit **Helpful**. Refresh and compare attributed helpful votes with baseline.
2. On a separate controlled request, choose **Not yet** and a reason. Check the feedback and attributed question. Confirm the dashboard uses recorded votes, not all visitors.
3. If deliberately testing alerts, use staging and record the baseline and each action. The implemented trigger threshold is three attributed not-helpful responses in 30 days; this adds real feedback, so do not simulate it against real customer metrics without an agreed plan.
4. Check the 30-day Top 5/20 list where there are recorded canonical asks. Ranking counts asks, not unique people. Zero activity is a valid result; the public **Most explored** label has a separate five-distinct-visitor rule.

**Pass:** events, votes and any alert correspond to the controlled actions. Note that existing historical feedback may be unattributed and does not necessarily appear in canonical metrics.

### Q6 — Resource and next action

1. Attach an approved staging resource to the appropriate configured service card. Ask that card's question and check the resource appears and opens using a valid authorised URL.
2. Check whether opening it adds the expected attributed resource action. Record when no canonical match exists; attribution may be absent.
3. For contact or consultation tests, use only an agreed test destination. Confirm question attribution in the enquiry/action record where supported; do not actually message a third party.

**Pass:** the intended resource is available, access works, and measured action is correctly attributed where supported. Note missing instrumentation rather than assuming a count.

## 6. Article workflow and test

### Current test that can be performed

1. In **Articles**, write a clearly marked test draft based on an approved question or reviewed knowledge gap. Use an agreed, non-sensitive title and body.
2. Save the draft. Confirm it appears in the admin article list and remains a draft. Record the title, slug and result.
3. Confirm it does **not** appear publicly merely because it was saved. This is expected with the current separate public content source.

### Completion work before testing publication

- [ ] Choose and implement one authoritative article publishing source that connects the admin draft to public article listing and article detail pages.
- [ ] Add edit, review, approve, publish, unpublish/archive and clear permission/error states; prevent a draft becoming public by accident.
- [ ] Connect an article to an approved question/knowledge source, and define how stale or withdrawn source knowledge affects it.
- [ ] Support title, category, author, excerpt, slug, SEO details, publication date and preview as required by the business.
- [ ] Define measurable article activity and attribution, implement it, and distinguish article views from question asks and conversions.
- [ ] Test a reviewed staging article through draft → review → approved → published → public listing/detail, then an authorised unpublish. Verify mobile, accessibility, search/indexing and rollback.

Do not promise article publishing or article-activity reporting until these checks pass.

## 7. Safety, access and failure tests

- [ ] In staging, verify a non-admin cannot read private knowledge, gaps, analytics or admin APIs; test real authenticated roles, not only local preview.
- [ ] Confirm installation isolation for reads, writes, aliases, resources, merges and version restore.
- [ ] Verify an expired, withdrawn, internal or overdue linked source is excluded from the public gallery. Separately verify answer retrieval: do not assume gallery rules automatically apply to all answer paths.
- [ ] Try invalid inputs and unavailable services; users should receive a clear error without a misleading success message.
- [ ] Confirm unsaved edits and concurrent changes are handled. Record whether multiple questions share the edited document.
- [ ] Test privacy controls with synthetic text only. Redaction catches some patterns, not all sensitive information.
- [ ] Test rate limits and operational alerts only in staging or under an agreed controlled procedure.

## 8. Results and issue register

| Test ID | Date / environment | Expected | Actual / evidence | Pass / fail / blocked | Owner and next action |
|---|---|---|---|---|---|
| Q1 | | | | Not run | |
| Q2 | | | | Not run | |
| Q3 | | | | Not run | |
| Q4 | | | | Not run | |
| Q5 | | | | Not run | |
| Q6 | | | | Not run | |
| Articles | | | | Not run | |
| Access / isolation | | | | Not run | |

For each failure record severity, reproducible steps, affected question/document, logs without secrets, and the fix and retest result. Never mark an item passed solely because the build succeeded or the SQL editor reported success.

## 9. Completion and acceptance

The dashboard is ready for routine live use when the accountable business owner and technical reviewer can confirm:

- A real reviewed question returns the correct answer, and an unsupported one can be received and qualified.
- Reviewers can create and improve knowledge safely, identify its owner and understand what becomes public.
- Question metrics and rankings are reconciled with controlled actions and labelled accurately; test activity is distinguishable operationally.
- Resource and contact attribution works where claimed, and privacy, access and retention decisions are in place.
- Articles are either explicitly draft-only or have passed the completed publishing workflow.
- All critical failures are resolved and retested, with evidence and an agreed recovery procedure.

| Sign-off | Name | Date | Notes / open issues |
|---|---|---|---|
| Mavuka knowledge owner | | | |
| Technical reviewer | | | |
| Privacy / operations owner | | | |
