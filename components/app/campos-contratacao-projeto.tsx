"use client";

import { useRef, useState, type FormEvent } from "react";
import { CampoCnpj, CampoReais } from "@/components/app/campos-mascara";
import { CampoEmLinha, CampoSelecao, CampoTexto, GrupoOpcoes, Marcador } from "@/components/app/formulario";
import { ETAPAS_MODELO, ehDoPL, lerNumero, nomeDaEtapa, percentuaisIguais, previaAbertura, somaPercentuais } from "@/lib/projetos";
import { lerValor } from "@/lib/valor-reais";
import { formatarReais } from "@/modules/contratacoes/rotulos";

export type ProjetoDaLista = { numero: number; nome: string; fases: string; temPL: boolean };

const ACEITE = { etapa: "Aceite", percentual: 5 };
const MAX_PARCELAS = 12;

type Linha = { id: string; etapa: string; pct: number; pl: boolean };
const doModelo = (): Linha[] => ETAPAS_MODELO.map((e, i) => ({ id: `m${i}`, etapa: e.etapa, pct: e.percentual, pl: ehDoPL(e) }));
const comVirgula = (n: number) => (Number.isFinite(n) ? String(n).replace(".", ",") : "");
const doisDigitos = (n: number) => String(n).padStart(2, "0");

// Campos da contratação de projeto (trilha do setor de Projetos). A prévia usa a mesma regra do banco (lib/projetos.ts);
// o banco confere tudo de novo em abrir_contratacao_projeto.
export function CamposContratacaoProjeto({ obras, projetos, obraInicial }: { obras: { id: string; nome: string }[]; projetos: ProjetoDaLista[]; obraInicial?: string | null }) {
  const [modo, setModo] = useState<string | null>("m2");
  const [aceite, setAceite] = useState<string | null>("marco");
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const [semPL, setSemPL] = useState<Record<number, boolean>>({});
  // Área e preços vêm já formatados pelos campos com máscara (aoMudar); nome e % das parcelas, do evento de digitação.
  const [area, setArea] = useState(NaN);
  const [precos, setPrecos] = useState<Record<number, number>>({});
  // Parcelas editáveis: começam pelo modelo do setor; o aceite (quando é parcela paga) fica fixo no topo.
  const [linhas, setLinhas] = useState<Linha[]>(doModelo);
  const [pctAceite, setPctAceite] = useState(ACEITE.percentual);
  // Os campos são soltos (defaultValue): "dividir igual" e "voltar ao modelo" trocam a versão para recriá-los.
  const [versao, setVersao] = useState(0);
  const proximoId = useRef(0);

  const comAceite = aceite === "parcela";
  const atuais = [
    ...(comAceite ? [{ etapa: ACEITE.etapa, percentual: pctAceite, pl: false }] : []),
    ...linhas.map((l) => ({ etapa: l.etapa.trim(), percentual: l.pct, pl: l.pl })),
  ];
  const cabeMais = atuais.length < MAX_PARCELAS;
  const nomesRepetidos = new Set(atuais.map((e) => e.etapa.toLowerCase())).size !== atuais.length;
  const mudarLinha = (id: string, mudanca: Partial<Linha>) => setLinhas((atual) => atual.map((l) => (l.id === id ? { ...l, ...mudanca } : l)));
  const novaParcela = () => setLinhas((atual) => [...atual, { id: `n${proximoId.current++}`, etapa: "", pct: 0, pl: false }]);
  const dividirIgual = () => {
    const iguais = percentuaisIguais(linhas.length + (comAceite ? 1 : 0));
    if (comAceite) setPctAceite(iguais.shift() ?? 0);
    setLinhas((atual) => atual.map((l, i) => ({ ...l, pct: iguais[i] })));
    setVersao((v) => v + 1);
  };
  const voltarAoModelo = () => {
    setLinhas(doModelo());
    setPctAceite(ACEITE.percentual);
    setVersao((v) => v + 1);
  };
  const soma = somaPercentuais(atuais.filter((e) => Number.isFinite(e.percentual)));
  const temPL = (p: ProjetoDaLista) => (semPL[p.numero] === undefined ? p.temPL : !semPL[p.numero]);
  const lista = projetos.filter((p) => escolhidos.includes(p.numero));
  const previa = previaAbertura(
    modo === "m2" ? (Number.isFinite(area) ? area : 0) : null,
    atuais.filter((e) => e.percentual > 0),
    lista.map((p) => ({ nome: p.nome, precoM2: modo === "m2" ? (precos[p.numero] ?? 0) : null, valor: modo === "fechado" ? (precos[p.numero] ?? 0) : null, temPL: temPL(p) })),
  );
  const total = previa.reduce((a, d) => a + d.valor, 0);

  // Os campos das parcelas são soltos: cada linha diz o id no data-linha.
  const lerPct = (e: FormEvent<HTMLDivElement>) => {
    const alvo = e.target as HTMLInputElement;
    const id = alvo.closest<HTMLElement>("[data-linha]")?.dataset.linha;
    if (!id) return;
    if (alvo.name === "etapa_pct") {
      if (id === "aceite") setPctAceite(lerNumero(alvo.value));
      else mudarLinha(id, { pct: lerNumero(alvo.value) });
    }
    if (alvo.name === "etapa_nome" && id !== "aceite") mudarLinha(id, { etapa: alvo.value });
  };
  const mudarPreco = (n: number) => (v: string) => setPrecos((atual) => ({ ...atual, [n]: lerValor(v) }));

  return (
    <div className="flex flex-col gap-4" onInput={lerPct}>
      <CampoSelecao nome="obra" rotulo="Obra" placeholder="Escolha a obra" padrao={obraInicial ?? (obras.length === 1 ? obras[0].id : null)} opcoes={obras.map((o) => ({ value: o.id, label: o.nome }))} />
      <CampoTexto nome="servico" rotulo="Objeto do contrato" dica="Ex.: Projetos complementares, Projeto arquitetônico, ATP de estrutura" />
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-3 max-sm:grid-cols-1">
        <CampoTexto nome="fornecedor" rotulo="Fornecedor (escritório de projeto)" />
        <CampoCnpj nome="cnpj" rotulo="CNPJ (opcional)" />
      </div>

      <GrupoOpcoes
        nome="origem"
        rotulo="Como chegou ao fornecedor"
        opcoes={[
          { value: "tres_orcamentos", label: "3 orçamentos", dica: "O padrão: cotação com três escritórios." },
          { value: "orcamento_unico", label: "Orçamento único", dica: "Disciplina com terceiro fixo." },
        ]}
      />

      <GrupoOpcoes
        nome="modo"
        rotulo="Preço do contrato"
        valor={modo}
        aoMudar={(v) => {
          setModo(v);
          setPrecos({}); // os campos de preço trocam (R$/m² ou valor) e voltam vazios
        }}
        opcoes={[
          { value: "m2", label: "Por m² (área × R$/m²)", dica: "Mudança de área recalcula o contrato e vira aditivo." },
          { value: "fechado", label: "Valor fechado", dica: "Ex.: sondagem, planialtimétrico, laudos." },
        ]}
      />
      {modo === "m2" && <CampoReais nome="area" rotulo="Área do empreendimento (m²)" dica="A área do contrato, como 19.518,39." aoMudar={(v) => setArea(lerNumero(v))} />}

      <GrupoOpcoes
        nome="aceite"
        rotulo="Aceite de proposta"
        valor={aceite}
        aoMudar={setAceite}
        opcoes={[
          { value: "marco", label: "Só marco, sem valor" },
          { value: "parcela", label: "Parcela paga (sinal)", dica: "Entra como primeira etapa de pagamento." },
        ]}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[13px] font-semibold">Parcelas de pagamento (% do valor de cada disciplina)</legend>
        <p className="text-xs text-muted-foreground">Começa pelo modelo do setor. Mude o nome, inclua ou remova parcelas como estão na proposta (até {MAX_PARCELAS}). Marque “PL” nas parcelas do projeto legal.</p>
        <div className="lista-agrupada">
          {comAceite && (
            <div data-linha="aceite" className="flex items-center justify-between gap-3 px-3.5 py-2">
              <input type="hidden" name="etapa_nome" value={ACEITE.etapa} />
              <input type="hidden" name="etapa_pl" value="0" />
              <span className="text-[14px]">{nomeDaEtapa(ACEITE.etapa)}</span>
              <span className="flex items-center gap-1.5">
                <CampoEmLinha key={`aceite-${versao}`} nome="etapa_pct" rotulo={`% de ${nomeDaEtapa(ACEITE.etapa)}`} padrao={comVirgula(pctAceite)} className="w-[88px] text-right" />
                <span aria-hidden="true" className="text-muted-foreground">%</span>
              </span>
            </div>
          )}
          {linhas.map((l, i) => {
            const n = i + 1 + (comAceite ? 1 : 0);
            const nome = l.etapa.trim() ? nomeDaEtapa(l.etapa.trim()) : `parcela ${n}`;
            return (
              <div key={`${l.id}-${versao}`} data-linha={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3.5 py-2">
                <input type="hidden" name="etapa_pl" value={l.pl ? "1" : "0"} />
                <span className="w-6 text-right text-xs tabular-nums text-muted-foreground" aria-hidden="true">{n}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <CampoEmLinha nome="etapa_nome" rotulo={`Nome da parcela ${n}`} padrao={l.etapa} placeholder="Ex.: Entrega do estudo preliminar" className="min-w-[180px]" />
                  {l.etapa.trim() && nomeDaEtapa(l.etapa.trim()) !== l.etapa.trim() && <span className="mt-0.5 text-xs text-muted-foreground">{nomeDaEtapa(l.etapa.trim())}</span>}
                </span>
                <span className="flex items-center gap-1.5">
                  <CampoEmLinha nome="etapa_pct" rotulo={`% de ${nome}`} padrao={comVirgula(l.pct)} className="w-[88px] text-right" />
                  <span aria-hidden="true" className="text-muted-foreground">%</span>
                </span>
                <Marcador
                  rotulo={<>PL<span className="sr-only"> (parcela {n} é do projeto legal)</span></>}
                  marcadoAgora={l.pl}
                  aoMudar={(v) => mudarLinha(l.id, { pl: v })}
                  className="flex cursor-pointer items-center gap-1.5 text-[13px]"
                />
                <button
                  type="button"
                  className="botao botao-pequeno min-h-9 border-transparent bg-transparent text-muted-foreground hover:text-foreground"
                  aria-label={`Remover parcela ${n}`}
                  disabled={linhas.length === 1}
                  onClick={() => setLinhas((atual) => atual.filter((x) => x.id !== l.id))}
                >
                  Remover
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="botao botao-pequeno min-h-9" onClick={novaParcela} disabled={!cabeMais}>
            <span aria-hidden="true">+</span> Nova parcela
          </button>
          <button type="button" className="botao botao-pequeno min-h-9" onClick={dividirIgual}>Dividir igual</button>
          <button type="button" className="botao botao-pequeno min-h-9" onClick={voltarAoModelo}>Voltar ao modelo</button>
        </div>
        <p role="status" className={`text-[13px] ${soma === 100 && !nomesRepetidos ? "text-muted-foreground" : "font-medium text-bad"}`}>
          Soma: {String(soma).replace(".", ",")}%{soma === 100 ? "" : " (precisa ser 100%)"}
          {nomesRepetidos ? ". Há parcelas com o mesmo nome" : ""}. Disciplina sem projeto legal: as parcelas marcadas PL passam para o pré-executivo (ou para a última parcela).
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-[13px] font-semibold">Disciplinas do contrato (lista-padrão do ConstruManager)</legend>
        <div className="lista-agrupada max-h-[520px] overflow-y-auto">
          {projetos.map((p) => {
            const marcado = escolhidos.includes(p.numero);
            return (
              <div key={p.numero} className="flex flex-col gap-2 py-1">
                <Marcador
                  nome="disciplina"
                  valor={String(p.numero)}
                  marcadoAgora={marcado}
                  aoMudar={(v) => {
                    setEscolhidos((atual) => (v ? [...atual, p.numero] : atual.filter((n) => n !== p.numero)));
                    if (!v) setPrecos((atual) => Object.fromEntries(Object.entries(atual).filter(([n]) => Number(n) !== p.numero)));
                  }}
                  rotulo={
                    <span className="text-[14px]">
                      {doisDigitos(p.numero)} {p.nome}
                      {p.fases && <span className="block text-xs text-muted-foreground">{p.fases}</span>}
                    </span>
                  }
                />
                {marcado && (
                  <div className="flex flex-wrap items-end gap-3 px-3.5 pb-2 pl-11">
                    <input type="hidden" name={`nome_${p.numero}`} value={p.nome} />
                    {modo === "m2" ? (
                      <CampoReais key="preco" nome={`preco_${p.numero}`} rotulo={`R$/m² de ${p.nome}`} className="w-[160px]" aoMudar={mudarPreco(p.numero)} />
                    ) : (
                      <CampoReais key="valor" nome={`valor_${p.numero}`} rotulo={`Valor de ${p.nome} (R$)`} className="w-[200px]" aoMudar={mudarPreco(p.numero)} />
                    )}
                    <Marcador
                      nome={`pl_${p.numero}`}
                      rotulo="Tem projeto legal (PL)"
                      marcadoAgora={temPL(p)}
                      aoMudar={(v) => setSemPL((atual) => ({ ...atual, [p.numero]: !v }))}
                      className="flex cursor-pointer items-center gap-2 pb-2 text-[13px]"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      <section aria-label="Prévia do contrato" className="flex flex-col gap-1.5 rounded-xl bg-fill px-3.5 py-3 text-[13px]">
        <span className="font-semibold">Prévia: {formatarReais(total)}</span>
        {previa.length === 0 ? (
          <span className="text-muted-foreground">Escolha as disciplinas e informe os preços.</span>
        ) : (
          previa.map((d) => (
            <span key={d.nome}>
              {d.nome}: {formatarReais(d.valor)}
              <span className="text-muted-foreground"> · {d.parcelas.map((x) => `${x.etapa} ${formatarReais(x.valor)}`).join(" · ")}</span>
            </span>
          ))
        )}
      </section>
    </div>
  );
}
