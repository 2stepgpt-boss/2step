-- Version snapshots and lifecycle protection for public question cards.

create table question_intelligence_versions (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid not null references question_intelligence(id) on delete cascade,
  version_number integer not null,
  snapshot jsonb not null,
  changed_at timestamptz not null default now(),
  unique (question_id, version_number)
);

create or replace function snapshot_question_intelligence_version()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if row(to_jsonb(new) - 'updated_at' - 'version') is distinct from row(to_jsonb(old) - 'updated_at' - 'version') then
    insert into question_intelligence_versions (installation_id, question_id, version_number, snapshot)
    values (old.installation_id, old.id, old.version, to_jsonb(old));
    new.version := old.version + 1;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists question_intelligence_version_snapshot on question_intelligence;
create trigger question_intelligence_version_snapshot
before update on question_intelligence
for each row execute function snapshot_question_intelligence_version();

create or replace function restore_question_intelligence_version(p_question_id uuid, p_version_number integer)
returns question_intelligence language plpgsql security definer set search_path = public as $$
declare stored jsonb; restored question_intelligence;
begin
  select snapshot into stored from question_intelligence_versions where question_id = p_question_id and version_number = p_version_number;
  if stored is null then raise exception 'Version not found'; end if;
  update question_intelligence set
    canonical_question = stored->>'canonical_question',
    question_normalized = stored->>'question_normalized',
    document_id = stored->>'document_id',
    category = stored->>'category',
    answer_preview = stored->>'answer_preview',
    approval_status = stored->>'approval_status',
    gallery_status = stored->>'gallery_status',
    display_priority = (stored->>'display_priority')::integer,
    locale = coalesce(stored->>'locale', 'en-ZA'),
    owner_email = stored->>'owner_email',
    source_references = coalesce(stored->'source_references', '[]'::jsonb),
    review_due_at = nullif(stored->>'review_due_at', '')::timestamptz,
    last_reviewed_at = nullif(stored->>'last_reviewed_at', '')::timestamptz,
    published_at = nullif(stored->>'published_at', '')::timestamptz,
    archived_at = nullif(stored->>'archived_at', '')::timestamptz
  where id = p_question_id returning * into restored;
  return restored;
end;
$$;

create or replace function get_public_question_gallery(p_installation_id uuid, p_limit integer default 20)
returns table (id uuid, canonical_question text, category text, answer_preview text, gallery_status text, asks bigint, helpful_votes bigint, unique_visitors bigint)
language sql stable security definer set search_path = public as $$
  select qi.id, qi.canonical_question, qi.category, qi.answer_preview, qi.gallery_status,
    count(qe.id) filter (where qe.event_type in ('asked','answered','opened')) as asks,
    count(qe.id) filter (where qe.event_type = 'helpful') as helpful_votes,
    count(distinct qe.visitor_hash) filter (where qe.event_type in ('asked','opened') and qe.visitor_hash is not null) as unique_visitors
  from question_intelligence qi
  join knowledge_documents kd on kd.installation_id = qi.installation_id and kd.document_id = qi.document_id
  left join question_events qe on qe.question_id = qi.id and qe.installation_id = qi.installation_id and qe.created_at >= now() - interval '90 days'
  where qi.installation_id = p_installation_id
    and qi.approval_status = 'approved'
    and qi.gallery_status in ('curated','eligible')
    and kd.approval_status = 'approved'
    and kd.access_level = 'public'
    and (kd.effective_date is null or kd.effective_date <= current_date)
    and (kd.expiry_date is null or kd.expiry_date > current_date)
    and (qi.review_due_at is null or qi.review_due_at >= now())
  group by qi.id
  order by case qi.gallery_status when 'curated' then 0 else 1 end, qi.display_priority desc,
    count(distinct qe.visitor_hash) filter (where qe.event_type in ('asked','opened') and qe.visitor_hash is not null) desc, qi.created_at desc
  limit greatest(1, least(p_limit, 20));
$$;

create index question_intelligence_versions_lookup_idx on question_intelligence_versions (question_id, version_number desc);
alter table question_intelligence_versions enable row level security;
revoke all on question_intelligence_versions from anon, authenticated;
revoke all on function restore_question_intelligence_version(uuid, integer) from public;
