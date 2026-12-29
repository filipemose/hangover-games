-- Elencos do Fut Hangover, liberados só com a senha do grupo. Rode no SQL Editor do Supabase. Rodar de novo não apaga nada.
--
-- Este repositório é público: a lista de jogadores e a senha NUNCA entram aqui. Elas vão direto para o banco.
-- As tabelas ficam fechadas para o navegador. Tudo passa por fut_elencos_abrir, que pede a senha e conta os erros.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.fut_elencos (
  unico boolean primary key default true check (unico),
  dados text not null,             -- o arquivo de elencos, comprimido (gzip) e em base64
  mudou_em timestamptz not null default now()
);
create table if not exists public.fut_senha (
  unico boolean primary key default true check (unico),
  resumo text not null             -- bcrypt; a senha em si não fica guardada
);
create table if not exists public.fut_erros (
  quem text not null,              -- resumo do endereço de internet
  quando timestamptz not null default now()
);
create index if not exists fut_erros_quando on public.fut_erros (quando);

alter table public.fut_elencos enable row level security;
alter table public.fut_senha enable row level security;
alter table public.fut_erros enable row level security;
revoke all on public.fut_elencos, public.fut_senha, public.fut_erros from public, anon, authenticated;

-- Maiúscula e espaço nas pontas não contam: o teclado do celular põe os dois sozinho.
create or replace function public.fut_senha_limpa(p_senha text)
returns text language sql immutable set search_path = '' as $$
  select lower(btrim(coalesce(p_senha, '')));
$$;

-- Define ou troca a senha. Só pelo painel do Supabase.
create or replace function public.fut_senha_definir(p_senha text)
returns text language plpgsql security definer set search_path = '' as $$
declare s text := public.fut_senha_limpa(p_senha);
begin
  if s = 'escreva a senha aqui' then raise exception 'Troque o texto ESCREVA A SENHA AQUI pela senha do grupo'; end if;
  if length(s) < 8 or octet_length(s) > 72 then raise exception 'A senha precisa ter de 8 a 70 letras'; end if;
  insert into public.fut_senha (resumo) values (extensions.crypt(s, extensions.gen_salt('bf', 8)))
    on conflict (unico) do update set resumo = excluded.resumo;
  delete from public.fut_erros where true;
  return 'Senha definida';
end $$;

-- Devolve os elencos a quem acerta a senha. Dez erros em 15 minutos no mesmo endereço, ou 100 erros por hora somando todos, fazem esperar.
-- O erro volta como resposta, não como exceção: a exceção desfaria a conta dos erros.
create or replace function public.fut_elencos_abrir(p_senha text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  c json := nullif(current_setting('request.headers', true), '')::json;
  q text := encode(sha256(convert_to(coalesce(c ->> 'cf-connecting-ip', c ->> 'x-forwarded-for', ''), 'UTF8')), 'hex');
  r text; d text;
begin
  -- um de cada vez, para ninguém passar do limite com pedidos ao mesmo tempo
  perform pg_advisory_xact_lock(hashtext('fut_elencos_abrir'));
  delete from public.fut_erros where quando < now() - interval '1 hour';
  if (select count(*) >= 100 or count(*) filter (where quem = q and quando > now() - interval '15 minutes') >= 10 from public.fut_erros) then
    return jsonb_build_object('erro', 'espera');
  end if;
  select resumo into r from public.fut_senha;
  select dados into d from public.fut_elencos;
  if r is null or d is null then return jsonb_build_object('erro', 'desligada'); end if;
  if octet_length(p_senha) > 200 or extensions.crypt(public.fut_senha_limpa(p_senha), r) is distinct from r then
    insert into public.fut_erros (quem) values (q);
    return jsonb_build_object('erro', 'senha');
  end if;
  return jsonb_build_object('dados', d);
end $$;

revoke all on function public.fut_senha_limpa(text), public.fut_senha_definir(text), public.fut_elencos_abrir(text) from public, anon, authenticated;
grant execute on function public.fut_elencos_abrir(text) to anon, authenticated;
