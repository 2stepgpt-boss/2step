alter table enquiries add column if not exists question_id uuid references question_intelligence(id) on delete set null;
create index if not exists enquiries_question_attribution_idx on enquiries (installation_id, question_id, created_at desc);
