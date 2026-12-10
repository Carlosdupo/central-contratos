import type { Metadata } from "next";
import Link from "next/link";
import { exigirPapel } from "@/modules/acesso/sessao";
import { painelDeProjetos } from "@/modules/projetos/consultas";
import { formatarReais } from "@/modules/contratacoes/rotulos";
import { formatarData } from "@/lib/datas";

export const metadata: Metadata = { title: "Projetos" };

const somar = (vs: number[]) => Math.round(vs.reduce((a, v) => a + Math.round(v * 100), 0)) / 100;

// Painel do setor de Projetos: contratos de projeto (fluxo 4), parcelas pagas e a pagar, aditivos e fechados sem contrato.
export default async function PaginaProjetos() {
  const usuario = await exigirPapel("contratos", "direcao", "admin");
  const { contratos, semContrato } = await painelDeProjetos();
  const ativos = contratos.filter((c) => c.situacao === "liberada");
  const emContratacao = contratos.filter((c) => c.situacao === "em_andamento");
  const contratado = somar([...contratos.map((c) => c.totais.atual), ...semContrato.map((s) => s.valor)]);
  const pago = somar([...contratos.map((c) => c.totais.pago), ...semContrato.filter((s) => s.pago).map((s) => s.valor)]);
  const aditivos = somar(contratos.map((c) => c.totais.aditivos));
  const entregueAPagar = somar(contratos.map((c) => c.totais.entregueAPagar));
  const reajustes = contratos.filter((c) => c.reajusteVencidoEm);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="titulo">Projetos</h1>
          <p className="mt-1 max-w-[66ch] text-muted-foreground">Contratos de projeto, parcelas, aditivos e o que falta contratar em cada obra.</p>
        </div>
        <span className="flex flex-wrap gap-2">
          <Link href="/projetos/lista" className="botao">Lista de projetos por obra</Link>
          {usuario.papeis.includes("contratos") && <Link href="/contratacoes/nova?trilha=projeto" className="botao botao-primario">Nova contratação de projeto</Link>}
        </span>
      </div>

      <dl className="grid grid-cols-3 gap-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
        {[
          ["Contratos ativos", String(ativos.length), `${emContratacao.length} em contratação`],
          ["Valor contratado", formatarReais(contratado), `com ${semContrato.length} fechado(s) sem contrato`],
          ["Aditivos", formatarReais(aditivos), `${contratos.reduce((a, c) => a + c.aditivos, 0)} aditivo(s)`],
          ["Pago", formatarReais(pago), contratado > 0 ? `${String(Math.round((pago / contratado) * 1000) / 10).replace(".", ",")}% do contratado` : ""],
          ["A pagar", formatarReais(somar([contratado, -pago])), ""],
          ["Entregue, a pagar", formatarReais(entregueAPagar), "projeto entregue, pagamento pendente"],
        ].map(([r, v, n]) => (
          <div key={r} className="painel gap-1 py-3.5">
            <dt className="text-xs font-medium text-faint">{r}</dt>
            <dd className="text-[22px] font-semibold tabular-nums">{v}</dd>
            {n && <dd className="text-xs text-muted-foreground">{n}</dd>}
          </div>
        ))}
      </dl>

      {reajustes.length > 0 && (
        <section className="painel" aria-labelledby="titulo-reajustes">
          <h2 id="titulo-reajustes" className="subtitulo">Reajuste INCC vencido</h2>
          <ul className="lista-agrupada text-[14px]">
            {reajustes.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-2 px-3.5 py-2.5">
                <Link href={`/contratacoes/${c.id}`} className="font-medium text-primary">{c.codigo} · {c.servico}</Link>
                <span className="text-muted-foreground">{c.obra} · aniversário em {formatarData(c.reajusteVencidoEm!)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="painel" aria-labelledby="titulo-contratos">
        <h2 id="titulo-contratos" className="subtitulo">Contratos de projeto</h2>
        {contratos.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">Nenhum contrato de projeto ainda. O setor de Projetos abre em &ldquo;Nova contratação de projeto&rdquo;.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela text-[13.5px]">
              <caption className="sr-only">Contratos de projeto, com valores</caption>
              <thead>
                <tr>
                  <th scope="col">Contrato</th><th scope="col">Obra</th><th scope="col">Situação</th>
                  <th scope="col">Valor atual</th><th scope="col">Aditivos</th><th scope="col">Pago</th><th scope="col">A pagar</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/contratacoes/${c.id}`} className="font-medium text-primary">{c.codigo}</Link>
                      <span className="block">{c.servico}</span>
                      <span className="block text-xs text-muted-foreground">{c.fornecedor ?? "—"} · {c.disciplinas} disciplina(s)</span>
                    </td>
                    <td>{c.obra}</td>
                    <td>
                      {c.situacao === "liberada"
                        ? c.totais.aPagar === 0 ? <span className="selo selo-ok">Concluído</span> : <span className="selo selo-ok">Ativo</span>
                        : <span className="selo selo-info">{c.etapaAtual ?? "Em contratação"}</span>}
                    </td>
                    <td className="tabular-nums">{formatarReais(c.totais.atual)}</td>
                    <td className="tabular-nums">{c.aditivos > 0 ? `${formatarReais(c.totais.aditivos)} (${c.aditivos})` : "—"}</td>
                    <td className="tabular-nums">{formatarReais(c.totais.pago)}<span className="block text-xs text-muted-foreground">{String(c.totais.executado).replace(".", ",")}%</span></td>
                    <td className="tabular-nums">{formatarReais(c.totais.aPagar)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {semContrato.length > 0 && (
        <section className="painel" aria-labelledby="titulo-sem-contrato">
          <h2 id="titulo-sem-contrato" className="subtitulo">Fechados sem contrato</h2>
          <div className="overflow-x-auto">
            <table className="tabela text-[13.5px]">
              <caption className="sr-only">Projetos fechados sem contrato</caption>
              <thead><tr><th scope="col">Projeto</th><th scope="col">Obra</th><th scope="col">Fornecedor</th><th scope="col">Data</th><th scope="col">Valor</th><th scope="col">Pago</th></tr></thead>
              <tbody>
                {semContrato.map((s) => (
                  <tr key={`${s.obraId}-${s.projeto}`}>
                    <td>{s.projeto}</td><td>{s.obra}</td><td>{s.fornecedor}</td><td>{s.data ? formatarData(s.data) : "—"}</td>
                    <td className="tabular-nums">{formatarReais(s.valor)}</td>
                    <td>{s.pago ? <span className="selo selo-ok">Pago</span> : <span className="selo selo-alerta">A pagar</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
