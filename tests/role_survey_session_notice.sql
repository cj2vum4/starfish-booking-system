-- Run in Supabase SQL Editor after 202611280044_role_survey_session_for_notice.sql. All synthetic records are rolled back.
begin;
set local role service_role;
do $$
declare r jsonb; d date := date '2099-01-02';
begin
  insert into public.role_survey_responses(script,fields,source,import_key) values
    ('QA北國', '[{"label":"名字","value":"甲"},{"label":"遊玩日期","value":"2099-01-02"}]','sheet',repeat('b',64)),
    ('QA北國', '[{"label":"名字","value":"乙"},{"label":"遊玩日期","value":"2099-01-02"}]','sheet',repeat('c',64)),
    ('QA北國', '[{"label":"名字","value":"別天"},{"label":"遊玩日期","value":"2099-01-03"}]','sheet',repeat('d',64)),
    ('QA別本', '[{"label":"名字","value":"別本"},{"label":"遊玩日期","value":"2099-01-02"}]','sheet',repeat('e',64));
  r := public.system_role_survey_session('QA北國', d);
  if jsonb_array_length(r)<>2 or (select count(*) from jsonb_array_elements(r) e
      where e->'fields'->0->>'value' in ('甲','乙') and e ? 'id' and e->>'play_date'='2099-01-02')<>2 then
    raise exception 'session answers wrong: %', r; end if;
  if public.system_role_survey_session('QA北國', date '2099-01-09')<>'[]'::jsonb then raise exception 'empty session not []'; end if;
end $$;

do $$
declare r text;
begin
  foreach r in array array['anon','authenticated'] loop
    if has_function_privilege(r,'public.system_role_survey_session(text,date)','EXECUTE') then
      raise exception 'system_role_survey_session exposed to %', r; end if;
  end loop;
end $$;
select 'PASS: one session''s answers for the notice (that script and day only), service role only' as result;
rollback;
