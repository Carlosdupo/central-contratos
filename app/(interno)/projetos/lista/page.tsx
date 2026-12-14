import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { exigirPapel } from "@/modules/acesso/sessao";
import { listaDaObra, obrasAtivas, type SituacaoItemObra } from "@/modules/projetos/consultas";
import { marcarProjetoObra } from "@/modules/projetos/acoes";
import { formatarReais } from "@/modules/contratacoes/rotulos";
import { agoraNoFuso, formatarData } from "@/lib/datas";
import { Formulario } from "@/components/app/formulario";
import { JanelaLateral } from "@/components/app/janela-lateral";
import { MarcarProjetoObra } from "@/components/app/marcar-projeto-obra";

export const metadata: Metadata = { title: "Lista de projetos da obra" };

const SITUACAO: Record<SituacaoItemObra, { rotulo: string; selo: string }> = {
  falta: { rotulo: "Falta contratar", selo: "selo-erro" },
  em_contratacao: { rotulo: "Em contratação", selo: "selo-info" },
  contratado: { rotulo: "Contratado", selo: "selo-ok" },
  sem_contrato: { rotulo: "Fechado sem contrato", selo: "selo-ok" },
  nao_se_aplica: { rotulo: "Não se aplica", selo: "selo-neutro" },
};
const ORDEM: SituacaoItemObra[] = ["falta", "em_contratacao", "contratado", "sem_contrato", "nao_se_aplica"];

// Panorama do empreendimento: os 30 projetos-padrão (ConstruManager) + ATP, e o que já está contratado em cada obra.
export default async function PaginaListaProjetos({ searchParams }: PageProps<"/projetos/lista">) {
  const usuario = await exigirPapel("projetos", "direcao", "admin");
  const obras = await obrasAtivas();
  const { obra: obraParam } = await searchParams;
  const obraId = typeof obraParam === "string" && z.uuid().safeParse(obraParam).success && obras.some((o) => o.id === obraParam) ? obraParam : obras[0]?.id;
  const obra = obras.find((o) => o.id === obraId);
  const itens = obraId ? await listaDaObra(obraId) : [];
  const conta = (s: SituacaoItemObra) => itens.filter((i) => i.situacao === s).length;
  const aplicaveis = itens.length - conta("nao_se_aplica");
  const resolvidos = conta("contratado") + conta("sem_contrato");
  const podeEditar = usuario.papeis.includes("projetos");
  const hoje = agoraNoFuso().data;

  return (
    <>
      <div>
        <Link href="/projetos" className="text-[14px] text-primary">← Projetos</Link>
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="titulo">Lista de projetos da obra</h1>
          <Link href="/projetos/tipos" className="text-[14px] text-primary">Tipos de projeto</Link>
        </div>
        <p className="mt-1.5 max-w-[66ch] text-[15px] text-muted-foreground">Os projetos-padrão de cada empreendimento (Lista Mestra do ConstruManager) e a situação de cada um. O contrato de projeto marca o item sozinho.</p>
      </div>

      {obras.length === 0 ? (
        <p className="text-[14px] text-muted-foreground">Nenhuma obra ativa.</p>
      ) : (
        <>
          <nav aria-label="Obras" className="flex flex-wrap gap-1.5">
            {obras.map((o) => (
              <Link key={o.id} href={`/projetos/lista?obra=${o.id}`} aria-current={o.id === obraId ? "page" : undefined} className={`opcao-pilula ${o.id === obraId ? "bg-primary-soft text-primary" : ""}`}>
                {o.nome}
              </Link>
            ))}
          </nav>

          <section className="painel" aria-labelledby="titulo-lista">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="titulo-lista" className="subtitulo">{obra?.nome}</h2>
                <p className="mt-1 text-[13px] text-muted-foreground">
                  {resolvidos} de {aplicaveis} contratados · {conta("em_contratacao")} em contratação · {conta("falta")} faltam · {conta("nao_se_aplica")} não se aplicam
                </p>
              </div>
              {podeEditar && <Link href={`/contratacoes/nova?trilha=projeto&obra=${obraId}`} className="botao botao-primario">Nova contratação de projeto</Link>}
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-fill" aria-hidden="true">
              <div className="h-full bg-[var(--ok-fill)]" style={{ width: `${aplicaveis ? Math.round((resolvidos / aplicaveis) * 100) : 0}%` }} />
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
              {ORDEM.map((s) => <li key={s}><span className={`selo ${SITUACAO[s].selo}`}>{SITUACAO[s].rotulo}</span> {conta(s)}</li>)}
            </ul>
            <div className="overflow-x-auto">
              <table className="tabela text-[13.5px]">
                <caption className="sr-only">Projetos-padrão de {obra?.nome} e a situação de cada um</caption>
                <thead>
                  <tr><th scope="col">Nº</th><th scope="col">Projeto</th><th scope="col">Situação</th><th scope="col">Contrato ou fechamento</th>{podeEditar && <th scope="col"><span className="sr-only">Ações</span></th>}</tr>
                </thead>
                <tbody>
                  {itens.map((i) => (
                    <tr key={i.numero}>
                      <td className="tabular-nums">{String(i.numero).padStart(2, "0")}</td>
                      <td>{i.nome}{i.fases && <span className="block text-xs text-muted-foreground">{i.fases}</span>}</td>
                      <td><span className={`selo ${SITUACAO[i.situacao].selo}`}>{SITUACAO[i.situacao].rotulo}</span></td>
                      <td>
                        {i.contratos.map((c) => (
                          <span key={c.id} className="block">
                            <Link href={`/contratacoes/${c.id}`} className="font-medium text-primary">{c.codigo}</Link>
                            <span className="text-muted-foreground"> · {c.fornecedor ?? "—"}</span>
                          </span>
                        ))}
                        {i.semContrato && (
                          <span className="block">
                            {i.semContrato.fornecedor} · {formatarReais(i.semContrato.valor)} · {i.semContrato.data ? formatarData(i.semContrato.data) : "—"} · {i.semContrato.pago ? "pago" : "a pagar"}
                          </span>
                        )}
                        {i.observacao && <span className="block text-xs text-muted-foreground">{i.observacao}</span>}
                        {i.contratos.length === 0 && !i.semContrato && !i.observacao && <span className="text-muted-foreground">—</span>}
                      </td>
                      {podeEditar && (
                        <td>
                          {(i.situacao === "nao_se_aplica" || i.situacao === "sem_contrato") && (
                            <Formulario acao={marcarProjetoObra.bind(null, obraId!, i.numero)} textoBotao="Voltar para falta" variante="discreto" confirmar={`Voltar ${i.nome} para "falta contratar"?`} className="flex justify-end">
                              <input type="hidden" name="situacao" value="falta" />
                            </Formulario>
                          )}
                          {i.situacao === "falta" && (
                            <span className="flex justify-end [&_.botao]:min-h-9 [&_.botao]:text-[13px]">
                              <JanelaLateral textoBotao="Marcar" titulo={`${String(i.numero).padStart(2, "0")} ${i.nome}`} descricao={obra?.nome}>
                                <MarcarProjetoObra acao={marcarProjetoObra.bind(null, obraId!, i.numero)} hoje={hoje} />
                              </JanelaLateral>
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
