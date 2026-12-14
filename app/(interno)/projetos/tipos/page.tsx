import type { Metadata } from "next";
import Link from "next/link";
import { exigirPapel } from "@/modules/acesso/sessao";
import { listarProjetosPadrao } from "@/modules/projetos/consultas";
import { salvarProjetoPadrao } from "@/modules/projetos/acoes";
import { CampoTexto, Formulario, Marcador } from "@/components/app/formulario";
import { JanelaLateral } from "@/components/app/janela-lateral";

export const metadata: Metadata = { title: "Tipos de projeto" };

const DICA_FASES = "Como aparece embaixo do nome. Ex.: EP · AP · PL · PR · EX, ou Contrato separado. Pode ficar em branco.";

// Lista-padrão de projetos (começou com a Lista Mestra do ConstruManager). O setor de Projetos inclui, corrige e desativa.
export default async function PaginaTiposDeProjeto() {
  const usuario = await exigirPapel("projetos", "direcao", "admin");
  const tipos = await listarProjetosPadrao();
  const podeEditar = usuario.papeis.includes("projetos") || usuario.papeis.includes("admin");
  const proximo = Math.min(99, Math.max(0, ...tipos.map((t) => t.numero)) + 1);
  const ativos = tipos.filter((t) => t.ativo).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/projetos/lista" className="text-[14px] text-primary">← Lista de projetos da obra</Link>
          <h1 className="titulo mt-2">Tipos de projeto</h1>
          <p className="mt-1.5 max-w-[66ch] text-[15px] text-muted-foreground">
            Os projetos que aparecem na lista de cada obra e na abertura da contratação de projeto. Tipo desativado sai da abertura, mas continua nos contratos e nas obras que já o usam.
          </p>
        </div>
        {podeEditar && (
          <JanelaLateral textoBotao="Novo tipo de projeto" titulo="Novo tipo de projeto" descricao="Entra na lista de todas as obras como “falta contratar”.">
            <Formulario acao={salvarProjetoPadrao.bind(null, null)} textoBotao="Incluir">
              <CampoTexto nome="numero" rotulo="Número" tipo="number" min={1} max={99} padrao={proximo} />
              <CampoTexto nome="nome" rotulo="Nome do projeto" />
              <CampoTexto nome="fases" rotulo="Fases (opcional)" dica={DICA_FASES} />
              <Marcador nome="tem_pl" rotulo="Tem projeto legal (PL)" />
            </Formulario>
          </JanelaLateral>
        )}
      </div>

      <section className="painel" aria-labelledby="titulo-tipos">
        <h2 id="titulo-tipos" className="subtitulo">{ativos} tipos ativos{tipos.length > ativos ? ` · ${tipos.length - ativos} desativados` : ""}</h2>
        <div className="overflow-x-auto">
          <table className="tabela text-[13.5px]">
            <caption className="sr-only">Tipos de projeto, com fases, projeto legal e situação</caption>
            <thead>
              <tr>
                <th scope="col">Nº</th><th scope="col">Projeto</th><th scope="col">Fases</th><th scope="col">Projeto legal</th><th scope="col">Situação</th>
                {podeEditar && <th scope="col"><span className="sr-only">Ações</span></th>}
              </tr>
            </thead>
            <tbody>
              {tipos.map((t) => (
                <tr key={t.numero} data-ativo={t.ativo ? "sim" : "nao"} className="data-[ativo=nao]:text-muted-foreground">
                  <td className="tabular-nums">{String(t.numero).padStart(2, "0")}</td>
                  <td>{t.nome}</td>
                  <td>{t.fases || "—"}</td>
                  <td>{t.temPL ? "Sim" : "Não"}</td>
                  <td><span className={`selo ${t.ativo ? "selo-ok" : "selo-neutro"}`}>{t.ativo ? "Ativo" : "Desativado"}</span></td>
                  {podeEditar && (
                    <td>
                      <span className="flex justify-end [&_.botao]:min-h-9 [&_.botao]:text-[13px]">
                        <JanelaLateral textoBotao="Editar" titulo={`${String(t.numero).padStart(2, "0")} ${t.nome}`} descricao="O número não muda.">
                          <Formulario acao={salvarProjetoPadrao.bind(null, t.numero)} textoBotao="Salvar">
                            <CampoTexto nome="nome" rotulo="Nome do projeto" padrao={t.nome} />
                            <CampoTexto nome="fases" rotulo="Fases (opcional)" padrao={t.fases} dica={DICA_FASES} />
                            <Marcador nome="tem_pl" rotulo="Tem projeto legal (PL)" marcado={t.temPL} />
                            <Marcador nome="ativo" rotulo="Ativo (aparece na abertura e nas obras)" marcado={t.ativo} />
                          </Formulario>
                        </JanelaLateral>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
