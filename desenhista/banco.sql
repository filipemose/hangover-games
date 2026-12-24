-- Galeria "Melhores desenhos" do Desenhista. Rode no SQL Editor do Supabase, depois de ranking/banco.sql.
-- Rodar de novo não apaga nada.
--
-- A tabela fica fechada para o navegador: tudo passa pelas três funções do fim do arquivo.
-- Só guarda quem tem apelido no ranking, e cada um só tira os próprios desenhos.
--
-- Para tirar um desenho da galeria: Table Editor > desenhos > marque "oculto" na linha (dá para voltar atrás),
-- ou apague a linha. Para ocultar tudo de uma pessoa:
--   update public.desenhos set oculto = true where apelido = 'Fulano';

create table if not exists public.desenhos (
  id bigint generated always as identity primary key,
  oculto boolean not null default false,
  legenda text not null,           -- a palavra, ou a frase do telefone sem fio
  apelido text not null,           -- como a pessoa se chamava no dia
  votos integer not null,
  criado_em timestamptz not null default now(),
  jogador uuid references public.ranking_jogadores (id) on delete set null,
  partida text not null unique,    -- cada partida elege um desenho só
  desenho text not null            -- os traços, no formato de tinta.js; nunca é uma imagem ou um endereço
);
create index if not exists desenhos_jogador on public.desenhos (jogador, criado_em);
create index if not exists desenhos_criado_em on public.desenhos (criado_em);

alter table public.desenhos enable row level security;
revoke all on public.desenhos from anon, authenticated;

-- Guarda o desenho eleito. Responde: ok, repetida, sem_apelido, calma, cheia ou invalido.
-- Os limites impedem encher o banco: 100 KB por desenho, 30 por pessoa e 200 no total por dia, 2.000 na galeria.
create or replace function public.desenho_guardar(p_segredo text, p_partida text, p_legenda text, p_desenho text, p_votos integer)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_apelido text;
  v_legenda text := btrim(regexp_replace(regexp_replace(coalesce(p_legenda, ''), '[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]', '', 'g'), '\s+', ' ', 'g'));
begin
  if length(coalesce(p_partida, '')) not between 3 and 40 or length(v_legenda) > 90
     or p_votos is null or p_votos not between 0 and 10
     or length(coalesce(p_desenho, '')) not between 6 and 100000 or p_desenho !~ '^[!#][A-Za-z0-9_!#-]+$' then
    return 'invalido';
  end if;
  select id, apelido into v_id, v_apelido from public.ranking_jogadores
  where segredo = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex') for update;
  if v_id is null then return 'sem_apelido'; end if;
  if exists (select 1 from public.desenhos where partida = p_partida) then return 'repetida'; end if;
  if exists (select 1 from public.desenhos where jogador = v_id and criado_em > now() - interval '30 seconds')
     or (select count(*) from public.desenhos where jogador = v_id and criado_em > now() - interval '1 day') >= 30 then
    return 'calma';
  end if;
  if (select count(*) from public.desenhos where criado_em > now() - interval '1 day') >= 200
     or (select count(*) from public.desenhos) >= 2000 then
    return 'cheia';
  end if;
  insert into public.desenhos (legenda, apelido, votos, jogador, partida, desenho)
  values (v_legenda, v_apelido, p_votos, v_id, p_partida, p_desenho);
  return 'ok';
exception when unique_violation then
  return 'repetida';
end $$;

-- Doze desenhos por vez, do mais novo para o mais antigo. p_antes: o id do último que já apareceu.
create or replace function public.desenho_ver(p_antes bigint default null, p_segredo text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc), '[]'::jsonb) from (
    select d.id, d.legenda, d.apelido, d.votos, d.criado_em, d.desenho,
      coalesce(j.segredo = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex'), false) as meu
    from public.desenhos d left join public.ranking_jogadores j on j.id = d.jogador
    where not d.oculto and (p_antes is null or d.id < p_antes)
    order by d.id desc limit 12) t;
$$;

-- Tira da galeria um desenho de quem pede. A linha fica no banco, oculta.
create or replace function public.desenho_tirar(p_segredo text, p_id bigint)
returns text language plpgsql security definer set search_path = '' as $$
begin
  update public.desenhos d set oculto = true from public.ranking_jogadores j
  where d.id = p_id and j.id = d.jogador and j.segredo = encode(sha256(convert_to(coalesce(p_segredo, ''), 'UTF8')), 'hex');
  return case when found then 'ok' else 'invalido' end;
end $$;

revoke all on function public.desenho_guardar(text, text, text, text, integer), public.desenho_ver(bigint, text), public.desenho_tirar(text, bigint) from public;
grant execute on function public.desenho_guardar(text, text, text, text, integer), public.desenho_ver(bigint, text), public.desenho_tirar(text, bigint) to anon, authenticated;
