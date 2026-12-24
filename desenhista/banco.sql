-- Galeria do Desenhista: desenhos e sequências do telefone sem fio que os jogadores salvaram.
-- Rode no SQL Editor do Supabase, depois de ranking/banco.sql. Rodar de novo não apaga nada.
--
-- A tabela fica fechada para o navegador: tudo passa pelas três funções do fim do arquivo.
-- Só salva quem tem apelido no ranking. Tira da galeria quem salvou ou quem participou.
--
-- Para tirar qualquer item: Table Editor > galeria > marque "oculto" na linha (dá para voltar atrás), ou apague a linha.
-- Para ocultar tudo que uma pessoa salvou:
--   update public.galeria set oculto = true where salvo_por = 'Fulano';

create table if not exists public.galeria (
  id bigint generated always as identity primary key,
  oculto boolean not null default false,
  legenda text not null,           -- a palavra, ou a frase que deu origem
  salvo_por text not null,         -- como a pessoa se chamava no dia
  criado_em timestamptz not null default now(),
  jogador uuid references public.ranking_jogadores (id) on delete set null,
  autores uuid[] not null,         -- quem participou e tem apelido no ranking
  origem text not null unique,     -- sala e etapa: o mesmo desenho só entra uma vez
  tamanho integer not null,
  -- [{ quem, desenho }] ou, no telefone sem fio, a sequência com { quem, frase } no meio.
  -- O desenho são os traços, no formato de tinta.js; nunca uma imagem ou um endereço.
  partes jsonb not null
);
create index if not exists galeria_jogador on public.galeria (jogador, criado_em);
create index if not exists galeria_criado_em on public.galeria (criado_em);

alter table public.galeria enable row level security;
revoke all on public.galeria from anon, authenticated;

-- Texto de gente: sem caracteres invisíveis e sem espaço sobrando.
create or replace function public.galeria_texto(t text)
returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(coalesce(t, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '\s+', ' ', 'g'));
$$;

-- Salva um desenho ou uma sequência. Responde: ok, repetida, retirada, sem_apelido, calma, cheia ou invalido.
-- Limites: 100 KB por desenho, 40 itens por pessoa e 300 no total por dia, 250 MB na galeria (o plano grátis tem 500 MB).
create or replace function public.galeria_guardar(p_segredo text, p_origem text, p_legenda text, p_partes jsonb)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_apelido text;
  v_legenda text := public.galeria_texto(p_legenda);
  v_parte jsonb;
  v_partes jsonb := '[]';
  v_quem text;
  v_frase text;
  v_desenhos integer := 0;
  v_autores uuid[];
begin
  if length(coalesce(p_origem, '')) not between 3 and 60 or length(v_legenda) > 90
     or p_partes is null or jsonb_typeof(p_partes) <> 'array' or jsonb_array_length(p_partes) not between 1 and 7 then
    return 'invalido';
  end if;
  for v_parte in select value from jsonb_array_elements(p_partes) loop
    if jsonb_typeof(v_parte) <> 'object' then return 'invalido'; end if;
    v_quem := public.galeria_texto(v_parte ->> 'quem');
    if length(v_quem) not between 1 and 16 then return 'invalido'; end if;
    if v_parte ? 'desenho' then
      if length(coalesce(v_parte ->> 'desenho', '')) not between 6 and 100000 or v_parte ->> 'desenho' !~ '^[!#][A-Za-z0-9_!#-]+$' then return 'invalido'; end if;
      v_desenhos := v_desenhos + 1;
      v_partes := v_partes || jsonb_build_object('quem', v_quem, 'desenho', v_parte ->> 'desenho');
    else
      v_frase := public.galeria_texto(v_parte ->> 'frase');
      if length(v_frase) not between 1 and 90 then return 'invalido'; end if;
      v_partes := v_partes || jsonb_build_object('quem', v_quem, 'frase', v_frase);
    end if;
  end loop;
  if v_desenhos = 0 then return 'invalido'; end if;

  select id, apelido into v_id, v_apelido from public.ranking_jogadores
  where segredo = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex') for update;
  if v_id is null then return 'sem_apelido'; end if;
  if exists (select 1 from public.galeria where origem = p_origem) then
    return case when exists (select 1 from public.galeria where origem = p_origem and oculto) then 'retirada' else 'repetida' end;
  end if;
  if (select count(*) from public.galeria where jogador = v_id and criado_em > now() - interval '1 day') >= 40 then return 'calma'; end if;
  if (select count(*) from public.galeria where criado_em > now() - interval '1 day') >= 300
     or (select coalesce(sum(tamanho), 0) from public.galeria) > 250000000 then
    return 'cheia';
  end if;
  select coalesce(array_agg(j.id), '{}') into v_autores from public.ranking_jogadores j
  where j.apelido in (select value ->> 'quem' from jsonb_array_elements(v_partes));
  insert into public.galeria (legenda, salvo_por, jogador, autores, origem, tamanho, partes)
  values (v_legenda, v_apelido, v_id, v_autores, p_origem, length(v_partes::text), v_partes);
  return 'ok';
exception when unique_violation then
  return 'repetida';
end $$;

-- Doze itens por vez, do mais novo para o mais antigo. p_antes: o id do último que já apareceu.
create or replace function public.galeria_ver(p_antes bigint default null, p_segredo text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  with eu as (select id from public.ranking_jogadores where segredo = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex'))
  select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc), '[]'::jsonb) from (
    select g.id, g.legenda, g.salvo_por, g.criado_em, g.partes,
      exists (select 1 from eu where eu.id = g.jogador or eu.id = any (g.autores)) as meu
    from public.galeria g
    where not g.oculto and (p_antes is null or g.id < p_antes)
    order by g.id desc limit 12) t;
$$;

-- Tira da galeria. Vale para quem salvou e para quem participou. A linha fica no banco, oculta.
create or replace function public.galeria_tirar(p_segredo text, p_id bigint)
returns text language plpgsql security definer set search_path = '' as $$
begin
  update public.galeria g set oculto = true from public.ranking_jogadores j
  where g.id = p_id and (j.id = g.jogador or j.id = any (g.autores))
    and j.segredo = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex');
  return case when found then 'ok' else 'invalido' end;
end $$;

revoke all on function public.galeria_texto(text), public.galeria_guardar(text, text, text, jsonb), public.galeria_ver(bigint, text), public.galeria_tirar(text, bigint) from public, anon, authenticated;
grant execute on function public.galeria_guardar(text, text, text, jsonb), public.galeria_ver(bigint, text), public.galeria_tirar(text, bigint) to anon, authenticated;
