-- Review queues for Question Intelligence. These controls never expose raw visitor text.

create table if not exists question_intelligence_alerts (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  question_id uuid references question_intelligence(id) on delete cascade,
  owner_email text,
  alert_key text not null,
  alert_type text not null check (alert_type in ('repeated_not_helpful', 'rate_limit_spike')),
  details jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (installation_id, alert_key)
);

create index if not exists question_intelligence_alerts_queue_idx
  on question_intelligence_alerts (installation_id, status, updated_at desc);

create or replace function create_question_feedback_alert()
returns trigger language plpgsql security definer set search_path = public as $$
declare feedback_total integer; assigned_owner text;
begin
  if new.helpful is not false or new.question_id is null then return new; end if;
  select count(*) into feedback_total
    from question_feedback
    where installation_id = new.installation_id
      and question_id = new.question_id
      and helpful is false
      and created_at >= now() - interval '30 days';
  if feedback_total < 3 then return new; end if;
  select owner_email into assigned_owner from question_intelligence where id = new.question_id;
  insert into question_intelligence_alerts (installation_id, question_id, owner_email, alert_key, alert_type, details)
    values (new.installation_id, new.question_id, assigned_owner, 'not-helpful:' || new.question_id::text, 'repeated_not_helpful', jsonb_build_object('count_30_days', feedback_total))
  on conflict (installation_id, alert_key) do update set
    owner_email = excluded.owner_email,
    details = excluded.details,
    status = case when question_intelligence_alerts.status = 'resolved' then 'open' else question_intelligence_alerts.status end,
    resolved_at = null,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists question_feedback_review_alert on question_feedback;
create trigger question_feedback_review_alert
after insert or update of question_id, helpful on question_feedback
for each row execute function create_question_feedback_alert();

create or replace function create_question_rate_limit_alert()
returns trigger language plpgsql security definer set search_path = public as $$
declare rate_limit_total integer;
begin
  if new.outcome <> 'rate_limited' then return new; end if;
  select count(*) into rate_limit_total
    from answer_request_metrics
    where installation_id = new.installation_id
      and outcome = 'rate_limited'
      and created_at >= now() - interval '24 hours';
  if rate_limit_total < 10 then return new; end if;
  insert into question_intelligence_alerts (installation_id, alert_key, alert_type, details)
    values (new.installation_id, 'rate-limit:daily', 'rate_limit_spike', jsonb_build_object('count_24_hours', rate_limit_total))
  on conflict (installation_id, alert_key) do update set
    details = excluded.details,
    status = case when question_intelligence_alerts.status = 'resolved' then 'open' else question_intelligence_alerts.status end,
    resolved_at = null,
    updated_at = now();
  return new;
end;
$$;

drop trigger if exists question_rate_limit_alert on answer_request_metrics;
create trigger question_rate_limit_alert
after insert on answer_request_metrics
for each row execute function create_question_rate_limit_alert();

create or replace function merge_question_intelligence_records(p_source_question_id uuid, p_target_question_id uuid)
returns question_intelligence language plpgsql security definer set search_path = public as $$
declare source_question question_intelligence; target_question question_intelligence;
begin
  if p_source_question_id = p_target_question_id then raise exception 'Choose two different questions'; end if;
  select * into source_question from question_intelligence where id = p_source_question_id for update;
  select * into target_question from question_intelligence where id = p_target_question_id for update;
  if source_question.id is null or target_question.id is null or source_question.installation_id <> target_question.installation_id then
    raise exception 'Questions must belong to the same installation';
  end if;

  insert into question_intelligence_aliases (installation_id, question_id, alias_normalized)
    select installation_id, target_question.id, alias_normalized
    from question_intelligence_aliases where question_id = source_question.id
    on conflict (installation_id, alias_normalized) do nothing;
  insert into question_intelligence_aliases (installation_id, question_id, alias_normalized)
    values (source_question.installation_id, target_question.id, source_question.question_normalized)
    on conflict (installation_id, alias_normalized) do nothing;
  delete from question_intelligence_aliases where question_id = source_question.id;

  update question_events set question_id = target_question.id where question_id = source_question.id;
  update question_feedback set question_id = target_question.id where question_id = source_question.id;
  update answer_request_metrics set question_id = target_question.id where question_id = source_question.id;
  update question_conversions set question_id = target_question.id where question_id = source_question.id;
  update enquiries set question_id = target_question.id where question_id = source_question.id;
  update question_intelligence_alerts set question_id = target_question.id, owner_email = target_question.owner_email where question_id = source_question.id;

  update question_intelligence
    set approval_status = 'archived', gallery_status = 'hidden', archived_at = now(), updated_at = now()
    where id = source_question.id;
  insert into question_intelligence_audit_log (installation_id, question_id, action, before_state, after_state)
    values (target_question.installation_id, target_question.id, 'updated', to_jsonb(source_question), jsonb_build_object('merged_question_id', source_question.id));
  return target_question;
end;
$$;

alter table question_intelligence_alerts enable row level security;
revoke all on question_intelligence_alerts from anon, authenticated;
revoke all on function merge_question_intelligence_records(uuid, uuid) from public;
