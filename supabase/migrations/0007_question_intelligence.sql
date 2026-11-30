-- Question Intelligence Library
--
-- Approved questions are intentionally distinct from raw visitor input. The
-- public gallery can only expose these reviewed records; free-text questions
-- remain in the controlled knowledge-gap workflow.

create table question_intelligence (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  canonical_question text not null check (char_length(canonical_question) between 8 and 300),
  question_normalized text not null,
  document_id text not null,
  category text not null default 'General',
  answer_preview text not null check (char_length(answer_preview) between 20 and 600),
  approval_status text not null default 'draft' check (approval_status in ('draft','under_review','approved','archived')),
  gallery_status text not null default 'hidden' check (gallery_status in ('hidden','curated','eligible')),
  display_priority integer not null default 0,
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (installation_id, question_normalized)
);

create table question_intelligence_aliases (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid not null references question_intelligence(id) on delete cascade,
  alias_normalized text not null check (char_length(alias_normalized) between 3 and 600),
  created_at timestamptz not null default now(),
  unique (installation_id, alias_normalized)
);

create table question_events (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid not null references question_intelligence(id) on delete cascade,
  event_type text not null check (event_type in ('asked','answered','opened','helpful','not_helpful','resource_opened')),
  created_at timestamptz not null default now()
);

create index question_intelligence_public_idx on question_intelligence (installation_id, approval_status, gallery_status, display_priority desc);
create index question_intelligence_alias_lookup_idx on question_intelligence_aliases (installation_id, alias_normalized);
create index question_events_ranking_idx on question_events (installation_id, question_id, created_at desc);

create or replace function get_public_question_gallery(p_installation_id uuid, p_limit integer default 20)
returns table (
  id uuid,
  canonical_question text,
  category text,
  answer_preview text,
  gallery_status text,
  asks bigint,
  helpful_votes bigint
)
language sql stable security definer set search_path = public as $$
  select
    qi.id,
    qi.canonical_question,
    qi.category,
    qi.answer_preview,
    qi.gallery_status,
    count(qe.id) filter (where qe.event_type in ('asked','answered','opened')) as asks,
    count(qe.id) filter (where qe.event_type = 'helpful') as helpful_votes
  from question_intelligence qi
  left join question_events qe
    on qe.question_id = qi.id
    and qe.installation_id = qi.installation_id
    and qe.created_at >= now() - interval '90 days'
  where qi.installation_id = p_installation_id
    and qi.approval_status = 'approved'
    and qi.gallery_status in ('curated','eligible')
  group by qi.id
  order by
    case qi.gallery_status when 'curated' then 0 else 1 end,
    qi.display_priority desc,
    count(qe.id) filter (where qe.event_type in ('asked','answered','opened')) desc,
    qi.created_at desc
  limit greatest(1, least(p_limit, 20));
$$;

alter table question_intelligence enable row level security;
alter table question_intelligence_aliases enable row level security;
alter table question_events enable row level security;
revoke all on question_intelligence, question_intelligence_aliases, question_events from anon, authenticated;
revoke all on function get_public_question_gallery(uuid, integer) from public;
