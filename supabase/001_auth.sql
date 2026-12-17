-- Distrito App: execute in the SQL Editor of a NEW, dedicated Supabase project.
-- Create the first admin in Authentication > Users BEFORE executing this migration.
-- Then run the bootstrap INSERT shown in README.md with that user's UUID.
begin;
create table public.distrito_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  email text not null,
  role text not null check (role in ('admin','barber')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index distrito_members_email on public.distrito_members(lower(email));
create table public.distrito_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  name text not null check (length(trim(name)) between 1 and 80),
  role text not null check(role in ('admin','barber')),
  token_hash bytea not null unique,
  expires_at timestamptz not null default now() + interval '24 hours',
  redeemed_at timestamptz,
  revoked_at timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.distrito_members enable row level security;
alter table public.distrito_invites enable row level security;
revoke all on public.distrito_members,public.distrito_invites from anon,authenticated,public;

-- Role always comes from the database; never from editable user metadata.
create function public.distrito_me() returns jsonb language sql stable security definer set search_path='' as $$
  select to_jsonb(m) from public.distrito_members m where m.user_id=auth.uid() and m.active;
$$;

create function public.distrito_require_admin() returns void language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from public.distrito_members where user_id=auth.uid() and active and role='admin') then
    raise exception 'Acesso administrativo necessário.' using errcode='42501';
  end if;
end; $$;

create function public.distrito_team() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.distrito_require_admin();
  return jsonb_build_object('members',coalesce((select jsonb_agg(to_jsonb(m) order by m.created_at) from public.distrito_members m),'[]'::jsonb),
    'invites',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'email',i.email,'name',i.name,'role',i.role,'expires_at',i.expires_at) order by i.created_at desc) from public.distrito_invites i where i.redeemed_at is null and i.revoked_at is null and i.expires_at>now()),'[]'::jsonb));
end; $$;

create function public.distrito_invite(p_name text,p_email text,p_role text) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  v_email text := lower(trim(coalesce(p_email,'')));
  v_name text := trim(coalesce(p_name,''));
  v_token text := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  v_id uuid;
begin
  perform public.distrito_require_admin();
  -- Serialize invitations and profile writes for a small, single-business team.
  lock table public.distrito_invites in share row exclusive mode;
  if length(v_name) not between 1 and 80 or length(v_email)>254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or p_role not in ('admin','barber') or p_role is null then
    raise exception 'Nome, e-mail ou perfil inválido.';
  end if;
  if exists(select 1 from auth.users where lower(email)=v_email) then raise exception 'Já existe uma conta para esse e-mail.'; end if;
  update public.distrito_invites set revoked_at=now() where email=v_email and redeemed_at is null and revoked_at is null;
  insert into public.distrito_invites(email,name,role,token_hash,created_by) values(v_email,v_name,p_role,sha256(convert_to(v_token,'UTF8')),auth.uid()) returning id into v_id;
  return jsonb_build_object('id',v_id,'token',v_token,'email',v_email);
end; $$;

create function public.distrito_revoke_invite(p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.distrito_require_admin();
  update public.distrito_invites set revoked_at=now() where id=p_id and redeemed_at is null and revoked_at is null;
end; $$;

create function public.distrito_set_member(p_id uuid,p_role text,p_active boolean) returns void language plpgsql security definer set search_path='' as $$
begin
  lock table public.distrito_members in share row exclusive mode;
  perform public.distrito_require_admin();
  if p_id=auth.uid() then raise exception 'Não altere o seu próprio acesso.'; end if;
  if p_role not in ('admin','barber') or p_role is null or p_active is null then raise exception 'Perfil inválido.'; end if;
  update public.distrito_members set role=p_role,active=p_active where user_id=p_id;
  if not found then raise exception 'Usuário não encontrado.'; end if;
end; $$;

-- Public sign-up is gated by an invitation token, not by a client-side check.
-- The token is one-time, email-bound, revocable, and stored only as its SHA-256 digest.
-- Keep email sign-up enabled but disable automatic email confirmation for this
-- invitation-only flow (the admin delivers the link privately).
create function public.distrito_accept_invite() returns trigger language plpgsql security definer set search_path='' as $$
declare
  v_token text := coalesce(new.raw_user_meta_data->>'distrito_invite','');
  v_invite public.distrito_invites%rowtype;
begin
  if v_token !~ '^[a-f0-9]{64}$' or new.email is null then raise exception 'Cadastro permitido apenas por convite válido.'; end if;
  update public.distrito_invites set redeemed_at=now()
    where token_hash=sha256(convert_to(v_token,'UTF8'))
    and email=lower(trim(new.email)) and redeemed_at is null and revoked_at is null and expires_at>now()
    returning * into v_invite;
  if not found then raise exception 'Cadastro permitido apenas por convite válido.'; end if;
  insert into public.distrito_members(user_id,email,name,role) values(new.id,v_invite.email,v_invite.name,v_invite.role);
  -- Never retain the one-time credential in user-editable metadata.
  update auth.users set raw_user_meta_data=coalesce(raw_user_meta_data,'{}'::jsonb)-'distrito_invite' where id=new.id;
  return new;
end; $$;
create trigger distrito_on_auth_user_created after insert on auth.users for each row execute function public.distrito_accept_invite();

revoke all on function public.distrito_me(),public.distrito_require_admin(),public.distrito_team(),public.distrito_invite(text,text,text),public.distrito_revoke_invite(uuid),public.distrito_set_member(uuid,text,boolean),public.distrito_accept_invite() from public,anon,authenticated;
grant execute on function public.distrito_me(),public.distrito_team(),public.distrito_invite(text,text,text),public.distrito_revoke_invite(uuid),public.distrito_set_member(uuid,text,boolean) to authenticated;
commit;
