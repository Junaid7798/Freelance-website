-- A recovery operation that moved to 'rotating' but whose password update was refused by the identity provider
-- (the new password equals the current one, or fails its strength rules) changed nothing, so it may return to 'issued'
-- and be consumed again inside its 15-minute window. Every other failure still ends in 'rotation_uncertain'.
-- Only the 'rotating' -> 'issued' step is new; the function is otherwise identical to 20261027000200.
create or replace function public.advance_account_recovery(p_operation_id uuid, p_stage text) returns text
language plpgsql security definer set search_path = '' as $$
declare current_stage text;
begin
  select stage into current_stage from private.auth_recovery_operations where operation_id = p_operation_id for update;
  if current_stage is null then raise sqlstate 'PT404' using message = 'Recovery operation was not found.'; end if;
  if (current_stage = 'rotating' and p_stage in ('password_rotated','rotation_uncertain','issued'))
    or (current_stage = 'password_rotated' and p_stage = 'sessions_revoked')
    or (current_stage = 'sessions_revoked' and p_stage = 'complete') then
    update private.auth_recovery_operations set stage = p_stage, updated_at = now()
      where operation_id = p_operation_id;
    return p_stage;
  end if;
  if current_stage = p_stage then return current_stage; end if;
  raise sqlstate 'PT409' using message = 'Invalid recovery stage transition.';
end;
$$;
revoke all on function public.advance_account_recovery(uuid,text) from public, anon, authenticated;
grant execute on function public.advance_account_recovery(uuid,text) to service_role;
