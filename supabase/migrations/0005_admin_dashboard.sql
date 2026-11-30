-- Reusable admin dashboard data model. Every row belongs to one installation.

create table dashboard_users (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  email text not null,
  role text not null default 'editor' check (role in ('administrator','editor','reviewer')),
  created_at timestamptz not null default now(),
  unique (installation_id, email)
);

create table knowledge_gaps (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question text not null check (char_length(question) <= 600),
  question_normalized text not null,
  status text not null default 'new' check (status in ('new','in_review','answered','ignored')),
  reason text not null default 'not_found' check (reason in ('not_found','low_confidence','answer_failed','not_helpful')),
  occurrence_count integer not null default 1 check (occurrence_count > 0),
  source_document_ids jsonb not null default '[]'::jsonb,
  resolved_document_id text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (installation_id, question_normalized)
);

create index knowledge_gaps_installation_status_idx on knowledge_gaps (installation_id, status, last_seen_at desc);

create or replace function record_knowledge_gap(
  p_installation_id uuid,
  p_question text,
  p_reason text default 'not_found',
  p_source_document_ids jsonb default '[]'::jsonb
) returns void language plpgsql security definer set search_path = public as $$
declare
  normalized text;
begin
  normalized := lower(trim(regexp_replace(p_question, '\\s+', ' ', 'g')));
  insert into knowledge_gaps (installation_id, question, question_normalized, reason, source_document_ids)
  values (p_installation_id, left(trim(p_question), 600), normalized, p_reason, coalesce(p_source_document_ids, '[]'::jsonb))
  on conflict (installation_id, question_normalized) do update
    set occurrence_count = knowledge_gaps.occurrence_count + 1,
        last_seen_at = now(),
        reason = excluded.reason,
        source_document_ids = excluded.source_document_ids,
        status = case when knowledge_gaps.status = 'ignored' then 'ignored' else 'new' end;
end;
$$;

create table knowledge_articles (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  title text not null,
  slug text not null,
  excerpt text,
  body text not null default '',
  category text,
  author text,
  seo_title text,
  seo_description text,
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  published_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (installation_id, slug)
);

create index knowledge_articles_installation_status_idx on knowledge_articles (installation_id, status, updated_at desc);

insert into storage.buckets (id, name, public)
values ('knowledge-media', 'knowledge-media', false)
on conflict (id) do nothing;

alter table dashboard_users enable row level security;
alter table knowledge_gaps enable row level security;
alter table knowledge_articles enable row level security;
revoke all on dashboard_users, knowledge_gaps, knowledge_articles from anon, authenticated;
revoke all on function record_knowledge_gap(uuid, text, text, jsonb) from public;
