-- Private, installation-scoped question activity for the admin library.
create or replace function get_question_intelligence_rankings(p_installation_id uuid, p_days integer default 30)
returns table (question_id uuid, asks bigint, distinct_visitors bigint)
language sql stable security definer set search_path = public as $$
  select qe.question_id, count(*) as asks, count(distinct qe.visitor_hash) as distinct_visitors
  from question_events qe
  join question_intelligence qi on qi.id = qe.question_id and qi.installation_id = qe.installation_id
  where qe.installation_id = p_installation_id
    and qe.event_type = 'asked'
    and qe.created_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 365)))
    and qi.approval_status <> 'archived'
  group by qe.question_id
  order by asks desc, qe.question_id
  limit 20;
$$;
revoke all on function get_question_intelligence_rankings(uuid, integer) from public, anon, authenticated;
