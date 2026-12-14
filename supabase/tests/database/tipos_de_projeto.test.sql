-- migration: 20261214120000_tipos_de_projeto.sql
-- Tipos de projeto: os 6 novos (32 a 37), quem inclui e altera, e o tipo desativado.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000ae1', 'projetos-tipos@teste.local', '{}'),
  ('00000000-0000-0000-0000-000000000af1', 'contratos-tipos@teste.local', '{}');
insert into public.usuario_papeis (usuario_id, papel) values
  ('00000000-0000-0000-0000-000000000ae1', 'projetos'),
  ('00000000-0000-0000-0000-000000000af1', 'contratos');

select is((select count(*)::int from public.projetos_padrao), 37, '31 tipos de antes + 6 novos');
select is((select nome || ' / ' || fases || ' / ' || tem_pl from public.projetos_padrao where numero = 37), 'Paisagismo / EP · AP · PR · EX / false', 'Paisagismo sem projeto legal');
select is((select nome from public.projetos_padrao where numero = 32), 'ATP Fundações e Contenções', 'ATP de fundações é o 32');
select ok((select bool_and(ativo) from public.projetos_padrao), 'Todos começam ativos');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000000af1", "role": "authenticated", "aal": "aal1"}', true);
select throws_ok($$ select public.salvar_projeto_padrao(38::smallint, 'Luminotécnico', '', false) $$, '42501', null, 'Perfil Contratos não inclui tipo de projeto');

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000000ae1", "role": "authenticated", "aal": "aal1"}', true);
select lives_ok($$ select public.salvar_projeto_padrao(38::smallint, '  Luminotécnico ', 'EP · PR · EX', false) $$, 'Projetos inclui um tipo novo');
select is((select nome || ' / ' || fases from public.projetos_padrao where numero = 38), 'Luminotécnico / EP · PR · EX', 'O nome é gravado sem os espaços');
select throws_ok($$ select public.salvar_projeto_padrao(39::smallint, 'luminotecnico', '', false) $$, 'P0001', 'Já existe um tipo de projeto com esse nome.', 'Nome repetido (sem acento e maiúscula) é recusado');
select throws_ok($$ select public.salvar_projeto_padrao(100::smallint, 'Outro', '', false) $$, 'P0001', 'O número vai de 1 a 99.', 'Número acima de 99 é recusado');
select throws_ok($$ select public.salvar_projeto_padrao(40::smallint, 'X', '', false) $$, 'P0001', null, 'Nome curto demais é recusado');
select lives_ok($$ select public.salvar_projeto_padrao(34::smallint, 'Túnel de vento', '', false, false) $$, 'Projetos desativa um tipo');
reset role;
select is((select ativo from public.projetos_padrao where numero = 34), false, 'Túnel de vento fica desativado');

select * from finish();
rollback;
