# ADR 0007: Trilha do setor de Projetos (fluxo 4)

Data: 09/12/2026 · Situação: proposta (aguarda aprovação)

O setor de Projetos pediu, em 08/12/2026, para controlar os contratos de projeto dentro do Nexus. Eles querem acompanhar as mudanças de área que mudam o valor e mapear os aditivos. Em 09/12 ficou decidido que a trilha fica dentro do Nexus Contratos. O perfil **Contratos** é o setor de Projetos: quando ele abre uma contratação nova, segue a trilha dele, não a da obra.

1. **Fluxo 4, curto.** São cinco etapas:
   - **Abertura:** feita pelo setor de Projetos; já conclui a etapa.
   - **Aprovação da direção:** papel `direcao`, que é o Felipe.
   - **Contrato no Sienge e minuta:** feito por Contratos. Pede o código do contrato, como no fluxo 2.
   - **Assinaturas:** registradas por Contratos num checklist (fornecedor, direção e Projetos). Ainda não usa a Clicksign.
   - **Contrato ativo:** a contratação fica `liberada`.

   Não tem cotação, autorização de Suprimentos, documentação nem integração. Quem é só coordenador continua no fluxo 2 e no fluxo 3. Quem tem os dois perfis escolhe pelo link.
2. **Valor do contrato:**
   - O valor por m² é a área × R$/m² de cada disciplina. Arquitetura e estrutura usam um só R$/m². Os complementares usam um R$/m² por disciplina. Também é possível fechar por valor fechado.
   - As parcelas seguem as etapas de pagamento. O modelo é EP 10, AP 15, PL 7,5 + 7,5, PR 25 e EX 35, mas pode ser negociado em cada contrato. A soma precisa dar 100.
   - Cada parcela é o valor da disciplina × o %, em centavos. A última parcela fica com a sobra.
   - Quando a disciplina não tem projeto legal, os % do PL passam para o PR.
   - O aceite de proposta pode ser só um marco ou uma parcela paga, que entra como etapa "Aceite".
3. **Mudança de área.** Cada disciplina por m² muda (área nova − área atual) × R$/m².
   - A parcela **entregue ou paga fica pelo valor antigo**. A diferença se divide entre as parcelas em aberto, pelos %.
   - Se a mudança deixar alguma parcela negativa, ela é recusada.
   - A diferença total vira **aditivo**, com o motivo, a área anterior e a área nova.
4. **Reajuste INCC.** Vale só para as parcelas em aberto, e o R$/m² também é reajustado. O painel avisa quando o contrato faz aniversário da data-base sem reajuste.
5. **Aditivos.** Têm número sequencial por contrato, tipo, motivo da lista, descrição, valor e autor.
   - Um aditivo de escopo vira uma parcela própria da disciplina e não entra na redistribuição por área.
   - O total dos aditivos aparece no fim do histórico.
6. **Lista da obra.** São os 30 projetos da Lista Mestra do ConstruManager (obra Block) mais a ATP de estrutura, que é um contrato separado.
   - A situação de cada projeto vem do contrato: "em contratação" enquanto a contratação está em andamento e "contratado" depois que fica ativa.
   - Sem contrato, Projetos marca "não se aplica" ou "fechado sem contrato". O fechado sem contrato guarda fornecedor, valor, data e se foi pago, e **entra nos totais**.
7. **Acesso.**
   - Só o perfil Contratos grava (abre, marca parcelas, muda área, reajusta, registra aditivos, marca a lista e cancela o fluxo 4).
   - A direção aprova a etapa dela.
   - Lê quem vê a obra, com a mesma regra das contratações.
   - As tabelas novas têm RLS só de leitura. A gravação passa pelas funções `security definer` e pelas Server Actions com `exigirPapel("contratos")` e Zod. Toda tabela nova é auditada.
8. **Ajustes no que já existia:**
   - O contador de pendências e o painel de Suprimentos passam a reconhecer a assinatura pela chave da etapa (`assinaturas`), não pelo número 9.
   - O aviso de liberação no fluxo 4 diz "contrato de projeto ativo" e vai para Contratos, não para a obra.
9. **Pendentes:**
   - Clicksign na etapa de assinaturas, quando ela entrar na `main`.
   - Aditivo que **reduz** escopo. Hoje só existe redução de valor por área ou reajuste negativo.
   - Inclusão de disciplina nova num contrato já aberto.
   - Integração com as medições do Sienge.

## Revisão de 10/12/2026

- **Perfil próprio.** A trilha passa a ser do perfil novo **Projetos** (`papel = 'projetos'`; Eduarda), não mais do perfil Contratos (Pamela). Onde este documento diz "Contratos" como dono da trilha (itens 1, 7 e 8), leia "Projetos". O perfil Projetos vê as obras como Contratos e Direção (`app.pode_ver_obra`). Contratos volta a ver só a trilha da obra. Migrations `20261210120000_papel_projetos.sql` (valor do enum) e `20261210121000_trilha_projetos_perfil.sql`.
- **Sem aprovação da direção até a Clicksign.** Na abertura, a etapa "Aprovação da direção" fica **pulada** e o contrato no Sienge começa na hora. Quando a Clicksign entrar, a assinatura da direção pelo envelope faz esse papel, e a etapa volta a ser exigida (nova migration).

## Revisão de 14/12/2026

- **Tipos de projeto pela tela.** A lista-padrão deixa de ser fixa: em Projetos → Tipos de projeto, o perfil Projetos e o administrador incluem tipos novos (número de 1 a 99, nome, fases, se tem PL), corrigem nome e fases e desativam. Tipo desativado sai da abertura e só aparece na lista da obra que já tem contrato ou marcação dele; nada é apagado. A gravação passa por `salvar_projeto_padrao` (security definer) e a tabela passa a ser auditada. Migration `20261214120000_tipos_de_projeto.sql`.
- Entraram os tipos 32 a 37 pedidos pelo setor: ATP Fundações e Contenções (contrato separado), Análise dinâmica, Túnel de vento, Assessoria técnica / Projeto de garagem, Fachada ventilada e Paisagismo (sem projeto legal).
- **Parcelas editáveis na abertura.** O modelo EP · AP · PL · PR · EX é só o ponto de partida: o setor renomeia, inclui (até 12) e remove parcelas, e divide igual (ex.: o arquitetônico em 8 parcelas de 12,5% com os marcos da proposta). Cada parcela tem a marca "PL" (é do projeto legal); disciplina sem projeto legal não recebe essas parcelas e o % vai para o PR ou, sem PR, para a última. Sem a marca, vale o nome começando com "PL". Migration `20261214130000_parcelas_editaveis.sql`.
