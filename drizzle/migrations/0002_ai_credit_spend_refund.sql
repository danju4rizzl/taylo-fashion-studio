create or replace function public.spend_ai_credit()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  remaining integer;
begin
  if auth.uid() is null then return -1; end if;
  update public.subscriptions
  set ai_credits = ai_credits - 1
  where designer_id = auth.uid() and ai_credits > 0
  returning ai_credits into remaining;
  return coalesce(remaining, -1);
end;
$$;

create or replace function public.refund_ai_credit()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  update public.subscriptions set ai_credits = ai_credits + 1 where designer_id = auth.uid();
end;
$$;

revoke all on function public.spend_ai_credit() from public, anon;
revoke all on function public.refund_ai_credit() from public, anon;
grant execute on function public.spend_ai_credit() to authenticated;
grant execute on function public.refund_ai_credit() to authenticated;