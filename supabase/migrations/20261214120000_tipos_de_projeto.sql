-- Tipos de projeto: o setor de Projetos (perfil Projetos) e o administrador mantêm a lista-padrão pela tela
-- Projetos → Tipos de projeto (incluir, corrigir nome e fases, desativar). Decisão de 14/12/2026 (ADR 0007).
-- E os 6 tipos pedidos pelo setor (32 a 37).

-- Tipo desativado some da abertura e da lista das obras, mas continua nos contratos e nos itens que já o usam.
alter table public.projetos_padrao add column ativo boolean not null default true;

create trigger auditar_projetos_padrao after insert or update or delete on public.projetos_padrao
  for each row execute function app.auditar();

insert into public.projetos_padrao (numero, nome, fases, tem_pl) values
  (32, 'ATP Fundações e Contenções', 'Contrato separado', false),
  (33, 'Análise dinâmica', '', false),
  (34, 'Túnel de vento', '', false),
  (35, 'Assessoria técnica / Projeto de garagem', 'EP · AP · PR · EX', false),
  (36, 'Fachada ventilada', 'EP · AP · PR · EX', false),
  (37, 'Paisagismo', 'EP · AP · PR · EX', false);

-- Inclui (número novo) ou altera (número existente) um tipo de projeto.
create function public.salvar_projeto_padrao(p_numero smallint, p_nome text, p_fases text, p_tem_pl boolean, p_ativo boolean default true) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_nome text := btrim(coalesce(p_nome, ''));
  v_fases text := btrim(coalesce(p_fases, ''));
begin
  if not (app.tem_papel('projetos') or app.admin_verificado()) then
    raise exception 'Só o setor de Projetos ou o administrador altera os tipos de projeto.' using errcode = '42501';
  end if;
  if p_numero is null or p_numero not between 1 and 99 then raise exception 'O número vai de 1 a 99.' using errcode = 'P0001'; end if;
  if length(v_nome) not between 2 and 80 then raise exception 'Escreva o nome do projeto (2 a 80 letras).' using errcode = 'P0001'; end if;
  if length(v_fases) > 80 then raise exception 'As fases cabem em até 80 letras.' using errcode = 'P0001'; end if;
  if exists (select 1 from public.projetos_padrao where numero <> p_numero and lower(app.sem_acento(nome)) = lower(app.sem_acento(v_nome))) then
    raise exception 'Já existe um tipo de projeto com esse nome.' using errcode = 'P0001';
  end if;
  insert into public.projetos_padrao (numero, nome, fases, tem_pl, ativo)
  values (p_numero, v_nome, v_fases, coalesce(p_tem_pl, false), coalesce(p_ativo, true))
  on conflict (numero) do update set nome = excluded.nome, fases = excluded.fases, tem_pl = excluded.tem_pl, ativo = excluded.ativo;
end $$;
revoke all on function public.salvar_projeto_padrao(smallint, text, text, boolean, boolean) from public, anon;
grant execute on function public.salvar_projeto_padrao(smallint, text, text, boolean, boolean) to authenticated;
