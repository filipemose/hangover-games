-- Ranking do Hangover Games. Rode uma vez no SQL Editor do Supabase. Rodar de novo não apaga nada.
--
-- As tabelas ficam fechadas para o navegador: tudo passa pelas funções liberadas no fim do arquivo.
-- Cada navegador é reconhecido por um segredo que só ele guarda, e um apelido pode ter vários navegadores.
-- Aqui fica apenas o resumo (sha256) desse segredo.

create table if not exists public.ranking_jogadores (
  id uuid primary key default gen_random_uuid(),
  apelido text not null,
  chave text not null unique,      -- apelido sem acento, espaço nem maiúscula: "João" e "joao" são o mesmo
  segredo text not null unique,    -- do navegador que criou; quem manda é ranking_aparelhos
  criado_em timestamptz not null default now()
);

create table if not exists public.ranking_pontos (
  id bigint generated always as identity primary key,
  jogador uuid not null references public.ranking_jogadores (id) on delete cascade,
  jogo text not null,
  pontos integer not null,
  partida text not null,           -- a mesma partida só conta uma vez por jogador
  dia date not null,               -- o dia no relógio de quem jogou
  criado_em timestamptz not null default now(),
  unique (jogador, jogo, partida)
);
create index if not exists ranking_pontos_jogo_dia on public.ranking_pontos (jogo, dia);

alter table public.ranking_jogadores enable row level security;
alter table public.ranking_pontos enable row level security;
revoke all on public.ranking_jogadores, public.ranking_pontos from anon, authenticated;

-- Os aparelhos (navegadores) de cada jogador. O primeiro nasce com o apelido; os outros entram pelo botão "Sou eu".
create table if not exists public.ranking_aparelhos (
  segredo text primary key,
  jogador uuid not null references public.ranking_jogadores (id) on delete cascade,
  criado_em timestamptz not null default now()
);
create index if not exists ranking_aparelhos_jogador on public.ranking_aparelhos (jogador);
alter table public.ranking_aparelhos enable row level security;
revoke all on public.ranking_aparelhos from anon, authenticated;
-- apelidos criados antes desta tabela
insert into public.ranking_aparelhos (segredo, jogador) select segredo, id from public.ranking_jogadores on conflict do nothing;

create or replace function public.ranking_resumo(p_segredo text)
returns text language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex');
$$;
-- O jogador deste navegador, ou nulo.
create or replace function public.ranking_quem(p_segredo text)
returns uuid language sql stable security definer set search_path = '' as $$
  select jogador from public.ranking_aparelhos where segredo = public.ranking_resumo(p_segredo);
$$;
-- Apelido sem caracteres invisíveis nem espaço sobrando, e a chave que diz se dois são o mesmo.
create or replace function public.ranking_nome(p_apelido text)
returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(coalesce(p_apelido, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '\s+', ' ', 'g'));
$$;
create or replace function public.ranking_chave(p_nome text)
returns text language sql immutable set search_path = '' as $$
  select replace(translate(lower(p_nome), 'áàâãäéèêëíìîïóòôõöúùûüçñÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ', 'aaaaaeeeeiiiiooooouuuucnaaaaaeeeeiiiiooooouuuucn'), ' ', '');
$$;

-- Cria o apelido ou troca o de quem já tem. Responde: ok, ocupado ou invalido.
create or replace function public.ranking_apelido(p_segredo text, p_apelido text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := public.ranking_nome(p_apelido);
  v_chave text := public.ranking_chave(v_nome);
  v_resumo text := public.ranking_resumo(p_segredo);
  v_id uuid;
begin
  if length(coalesce(p_segredo, '')) not between 32 and 64 or v_chave in ('', 'alguem') or length(v_nome) > 16 then
    return 'invalido';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_resumo, 0));  -- duas abas do mesmo navegador ao mesmo tempo
  v_id := public.ranking_quem(p_segredo);
  if v_id is null then
    insert into public.ranking_jogadores (apelido, chave, segredo) values (v_nome, v_chave, v_resumo) returning id into v_id;
    insert into public.ranking_aparelhos (segredo, jogador) values (v_resumo, v_id);
  else
    update public.ranking_jogadores set apelido = v_nome, chave = v_chave where id = v_id;
  end if;
  return 'ok';
exception when unique_violation then
  return 'ocupado';
end $$;

-- "Sou eu": este navegador passa a usar um apelido que já existe, com os pontos dele. Sem senha, por escolha:
-- é um site entre amigos. Os outros aparelhos do apelido continuam valendo. Responde: ok, livre ou invalido.
create or replace function public.ranking_sou_eu(p_segredo text, p_apelido text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if length(coalesce(p_segredo, '')) not between 32 and 64 then return 'invalido'; end if;
  select id into v_id from public.ranking_jogadores where chave = public.ranking_chave(public.ranking_nome(p_apelido));
  if v_id is null then return 'livre'; end if;
  insert into public.ranking_aparelhos (segredo, jogador) values (public.ranking_resumo(p_segredo), v_id)
  on conflict (segredo) do update set jogador = excluded.jogador;
  return 'ok';
end $$;

-- Guarda o resultado de uma partida. Responde: ok, repetida, sem_apelido, calma ou invalido.
-- Os limites barram os absurdos. Quem sabe programar ainda consegue mandar um resultado falso dentro deles.
create or replace function public.ranking_pontuar(p_segredo text, p_jogo text, p_pontos integer, p_partida text, p_dia date)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_jogador uuid;
  v_partida text := case when p_jogo = 'escala' then p_dia::text else p_partida end;  -- Escala: uma por dia
  v_teto integer := case p_jogo when 'escala' then 500 when 'geogover' then 30000 when 'desenhista' then 1 end;
begin
  if v_teto is null or p_pontos is null or p_pontos < 0 or p_pontos > v_teto
     or p_dia is null or abs(p_dia - (now() at time zone 'UTC')::date) > 1
     or length(coalesce(v_partida, '')) not between 1 and 40 then
    return 'invalido';
  end if;
  select id into v_jogador from public.ranking_jogadores
  where id = public.ranking_quem(p_segredo) for update;
  if v_jogador is null then return 'sem_apelido'; end if;
  if exists (select 1 from public.ranking_pontos where jogador = v_jogador and jogo = p_jogo and partida = v_partida) then
    return 'repetida';
  end if;
  if p_jogo <> 'escala' and (
    exists (select 1 from public.ranking_pontos where jogador = v_jogador and jogo = p_jogo and criado_em > now() - interval '20 seconds')
    or (select count(*) from public.ranking_pontos where jogador = v_jogador and jogo = p_jogo and criado_em > now() - interval '1 day') >= 100
  ) then
    return 'calma';
  end if;
  insert into public.ranking_pontos (jogador, jogo, pontos, partida, dia) values (v_jogador, p_jogo, p_pontos, v_partida, p_dia);
  return 'ok';
end $$;

-- Os 50 primeiros de um jogo e a posição de quem pergunta. Período: hoje, semana (começa na segunda) ou geral.
create or replace function public.ranking_ver(p_jogo text, p_periodo text, p_dia date, p_segredo text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with soma as (
    select jogador, sum(pontos) as pontos, count(*) as partidas, max(criado_em) as ultima
    from public.ranking_pontos
    where jogo = p_jogo and case p_periodo
      when 'hoje' then dia = p_dia
      when 'semana' then dia >= date_trunc('week', p_dia::timestamp)::date and dia < date_trunc('week', p_dia::timestamp)::date + 7
      when 'geral' then true
      else false end
    group by jogador
  ), lista as (
    select rank() over (order by s.pontos desc) as pos, j.apelido, s.pontos, s.partidas, s.ultima,
      coalesce(j.id = public.ranking_quem(p_segredo), false) as eu
    from soma s join public.ranking_jogadores j on j.id = s.jogador
  )
  select jsonb_build_object(
    'total', (select count(*) from lista),
    'eu', (select to_jsonb(l) - 'ultima' from lista l where l.eu),
    'linhas', coalesce((select jsonb_agg(to_jsonb(t) - 'ultima' order by t.pos, t.ultima) from (select * from lista order by pos, ultima limit 50) t), '[]'::jsonb));
$$;

revoke all on function public.ranking_resumo(text), public.ranking_quem(text), public.ranking_nome(text), public.ranking_chave(text) from public, anon, authenticated;
revoke all on function public.ranking_apelido(text, text), public.ranking_sou_eu(text, text), public.ranking_pontuar(text, text, integer, text, date), public.ranking_ver(text, text, date, text) from public;
grant execute on function public.ranking_apelido(text, text), public.ranking_sou_eu(text, text), public.ranking_pontuar(text, text, integer, text, date), public.ranking_ver(text, text, date, text) to anon, authenticated;
