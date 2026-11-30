# Admin Dashboard Setup

The dashboard is available at `/admin` and is isolated by `INSTALLATION_ID`. Each customer deployment must use its own Supabase project, Storage bucket contents and authorised users.

## 1. Apply every migration

From the linked project directory, run:

```powershell
npx supabase@latest db push --remote
```

This includes:

- `0005_admin_dashboard.sql` — dashboard users, knowledge gaps, article drafts, `record_knowledge_gap`, and the private `knowledge-media` bucket.
- `0006_resource_documents.sql` — adds the `document` resource format for DOCX uploads.

## 2. Set production environment variables

Add these to `.env.local` for local work and Vercel Project Settings for deployment:

```dotenv
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<server-only-secret>
INSTALLATION_ID=<installation-uuid>
ADMIN_ALLOWED_EMAILS=owner@business.com,editor@business.com
GROQ_API_KEY=<optional-server-only-key>
```

The service-role and Groq keys are server-only secrets. Do not prefix them with `PUBLIC_`, expose them in client code, or commit them.

## 3. Configure Supabase Auth

In Supabase Dashboard → Authentication:

1. Enable Email authentication.
2. Add `http://localhost:4321/admin/callback` as a local redirect URL.
3. Add `https://your-domain.com/admin/callback` as a production redirect URL.
4. Configure SMTP before production so magic-link emails are delivered reliably.

## 4. Authorise administrators

For initial access, use `ADMIN_ALLOWED_EMAILS`. For ongoing role management, insert a user into `dashboard_users` with the current installation ID and one of:

- `administrator`
- `editor`
- `reviewer`

Local development uses the configured preview identity; production requires a valid authorised Supabase Auth session.

## 5. Verify V1

1. Open `/admin` and sign in.
2. Confirm the overview shows data for the current installation only.
3. Add a knowledge item and confirm an associated knowledge gap can be resolved.
4. Upload a resource, choose one of the public question cards, choose its format, and verify its badge and reader in the public answer view.
5. Create an article draft.
6. Sign out and confirm the user returns to `/`.

## Template rule

Never reuse another customer's installation ID, Supabase credentials, dashboard-user records or Storage assets. Clone the source code, then create new customer infrastructure and customer-specific configuration.
