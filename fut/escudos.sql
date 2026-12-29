-- Escudos dos times do Fut Hangover, liberados com o mesmo código dos jogadores. Precisa do banco.sql e do salas.sql antes. Rodar de novo não apaga nada.
--
-- Este repositório é público: a imagem dos escudos NUNCA entra aqui. Ela vai direto para o banco.

create table if not exists public.fut_escudos (
  unico boolean primary key default true check (unico),
  dados text not null,             -- { colunas, nomes, imagem }, comprimido (gzip) e em base64
  mudou_em timestamptz not null default now()
);
alter table public.fut_escudos enable row level security;
revoke all on public.fut_escudos from public, anon, authenticated;

-- A conferência do código e a conta de erros são as de fut_elencos_abrir.
create or replace function public.fut_escudos_abrir(p_senha text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.fut_elencos_abrir(p_senha); d text;
begin
  if r ->> 'dados' is null then return r; end if;
  select dados into d from public.fut_escudos;
  if d is null then return jsonb_build_object('erro', 'desligada'); end if;
  return jsonb_build_object('dados', d);
end $$;

create or replace function public.fut_escudos_juiz(p_chave text)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform public.fut_juiz_exigir(p_chave);
  return (select dados from public.fut_escudos);
end $$;

revoke all on function public.fut_escudos_abrir(text), public.fut_escudos_juiz(text) from public, anon, authenticated;
grant execute on function public.fut_escudos_abrir(text), public.fut_escudos_juiz(text) to anon, authenticated;
