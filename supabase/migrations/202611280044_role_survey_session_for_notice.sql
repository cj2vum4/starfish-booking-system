begin;

-- 角色問卷收齊通知要列出預計分配：送通知時（系統，不是某位店家）讀那一場的回覆，交給 api 的 matchRoles 算。
-- 只給 service_role；回傳格式同 admin_role_survey_pick（最多 30 份，依送出時間）。
create function public.system_role_survey_session(p_script text, p_play_date date)
returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(public._sf_survey_row(x) order by x.submitted_at, x.id),'[]') from (
    select r.* from public.role_survey_responses r
    where r.script=p_script and r.play_date=p_play_date
    order by r.submitted_at, r.id limit 30) x;
$$;

revoke all on function public.system_role_survey_session(text,date) from public,anon,authenticated;
grant execute on function public.system_role_survey_session(text,date) to service_role;

commit;
