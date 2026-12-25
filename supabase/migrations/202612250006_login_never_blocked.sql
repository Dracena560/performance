-- Creating a login must not fail because its starting goals could not be written.
-- Guests use the owner's data, so they do not need the rows created here.
create or replace function public.initialize_user() returns trigger language plpgsql security definer set search_path=public as $$
declare base jsonb := '{"calories":{"kind":"range","min":2100,"max":2350},"protein":{"kind":"range","min":105,"max":120},"carbs":{"kind":"range","min":180,"max":220},"fat":{"kind":"range","min":55,"max":70},"saturated_fat":{"kind":"maximum","min":null,"max":20},"fibre":{"kind":"range","min":25,"max":30},"water":{"kind":"range","min":2500,"max":2800}}'; kind text;
begin
 begin
  insert into public.profiles(id) values(new.id);
  foreach kind in array array['descanso','normal','tênis leve','tênis moderado','tênis intenso','customizado'] loop
   insert into public.target_templates(user_id,name,day_type,targets) values(new.id,initcap(kind),kind,
    case when kind like 'tênis%' then jsonb_set(base,'{water}','{"kind":"range","min":2800,"max":3500}') else base end);
  end loop;
 exception when others then
  raise warning 'initialize_user: % (%)',sqlerrm,sqlstate;
 end;
 return new;
end $$;
revoke execute on function public.initialize_user() from public;
