-- Keep a private snapshot before a reviewed answer is changed.
create table if not exists knowledge_answer_revisions (
  id uuid primary key default gen_random_uuid(),
  installation_id uuid not null references installations(id) on delete cascade,
  knowledge_id uuid not null references knowledge_documents(id) on delete cascade,
  actor_email text not null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);
alter table knowledge_answer_revisions enable row level security;
revoke all on knowledge_answer_revisions from anon, authenticated;

create or replace function update_managed_answer(p_installation_id uuid, p_knowledge_id uuid, p_actor_email text, p_expected jsonb, p_values jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare old_record knowledge_documents;
begin
  select * into old_record from knowledge_documents where installation_id = p_installation_id and id = p_knowledge_id for update;
  if not found then raise exception 'Knowledge record not found'; end if;
  if jsonb_build_object('title', old_record.title, 'answer_summary', old_record.answer_summary, 'key_points', old_record.key_points, 'approved_insight', old_record.approved_insight, 'content', old_record.content) <> p_expected then
    raise exception 'This answer changed since it was loaded. Refresh before saving.';
  end if;
  insert into knowledge_answer_revisions (installation_id, knowledge_id, actor_email, snapshot) values (p_installation_id, p_knowledge_id, p_actor_email, to_jsonb(old_record));
  update knowledge_documents set title = p_values->>'title', answer_summary = p_values->>'answer_summary', key_points = p_values->'key_points', approved_insight = nullif(p_values->>'approved_insight', ''), content = p_values->>'content'
    where installation_id = p_installation_id and id = p_knowledge_id;
end;
$$;
revoke all on function update_managed_answer(uuid, uuid, text, jsonb, jsonb) from public, anon, authenticated;
