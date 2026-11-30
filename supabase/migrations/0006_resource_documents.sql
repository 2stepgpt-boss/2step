alter table knowledge_resources drop constraint if exists knowledge_resources_resource_type_check;

alter table knowledge_resources add constraint knowledge_resources_resource_type_check
  check (resource_type in ('pdf','document','video','audio','image','checklist','comparison','external_link'));
