-- Salas do Fut Hangover com amigos. Rode no SQL Editor do Supabase, depois do banco.sql. Rodar de novo não apaga nada.
--
-- Só o juiz (a função api/fut.mjs, na Vercel) mexe aqui, e ele prova quem é com uma chave própria.
-- A chave nasce em fut_juiz_criar, aparece uma vez e só o resumo dela fica no banco. Ela NUNCA entra neste repositório.
-- Ela só abre as funções deste arquivo: não é a chave secreta do Supabase.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.fut_juiz (
  unico boolean primary key default true check (unico),
  resumo text not null
);
create table if not exists public.fut_salas (
  codigo text primary key,
  versao bigint not null default 1,
  estado text not null,                      -- a sala inteira, comprimida (gzip) e em base64
  vistos jsonb not null default '{}',        -- último sinal de cada técnico, em milissegundos
  criada_em timestamptz not null default now(),
  mexida_em timestamptz not null default now()
);
alter table public.fut_juiz enable row level security;
alter table public.fut_salas enable row level security;
revoke all on public.fut_juiz, public.fut_salas from public, anon, authenticated;

-- Cria (ou troca) a chave do juiz. Só pelo painel do Supabase.
create or replace function public.fut_juiz_criar()
returns text language plpgsql security definer set search_path = '' as $$
declare k text := 'fut_' || encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into public.fut_juiz (resumo) values (encode(sha256(convert_to(k, 'UTF8')), 'hex'))
    on conflict (unico) do update set resumo = excluded.resumo;
  return k;
end $$;

create or replace function public.fut_juiz_exigir(p_chave text)
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.fut_juiz where resumo = encode(sha256(convert_to(coalesce(p_chave, ''), 'UTF8')), 'hex')) then
    raise exception 'chave do juiz errada' using errcode = '28000';
  end if;
end $$;

-- Lê a sala e anota que a pessoa está presente. O estado só viaja quando o juiz ainda não tem essa versão.
create or replace function public.fut_sala_abrir(p_chave text, p_codigo text, p_versao bigint default 0, p_quem int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.fut_salas; a bigint;
begin
  perform public.fut_juiz_exigir(p_chave);
  a := floor(extract(epoch from clock_timestamp()) * 1000);
  if p_quem is null then select * into s from public.fut_salas where codigo = p_codigo;
  else
    -- p_quem só conta se a pessoa já tem lugar em vistos, ou seja, se entrou na sala
    update public.fut_salas set vistos = case when vistos ? p_quem::text then jsonb_set(vistos, array[p_quem::text], to_jsonb(a)) else vistos end
      where codigo = p_codigo returning * into s;
  end if;
  if s.codigo is null then return jsonb_build_object('agora', a, 'erro', 'sala'); end if;
  return jsonb_build_object('agora', a, 'versao', s.versao, 'vistos', s.vistos, 'estado', case when s.versao is distinct from p_versao then s.estado end);
end $$;

-- Grava só se ninguém gravou antes. Devolve a versão nova, ou nulo se outra pessoa chegou primeiro. Versão 0 cria a sala.
-- p_novo: quem acabou de entrar e passa a contar como presente.
create or replace function public.fut_sala_gravar(p_chave text, p_codigo text, p_versao bigint, p_estado text, p_novo int default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v bigint; n jsonb := '{}';
begin
  perform public.fut_juiz_exigir(p_chave);
  if octet_length(p_estado) > 2000000 or p_codigo !~ '^[A-Z0-9]{4,10}$' then raise exception 'sala fora do tamanho'; end if;
  if p_novo is not null then n := jsonb_build_object(p_novo::text, floor(extract(epoch from clock_timestamp()) * 1000)::bigint); end if;
  if p_versao = 0 then
    if (select count(*) from public.fut_salas) >= 500 then raise exception 'salas demais guardadas'; end if;
    insert into public.fut_salas (codigo, estado, vistos) values (p_codigo, p_estado, n) on conflict (codigo) do nothing returning versao into v;
  else
    update public.fut_salas set estado = p_estado, versao = versao + 1, vistos = vistos || n, mexida_em = now()
      where codigo = p_codigo and versao = p_versao returning versao into v;
  end if;
  return v;
end $$;

-- Confere a senha do grupo com a mesma conta de erros do jogo sozinho. p_quem: resumo do endereço de internet da pessoa.
create or replace function public.fut_senha_confere(p_chave text, p_senha text, p_quem text)
returns text language plpgsql security definer set search_path = '' as $$
declare r text;
begin
  perform public.fut_juiz_exigir(p_chave);
  perform pg_advisory_xact_lock(hashtext('fut_elencos_abrir'));
  delete from public.fut_erros where quando < now() - interval '1 hour';
  if (select count(*) >= 100 or count(*) filter (where quem = p_quem and quando > now() - interval '15 minutes') >= 10 from public.fut_erros) then return 'espera'; end if;
  select resumo into r from public.fut_senha;
  if r is null then return 'desligada'; end if;
  if octet_length(p_senha) > 200 or extensions.crypt(public.fut_senha_limpa(p_senha), r) is distinct from r then
    insert into public.fut_erros (quem) values (p_quem);
    return 'senha';
  end if;
  return 'ok';
end $$;

create or replace function public.fut_elencos_juiz(p_chave text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform public.fut_juiz_exigir(p_chave);
  return (select dados from public.fut_elencos);
end $$;

revoke all on function public.fut_juiz_criar(), public.fut_juiz_exigir(text), public.fut_sala_abrir(text, text, bigint, int), public.fut_sala_gravar(text, text, bigint, text, int),
  public.fut_senha_confere(text, text, text), public.fut_elencos_juiz(text) from public, anon, authenticated;
grant execute on function public.fut_sala_abrir(text, text, bigint, int), public.fut_sala_gravar(text, text, bigint, text, int),
  public.fut_senha_confere(text, text, text), public.fut_elencos_juiz(text) to anon, authenticated;
