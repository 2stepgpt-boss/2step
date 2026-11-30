-- Operational controls for Question Intelligence.

alter table question_intelligence
  add column if not exists locale text not null default 'en-ZA',
  add column if not exists owner_email text,
  add column if not exists source_references jsonb not null default '[]'::jsonb,
  add column if not exists review_due_at timestamptz,
  add column if not exists published_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists version integer not null default 1;

alter table question_events
  add column if not exists visitor_hash text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table question_feedback
  add column if not exists question_id uuid references question_intelligence(id) on delete set null,
  add column if not exists reason text check (reason in ('missing_information','unclear_answer','incorrect_match','needs_human','other'));

create table if not exists question_intelligence_audit_log (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid references question_intelligence(id) on delete set null,
  actor_email text,
  action text not null check (action in ('created','updated','approved','featured','hidden','archived','alias_added','alias_removed','reviewed')),
  before_state jsonb,
  after_state jsonb,
  created_at timestamptz not null default now()
);

create table if not exists answer_request_metrics (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid references question_intelligence(id) on delete set null,
  outcome text not null check (outcome in ('grounded','not_found','failed','rate_limited')),
  duration_ms integer not null check (duration_ms >= 0),
  used_ai boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists question_conversions (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid references question_intelligence(id) on delete set null,
  action_type text not null check (action_type in ('consultation','quote','meeting','demo','call','whatsapp','contact_form','resource_open')),
  created_at timestamptz not null default now()
);

create index if not exists question_events_visitor_rate_idx on question_events (installation_id, visitor_hash, created_at desc);
create index if not exists question_audit_log_question_idx on question_intelligence_audit_log (installation_id, question_id, created_at desc);
create index if not exists answer_metrics_reporting_idx on answer_request_metrics (installation_id, created_at desc);
create index if not exists question_conversions_reporting_idx on question_conversions (installation_id, question_id, created_at desc);

drop function if exists get_public_question_gallery(uuid, integer);

create or replace function get_public_question_gallery(p_installation_id uuid, p_limit integer default 20)
returns table (id uuid, canonical_question text, category text, answer_preview text, gallery_status text, asks bigint, helpful_votes bigint, unique_visitors bigint)
language sql stable security definer set search_path = public as $$
  select qi.id, qi.canonical_question, qi.category, qi.answer_preview, qi.gallery_status,
    count(qe.id) filter (where qe.event_type in ('asked','answered','opened')) as asks,
    count(qe.id) filter (where qe.event_type = 'helpful') as helpful_votes,
    count(distinct qe.visitor_hash) filter (where qe.event_type in ('asked','opened') and qe.visitor_hash is not null) as unique_visitors
  from question_intelligence qi
  left join question_events qe on qe.question_id = qi.id and qe.installation_id = qi.installation_id and qe.created_at >= now() - interval '90 days'
  where qi.installation_id = p_installation_id and qi.approval_status = 'approved' and qi.gallery_status in ('curated','eligible')
  group by qi.id
  order by case qi.gallery_status when 'curated' then 0 else 1 end, qi.display_priority desc,
    count(distinct qe.visitor_hash) filter (where qe.event_type in ('asked','opened') and qe.visitor_hash is not null) desc, qi.created_at desc
  limit greatest(1, least(p_limit, 20));
$$;

create or replace function get_question_intelligence_report(p_installation_id uuid, p_days integer default 30)
returns table (
  questions_asked bigint,
  answers_grounded bigint,
  answers_not_found bigint,
  helpful_votes bigint,
  not_helpful_votes bigint,
  conversions bigint,
  average_answer_ms numeric,
  open_gaps bigint
)
language sql stable security definer set search_path = public as $$
  with window_start as (select now() - make_interval(days => greatest(1, least(p_days, 365))) as value)
  select
    (select count(*) from question_events, window_start where installation_id = p_installation_id and event_type = 'asked' and created_at >= window_start.value),
    (select count(*) from answer_request_metrics, window_start where installation_id = p_installation_id and outcome = 'grounded' and created_at >= window_start.value),
    (select count(*) from answer_request_metrics, window_start where installation_id = p_installation_id and outcome = 'not_found' and created_at >= window_start.value),
    (select count(*) from question_events, window_start where installation_id = p_installation_id and event_type = 'helpful' and created_at >= window_start.value),
    (select count(*) from question_events, window_start where installation_id = p_installation_id and event_type = 'not_helpful' and created_at >= window_start.value),
    (select count(*) from question_conversions, window_start where installation_id = p_installation_id and created_at >= window_start.value),
    (select coalesce(round(avg(duration_ms)), 0) from answer_request_metrics, window_start where installation_id = p_installation_id and created_at >= window_start.value),
    (select count(*) from knowledge_gaps where installation_id = p_installation_id and status in ('new','in_review'));
$$;

create or replace function prune_question_intelligence_data(p_event_days integer default 365, p_gap_days integer default 365)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from question_events where created_at < now() - make_interval(days => greatest(30, p_event_days));
  delete from answer_request_metrics where created_at < now() - make_interval(days => greatest(30, p_event_days));
  delete from question_conversions where created_at < now() - make_interval(days => greatest(30, p_event_days));
  delete from question_feedback where created_at < now() - make_interval(days => greatest(30, p_event_days));
  delete from knowledge_gaps where status in ('answered','ignored') and last_seen_at < now() - make_interval(days => greatest(90, p_gap_days));
end;
$$;

alter table question_intelligence_audit_log enable row level security;
alter table answer_request_metrics enable row level security;
alter table question_conversions enable row level security;
revoke all on question_intelligence_audit_log, answer_request_metrics, question_conversions from anon, authenticated;
revoke all on function get_question_intelligence_report(uuid, integer), prune_question_intelligence_data(integer, integer) from public;
