import { exigirInterno } from "@/modules/acesso/sessao";
import { Button } from "@ui-sdk/react/button";
import { sair } from "@/modules/acesso/acoes";
import { ROTULO_PAPEL, temAlgumPapel } from "@/modules/acesso/papeis";
import { PAPEIS_FINANCEIRO } from "@/modules/financeiro/consultas";
import { contarPendencias } from "@/modules/painel/pendencias";
import { carregarAvisos, marcarAvisosLidos, salvarPreferenciasAviso } from "@/modules/notificacoes/avisos-acoes";
import { CentralDeAvisos } from "@/components/app/central-de-avisos";
import { criarClienteServidor } from "@/lib/supabase/server";
import { rotuloDoUsuario, rotuloDosPerfis } from "@/lib/rotulo-usuario";
import { BarraLateral, type GrupoMenu } from "@/components/app/barra-lateral";
import { FocoNoTitulo } from "@/components/app/foco-no-titulo";
import { IconeAdmin, IconeAnalise, IconeBusca, IconeContratos, IconeEmpresas, IconeIntegracao, IconePainel, IconePanorama } from "@/components/app/icones";

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

// Área interna. Itens do menu conforme os papéis do usuário (mesma regra de antes; nenhuma permissão nova).
export default async function LayoutInterno({ children }: LayoutProps<"/">) {
  const usuario = await exigirInterno();
  const [pendencias, avisos] = await Promise.all([contarPendencias(usuario.papeis).catch(() => 0), carregarAvisos().catch(() => null)]);

  const terceiros: GrupoMenu["itens"] = [
    { href: "/terceiros/empresas", rotulo: "Empresas", icone: <IconeEmpresas /> },
    { href: "/terceiros/pessoas", rotulo: "Consultar pessoas", icone: <IconeBusca /> },
  ];
  if (usuario.papeis.includes("rh") || usuario.papeis.includes("sst")) terceiros.push({ href: "/terceiros/analise", rotulo: "Análise de documentos", icone: <IconeAnalise /> });
  if (usuario.papeis.includes("sst")) terceiros.push({ href: "/terceiros/integracao", rotulo: "Integração", icone: <IconeIntegracao /> });

  const grupos: GrupoMenu[] = [
    {
      titulo: "Obras",
      itens: [
        { href: "/painel", rotulo: "Painel", icone: <IconePainel />, contador: pendencias },
        { href: "/contratacoes", rotulo: "Contratações", icone: <IconeContratos /> },
        { href: "/contratacoes/panorama", rotulo: "Panorama das obras", icone: <IconePanorama /> },
        { href: "/contratacoes/negociacoes", rotulo: "Negociações da obra", icone: <IconeContratos /> },
      ],
    },
    // Setor de Projetos (perfil Projetos) e a direção: contratos de projeto, parcelas, aditivos e a lista de cada obra.
    ...(temAlgumPapel(usuario.papeis, ["projetos", "direcao", "admin"])
      ? [{
          titulo: "Projetos",
          itens: [
            { href: "/projetos", rotulo: "Painel de projetos", icone: <IconePainel /> },
            { href: "/projetos/lista", rotulo: "Lista de projetos da obra", icone: <IconePanorama /> },
            { href: "/projetos/tipos", rotulo: "Tipos de projeto", icone: <IconePanorama /> },
          ],
        }]
      : []),
    { titulo: "Terceiros", itens: terceiros },
    {
      titulo: "Apoio",
      itens: [
        { href: "/apoio/calendario", rotulo: "Calendário de suprimentos", icone: <IconePanorama /> },
        { href: "/apoio/planilha/mo", rotulo: "Planilha suprimentos MO", icone: <IconeContratos /> },
        { href: "/apoio/planilha/mat", rotulo: "Planilha suprimentos MAT", icone: <IconeContratos /> },
        { href: "/apoio/solicitacao-sienge", rotulo: "Solicitação Sienge", icone: <IconeContratos /> },
        { href: "/apoio/matriz", rotulo: "Matriz de contratação", icone: <IconeContratos /> },
      ],
    },
  ];
  const apoio = grupos.find((g) => g.titulo === "Apoio")!;
  if (temAlgumPapel(usuario.papeis, PAPEIS_FINANCEIRO)) apoio.itens.unshift({ href: "/apoio/financeiro", rotulo: "Liberação financeira", icone: <IconeContratos /> });
  if (usuario.papeis.includes("admin")) grupos.push({ titulo: "Sistema", itens: [{ href: "/admin", rotulo: "Administração", icone: <IconeAdmin /> }] });

  const { data: vinculos } = usuario.papeis.includes("coordenador_obra")
    ? await (await criarClienteServidor()).from("usuario_obras").select("nivel, obras(nome)").eq("usuario_id", usuario.id)
    : { data: [] };
  const nomeNoMenu = rotuloDoUsuario(usuario.nome, (vinculos ?? []).map((v) => ({ nivel: v.nivel, obra: v.obras?.nome ?? "" })));
  const perfis = rotuloDosPerfis(usuario.papeis, (vinculos ?? []).map((v) => v.nivel), ROTULO_PAPEL) || "Sem perfil atribuído";
  const rodape = (
    <div className="flex flex-col gap-2 rounded-xl border border-sep p-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-fill text-[12px] font-semibold" aria-hidden="true">{iniciais(usuario.nome)}</span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[13px] font-semibold">{nomeNoMenu}</span>
          <span className="block truncate text-xs text-muted-foreground">{perfis}</span>
        </span>
      </div>
      <form action={sair}>
        <Button type="submit" className="min-h-9 text-[13px] font-medium text-primary">Sair da conta</Button>
      </form>
    </div>
  );

  return (
    <>
      <a href="#conteudo" className="sr-only-foco fixed top-2 left-3 z-50 rounded-[10px] bg-primary px-4 py-2.5 font-semibold text-primary-foreground">Ir para o conteúdo</a>
      <div className="grid min-h-full grid-cols-[248px_minmax(0,1fr)] max-[859px]:grid-cols-1">
        <BarraLateral grupos={grupos} rodape={rodape} />
        <main id="conteudo" tabIndex={-1} className="mx-auto flex w-full max-w-[1280px] min-w-0 flex-col gap-6 px-8 pt-7 pb-16 outline-none max-[859px]:px-4 max-[859px]:pt-5">
          <FocoNoTitulo />
          {avisos && (
            <div className="flex justify-end">
              <CentralDeAvisos inicial={avisos} carregar={carregarAvisos} marcarLidos={marcarAvisosLidos} salvarPreferencias={salvarPreferenciasAviso} />
            </div>
          )}
          {children}
        </main>
      </div>
    </>
  );
}
