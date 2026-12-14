import type { Metadata } from "next";
import Link from "next/link";
import { exigirPapel } from "@/modules/acesso/sessao";
import { abrirContratacao } from "@/modules/contratacoes/acoes";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Formulario } from "@/components/app/formulario";
import { CamposNovaContratacao, type ObraAbertura } from "@/components/app/campos-nova-contratacao";
import { listarMatriz } from "@/modules/matriz/consultas";
import { itensLivres, todosOsCiclos } from "@/modules/suprimentos/consultas";
import { agoraNoFuso } from "@/lib/datas";
import { lerParametros } from "@/lib/configuracao";
import { itemParaAbertura } from "@/modules/negociacoes/consultas";
import { abrirContratacaoProjeto } from "@/modules/projetos/acoes";
import { listarProjetosPadrao, obrasAtivas } from "@/modules/projetos/consultas";
import { CamposContratacaoProjeto } from "@/components/app/campos-contratacao-projeto";

export const metadata: Metadata = { title: "Nova contratação" };

export default async function PaginaNovaContratacao({ searchParams }: { searchParams: Promise<{ negociacao?: string; trilha?: string; obra?: string }> }) {
  const usuario = await exigirPapel("coordenador_obra", "projetos");
  const { trilha, obra: obraParam } = await searchParams;
  // O setor de Projetos (perfil Projetos) segue a trilha de Projetos; o coordenador, a da obra.
  // Quem tem os dois perfis escolhe pelo link.
  const ehCoordenador = usuario.papeis.includes("coordenador_obra");
  const ehProjetos = usuario.papeis.includes("projetos");
  if (ehProjetos && (!ehCoordenador || trilha === "projeto")) {
    const [obras, todos] = await Promise.all([obrasAtivas(), listarProjetosPadrao()]);
    const projetos = todos.filter((p) => p.ativo);
    return (
      <>
        <div>
          <Link href="/projetos" className="text-[14px] text-primary">← Projetos</Link>
          <h1 className="titulo mt-2">Nova contratação de projeto</h1>
          <p className="mt-1.5 max-w-[66ch] text-[15px] text-muted-foreground">Trilha do setor de Projetos: abertura, contrato no Sienge, assinaturas e contrato ativo (a aprovação da direção entra com a Clicksign). As parcelas seguem as etapas de pagamento.</p>
          {ehCoordenador && <p className="mt-2 text-[14px]"><Link href="/contratacoes/nova" className="text-primary">Abrir contratação da obra</Link></p>}
        </div>
        <section className="painel max-w-[760px]">
          <Formulario acao={abrirContratacaoProjeto} textoBotao="Abrir contratação de projeto">
            <CamposContratacaoProjeto obras={obras} projetos={projetos} obraInicial={obras.some((o) => o.id === obraParam) ? obraParam : null} />
          </Formulario>
        </section>
      </>
    );
  }
  const supabase = await criarClienteServidor();
  const { data: obras } = await supabase.from("usuario_obras").select("obra_id, obras(nome, ativa, prefixo_sienge)").eq("usuario_id", usuario.id);
  const ativas = (obras ?? []).filter((o) => o.obras?.ativa);
  const [matriz, parametros, itens, ciclos] = await Promise.all([listarMatriz(), lerParametros(), itensLivres(ativas.map((o) => o.obra_id)), todosOsCiclos()]);
  const { negociacao } = await searchParams;
  const doQuadro = negociacao && /^[0-9a-f-]{36}$/i.test(negociacao) ? await itemParaAbertura(negociacao) : null;
  const obrasAbertura: ObraAbertura[] = ativas.map((o) => ({ id: o.obra_id, nome: o.obras?.nome ?? "", prefixoSienge: o.obras?.prefixo_sienge ?? null }));

  return (
    <>
      <div>
        <Link href="/contratacoes" className="text-[14px] text-primary">← Contratações</Link>
        <h1 className="titulo mt-2">Nova contratação</h1>
        <p className="mt-1.5 max-w-[66ch] text-[15px] text-muted-foreground">A obra abre a contratação. A atividade vem da matriz de contratação. O valor orçamento pode ficar em branco por enquanto.</p>
        {ehProjetos && <p className="mt-2 text-[14px]"><Link href="/contratacoes/nova?trilha=projeto" className="text-primary">Abrir contratação de projeto (trilha do setor de Projetos)</Link></p>}
        {doQuadro && <p className="mt-2 text-[14px]"><span className="selo selo-info">Do quadro de negociações</span> Campos preenchidos com &ldquo;{doQuadro.titulo}&rdquo;. Ao abrir, o item vai para Contratação aberta.</p>}
      </div>
      <section className="painel max-w-[680px]">
        {ativas.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">Você ainda não está ligado a nenhuma obra. Peça ao administrador para ligar suas obras.</p>
        ) : (
          <Formulario acao={abrirContratacao} textoBotao="Abrir contratação">
            <CamposNovaContratacao inicial={doQuadro ?? undefined} obras={obrasAbertura} limite={parametros.limiteEscolhaObra} matriz={matriz} itens={itens} ciclos={ciclos} hoje={agoraNoFuso().data} />
          </Formulario>
        )}
      </section>
    </>
  );
}
