# Admin Dashboard — Features and Progress

The `/admin` dashboard is reusable and installation-scoped. A new business clone gets its own dashboard, Supabase project, Storage bucket and authorised users.

## V1 delivered

- [x] Installation-scoped dashboard route
- [x] Supabase Auth magic-link flow for production
- [x] Local development preview identity
- [x] Administrator allowlist and dashboard-user role model
- [x] Overview metrics: open knowledge gaps, published knowledge and media resources
- [x] Knowledge Gaps Inbox with repeated-question count and status actions
- [x] Publish an approved knowledge item and resolve the related gap
- [x] Record unsupported public questions as knowledge gaps
- [x] Resource upload to private Supabase Storage
- [x] Resource attachment to the visible four question cards across every configured service
- [x] Resource formats: PDF, DOCX, video, audio, image, checklist, comparison and external link
- [x] Signed visitor URLs for private Storage resources
- [x] Article-draft creation
- [x] Sign out returns to the public home page

## Current operating rule

The dashboard resource selector reads the exact card configuration used by the public Question Pad. When a new customer changes its six services and four cards per service, the dashboard attachment list changes with it. No duplicate 24-question list should be maintained.

## Next dashboard phases

### Knowledge manager

- [ ] Edit existing knowledge items
- [ ] Draft → Review → Approved → Published → Archived workflow
- [ ] Source/evidence fields, review dates and ownership
- [ ] Version history and restore
- [ ] Visitor-answer preview before publication

### Resource library

- [ ] Edit, replace, archive and delete resources
- [ ] Review dates, ownership and expiry management
- [ ] Upload featured images and resource thumbnails
- [ ] Resource analytics and broken-link checks

### Articles

- [ ] Edit and publish article drafts
- [ ] SEO title, meta description, slug and social image
- [ ] Category, author, publish date and related service assignment
- [ ] Scheduled publishing and archive controls

### Reporting and enquiries

- [ ] Contact, quote, meeting and demo enquiry inbox
- [ ] Question/service attribution for enquiries
- [ ] Track calls, WhatsApp and resource opens
- [ ] Most asked questions, selected services and knowledge gaps
- [ ] Groq usage, failures and cost reporting

### Safeguards

- [ ] Audit log for changes
- [ ] Role-specific permissions for Administrator, Editor and Reviewer
- [ ] Publishing warnings for missing review dates, sources or SEO fields
- [ ] Private internal source-document area

## Value loop

`Visitor question → knowledge gap → approved answer → resource/article → practical action → stronger business knowledge`
