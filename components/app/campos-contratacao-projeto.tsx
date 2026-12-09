"use client";

import { useState, type FormEvent } from "react";
import { CampoCnpj, CampoReais } from "@/components/app/campos-mascara";
import { CampoEmLinha, CampoSelecao, CampoTexto, GrupoOpcoes, Marcador } from "@/components/app/formulario";
import { ETAPAS_MODELO, lerNumero, nomeDaEtapa, previaAbertura, somaPercentuais } from "@/lib/projetos";
import { lerValor } from "@/lib/valor-reais";
import { formatarReais } from "@/modules/contratacoes/rotulos";

export type ProjetoDaLista = { numero: number; nome: string; fases: string; temPL: boolean };

const ACEITE = { etapa: "Aceite", percentual: 5 };
const doisDigitos = (n: number) => String(n).padStart(2, "0");

// Campos da contratação de projeto (trilha do setor de Projetos). A prévia usa a mesma regra do banco (lib/projetos.ts);
// o banco confere tudo de novo em abrir_contratacao_projeto.
export function CamposContratacaoProjeto({ obras, projetos, obraInicial }: { obras: { id: string; nome: string }[]; projetos: ProjetoDaLista[]; obraInicial?: string | null }) {
  const [modo, setModo] = useState<string | null>("m2");
  const [aceite, setAceite] = useState<string | null>("marco");
  const [escolhidos, setEscolhidos] = useState<number[]>([]);
  const [semPL, setSemPL] = useState<Record<number, boolean>>({});
  // Área e preços vêm já formatados pelos campos com máscara (aoMudar); os % das etapas, do evento de digitação.
  const [area, setArea] = useState(NaN);
  const [precos, setPrecos] = useState<Record<number, number>>({});
  const [pcts, setPcts] = useState<Record<string, number>>(Object.fromEntries([ACEITE, ...ETAPAS_MODELO].map((e) => [e.etapa, e.percentual])));

  const etapas = aceite === "parcela" ? [ACEITE, ...ETAPAS_MODELO] : ETAPAS_MODELO;
  const atuais = etapas.map((e) => ({ etapa: e.etapa, percentual: pcts[e.etapa] ?? e.percentual }));
  const soma = somaPercentuais(atuais.filter((e) => Number.isFinite(e.percentual)));
  const temPL = (p: ProjetoDaLista) => (semPL[p.numero] === undefined ? p.temPL : !semPL[p.numero]);
  const lista = projetos.filter((p) => escolhidos.includes(p.numero));
  const previa = previaAbertura(
    modo === "m2" ? (Number.isFinite(area) ? area : 0) : null,
    atuais.filter((e) => e.percentual > 0),
    lista.map((p) => ({ nome: p.nome, precoM2: modo === "m2" ? (precos[p.numero] ?? 0) : null, valor: modo === "fechado" ? (precos[p.numero] ?? 0) : null, temPL: temPL(p) })),
  );
  const total = previa.reduce((a, d) => a + d.valor, 0);

  // Os campos de % são soltos: cada um diz a etapa no data-etapa da linha.
  const lerPct = (e: FormEvent<HTMLDivElement>) => {
    const alvo = e.target as HTMLInputElement;
    const etapa = alvo.closest<HTMLElement>("[data-etapa]")?.dataset.etapa;
    if (alvo.name === "etapa_pct" && etapa) setPcts((atual) => ({ ...atual, [etapa]: lerNumero(alvo.value) }));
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
        <legend className="mb-1.5 text-[13px] font-semibold">Etapas de pagamento (% do valor de cada disciplina)</legend>
        <div className="lista-agrupada">
          {etapas.map((e) => (
            <div key={e.etapa} data-etapa={e.etapa} className="flex items-center justify-between gap-3 px-3.5 py-2">
              <input type="hidden" name="etapa_nome" value={e.etapa} />
              <span className="text-[14px]">{nomeDaEtapa(e.etapa)} <span className="text-xs text-muted-foreground">({e.etapa})</span></span>
              <span className="flex items-center gap-1.5">
                <CampoEmLinha nome="etapa_pct" rotulo={`% de ${nomeDaEtapa(e.etapa)}`} padrao={String(pcts[e.etapa] ?? e.percentual).replace(".", ",")} className="w-[88px] text-right" />
                <span aria-hidden="true" className="text-muted-foreground">%</span>
              </span>
            </div>
          ))}
        </div>
        <p role="status" className={`text-[13px] ${soma === 100 ? "text-muted-foreground" : "font-medium text-bad"}`}>
          Soma: {String(soma).replace(".", ",")}%{soma === 100 ? "" : " (precisa ser 100%)"}. Disciplina sem projeto legal: os % do PL passam para o pré-executivo.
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
