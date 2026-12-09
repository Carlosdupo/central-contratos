# Trilha de Projetos: contratos por m², parcelas, mudança de área, INCC, aditivos e lista da obra

**Branch `trilha-projetos`, a partir do `main` (6163889).** Decisão de regra em `docs/adr/0007-trilha-projetos.md`.

## O que mudou
- **Trilha própria para o setor de Projetos (fluxo 4).** Quem tem o perfil Contratos, ao clicar em "Nova contratação", abre a contratação de projeto, não a da obra. O coordenador continua na trilha da obra, sem mudança. Etapas:
  1. Abertura pelo setor de Projetos
  2. Aprovação da direção
  3. Contrato no Sienge e minuta
  4. Assinaturas, marcadas à mão, sem Clicksign por enquanto
  5. Contrato ativo
- **Abertura:**
  - Obra, objeto, fornecedor, origem (3 orçamentos ou orçamento único).
  - Valor por área × R$/m² ou valor fechado.
  - Aceite como marco ou como parcela paga.
  - % das etapas de pagamento (modelo EP 10, AP 15, PL 7,5 + 7,5, PR 25, EX 35).
  - Disciplinas da lista-padrão; disciplina sem projeto legal passa a parte do PL para o PR.
- **Contrato de projeto** (na página da contratação):
  - Valores: original, aditivos, atual, pago, entregue a pagar, a pagar e % executado.
  - Parcelas por disciplina, com Entregue, Paga (com data) e Desfazer.
  - **Mudança de área** com prévia: parcela entregue ou paga fica pelo valor antigo, o resto se redistribui pelos % e a diferença vira aditivo.
  - **Reajuste INCC** só sobre o que está em aberto, com aviso de aniversário sem reajuste.
  - **Aditivos** (escopo, prazo, outro) com motivo, histórico e total.
- **Menu Projetos** (Contratos, Direção, administrador):
  - Painel de projetos: totais, contratos, reajustes vencidos, fechados sem contrato.
  - Lista de projetos da obra: 30 projetos do ConstruManager + ATP, com situação (falta, em contratação, contratado, fechado sem contrato, não se aplica).
- **Ajustes no que já existia:**
  - Pendências e painel de suprimentos reconhecem a assinatura pela chave da etapa (`assinaturas`), não pelo número 9.
  - Na trilha de projeto, o aviso de contrato ativo vai para o perfil Contratos.
  - Contratos pode cancelar contratação de projeto.

## Como foi testado
- `npm run lint`, `npm run typecheck`, `npm test` (227 testes, incluindo 10 de cálculo e 7 de tela e agente): passam.
- Banco: `trilha_projetos.test.sql` passa (36 asserções), rodado com `npm run test:db:remoto` dentro de transação desfeita.
- **Os outros 35 arquivos de teste do banco passam com esta migration aplicada dentro da transação**, menos 1 asserção que já falha sem ela (abaixo).
- Falha que já existia: `fase_7_seguranca.test.sql` nº 4 acusa `app.pode_na_obra` executável pelo usuário logado. Falha igual sem esta migration; fica para uma correção à parte.

## Atenção
- **A migration `20261209120000_trilha_projetos.sql` AINDA NÃO FOI APLICADA.** Ordem: backup, `npm run db:push`, depois o app. Depois de aplicar, apagar a linha `-- migration:` do topo de `trilha_projetos.test.sql`.
- **Falta a passada no navegador com dados reais**, com um usuário de cada perfil (Contratos abre, Direção aprova, coordenador só vê).
- Fica para depois: Clicksign na etapa de assinaturas, aditivo que reduz escopo, incluir disciplina em contrato aberto e ligação com as medições do Sienge.
