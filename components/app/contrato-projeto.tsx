import { Formulario, CampoEmLinha } from "@/components/app/formulario";
import { JanelaLateral } from "@/components/app/janela-lateral";
import { MudarAreaProjeto, NovoAditivoProjeto, ReajustarProjeto } from "@/components/app/mudancas-projeto";
import { formatarData, agoraNoFuso } from "@/lib/datas";
import { TIPO_ADITIVO, nomeDaEtapa } from "@/lib/projetos";
import { formatarReais } from "@/modules/contratacoes/rotulos";
import { alterarAreaProjeto, marcarParcelaProjeto, reajustarProjeto, registrarAditivoProjeto } from "@/modules/projetos/acoes";
import { paraCalculo, type ContratoProjeto } from "@/modules/projetos/consultas";

const pct = (v: number) => `${String(Math.round(v * 1000) / 1000).replace(".", ",")}%`;
const m2 = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²`;
const precoM2 = (v: number) => `${v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 4 })}/m²`;

// Contrato de projeto (fluxo 4) na tela da contratação: valores, parcelas por disciplina e aditivos.
export function ContratoDeProjeto({ id, p, podeEditar }: { id: string; p: ContratoProjeto; podeEditar: boolean }) {
  const t = p.totais;
  const hoje = agoraNoFuso().data;
  const disciplinas = p.disciplinas.map(paraCalculo);
  return (
    <section className="painel" aria-labelledby="titulo-contrato-projeto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-contrato-projeto" className="subtitulo">Contrato de projeto</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {p.areaM2 != null ? `Por m² · área ${m2(p.areaM2)}` : "Valor fechado"} · {p.origem === "tres_orcamentos" ? "3 orçamentos" : "Orçamento único"} · aceite {p.aceite === "parcela" ? "como parcela paga" : "como marco"} · data-base {formatarData(p.dataBase)}
          </p>
        </div>
        {podeEditar && (
          <span className="flex flex-wrap gap-2">
            {p.areaM2 != null && (
              <JanelaLateral textoBotao="Mudar área" titulo="Mudar a área do contrato" descricao="Recalcula as disciplinas por m² e registra o aditivo.">
                <MudarAreaProjeto acao={alterarAreaProjeto.bind(null, id)} disciplinas={disciplinas} areaAtual={p.areaM2} />
              </JanelaLateral>
            )}
            <JanelaLateral textoBotao="Reajuste INCC" titulo="Reajuste INCC" descricao="Reajuste anual das parcelas em aberto.">
              <ReajustarProjeto acao={reajustarProjeto.bind(null, id)} disciplinas={disciplinas} />
            </JanelaLateral>
            <JanelaLateral textoBotao="Aditivo" titulo="Novo aditivo" descricao="Escopo, prazo ou outro motivo.">
              <NovoAditivoProjeto acao={registrarAditivoProjeto.bind(null, id)} disciplinas={p.disciplinas.map((d) => ({ id: d.id, nome: d.nome }))} />
            </JanelaLateral>
          </span>
        )}
      </div>

      {p.reajusteVencidoEm && (
        <p role="status" className="rounded-xl bg-warn-soft px-3.5 py-2.5 text-[13px] text-warn">
          Reajuste INCC: o contrato fez aniversário em {formatarData(p.reajusteVencidoEm)} e ainda não foi reajustado.
        </p>
      )}

      <dl className="grid grid-cols-4 gap-3 max-lg:grid-cols-2">
        {[
          ["Valor original", formatarReais(t.original)],
          ["Aditivos", formatarReais(t.aditivos)],
          ["Valor atual", formatarReais(t.atual)],
          ["Pago", `${formatarReais(t.pago)} · ${String(t.executado).replace(".", ",")}%`],
          ["Entregue, a pagar", formatarReais(t.entregueAPagar)],
          ["A pagar", formatarReais(t.aPagar)],
        ].map(([r, v]) => (
          <div key={r} className="rounded-xl bg-fill px-3.5 py-2.5">
            <dt className="text-xs font-medium text-faint">{r}</dt>
            <dd className="text-[15px] font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>

      {p.disciplinas.map((d) => {
        const valor = d.parcelas.reduce((a, x) => a + x.valor, 0);
        return (
          <div key={d.id} className="flex flex-col gap-2">
            <h3 className="flex flex-wrap items-baseline justify-between gap-2 text-[14px] font-semibold">
              <span>{d.nome}</span>
              <span className="text-[13px] font-normal text-muted-foreground tabular-nums">
                {d.precoM2 != null && `${precoM2(d.precoM2)} · `}{formatarReais(valor)}{!d.temPL && " · sem projeto legal"}
              </span>
            </h3>
            <div className="overflow-x-auto">
              <table className="tabela text-[13.5px]">
                <caption className="sr-only">Parcelas de {d.nome}</caption>
                <thead>
                  <tr><th scope="col">Etapa</th><th scope="col">%</th><th scope="col">Valor</th><th scope="col">Situação</th>{podeEditar && <th scope="col"><span className="sr-only">Ações</span></th>}</tr>
                </thead>
                <tbody>
                  {d.parcelas.map((x) => {
                    const rotulo = `${nomeDaEtapa(x.etapa)} de ${d.nome}`;
                    return (
                      <tr key={x.id}>
                        <td>{nomeDaEtapa(x.etapa)}{x.origem === "aditivo" && <span className="ml-1.5 selo selo-info">aditivo</span>}</td>
                        <td className="tabular-nums">{x.origem === "aditivo" || x.percentual === 0 ? "—" : pct(x.percentual)}</td>
                        <td className="tabular-nums">{formatarReais(x.valor)}</td>
                        <td>
                          {x.pagaEm ? <span className="selo selo-ok">Paga {formatarData(x.pagaEm)}</span>
                            : x.entregueEm ? <span className="selo selo-alerta">Entregue {formatarData(x.entregueEm)}</span>
                            : <span className="selo selo-neutro">Em aberto</span>}
                        </td>
                        {podeEditar && (
                          <td>
                            <span className="flex flex-wrap justify-end gap-1.5">
                              {!x.entregueEm && (
                                <Formulario acao={marcarParcelaProjeto.bind(null, id, x.id, "entregue")} textoBotao="Entregue" variante="neutro" className="flex" />
                              )}
                              {!x.pagaEm && x.valor > 0 && (
                                <Formulario acao={marcarParcelaProjeto.bind(null, id, x.id, "paga")} textoBotao="Paga" variante="ok" sensivel={`Registra o pagamento de ${rotulo}.`} className="flex items-center gap-1.5">
                                  <CampoEmLinha nome="data" tipo="date" rotulo={`Data do pagamento de ${rotulo}`} padrao={hoje} className="w-[150px]" />
                                </Formulario>
                              )}
                              {x.entregueEm && (
                                <Formulario acao={marcarParcelaProjeto.bind(null, id, x.id, "aberta")} textoBotao="Desfazer" variante="discreto" confirmar={`Voltar ${rotulo} para em aberto? A data de entrega${x.pagaEm ? " e a de pagamento saem" : " sai"}.`} className="flex" />
                              )}
                            </span>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      <div className="flex flex-col gap-2">
        <h3 className="text-[14px] font-semibold">Aditivos ({p.aditivos.length})</h3>
        {p.aditivos.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">Nenhum aditivo. Mudança de área, reajuste INCC e serviço a mais aparecem aqui, com o motivo.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela text-[13.5px]">
              <caption className="sr-only">Histórico de aditivos</caption>
              <thead>
                <tr><th scope="col">Nº</th><th scope="col">Tipo</th><th scope="col">Motivo</th><th scope="col">Valor</th><th scope="col">Data</th></tr>
              </thead>
              <tbody>
                {p.aditivos.map((a) => (
                  <tr key={a.id}>
                    <td className="tabular-nums">{a.numero}</td>
                    <td>{TIPO_ADITIVO[a.tipo] ?? a.tipo}</td>
                    <td>
                      {a.motivo}
                      {a.areaAnterior != null && a.areaNova != null && <span className="block text-xs text-muted-foreground">{m2(a.areaAnterior)} → {m2(a.areaNova)}</span>}
                      {a.percentual != null && <span className="block text-xs text-muted-foreground">{pct(a.percentual)}</span>}
                      {a.descricao && <span className="block text-xs text-muted-foreground">{a.descricao}</span>}
                    </td>
                    <td className="tabular-nums">{formatarReais(a.valor)}</td>
                    <td><span className="block">{formatarData(a.criadoEm.slice(0, 10))}</span><span className="block text-xs text-muted-foreground">{a.autor}</span></td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={3} className="font-semibold">Total dos aditivos</td>
                  <td className="font-semibold tabular-nums">{formatarReais(t.aditivos)}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
