"use client";

import { useState, type FormEvent } from "react";
import { CampoReais } from "@/components/app/campos-mascara";
import { CampoSelecao, CampoTexto, Formulario, GrupoOpcoes } from "@/components/app/formulario";
import type { EstadoFormulario } from "@/lib/formulario";
import { MOTIVOS_ADITIVO, lerNumero, previaArea, previaReajuste, type DisciplinaCalculo } from "@/lib/projetos";
import { lerValor } from "@/lib/valor-reais";
import { formatarReais } from "@/modules/contratacoes/rotulos";

type Acao = (estado: EstadoFormulario, dados: FormData) => Promise<EstadoFormulario>;
const sinal = (v: number) => `${v > 0 ? "+" : ""}${formatarReais(v)}`;
const area = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} m²`;

/** Mudar a área do contrato: mostra antes de gravar quanto cada disciplina muda (entregue ou paga fica pelo valor antigo). */
export function MudarAreaProjeto({ acao, disciplinas, areaAtual }: { acao: Acao; disciplinas: DisciplinaCalculo[]; areaAtual: number }) {
  const [nova, setNova] = useState("");
  const valor = lerValor(nova);
  const previa = Number.isFinite(valor) && valor > 0 ? previaArea(disciplinas, areaAtual, valor) : null;
  return (
    <Formulario acao={acao} textoBotao="Gravar nova área" sensivel="Muda a área do contrato, recalcula as parcelas em aberto e registra o aditivo." desabilitado={!previa || !!previa.erro}>
      <p className="text-[13px] text-muted-foreground">Área atual: {area(areaAtual)}. Parcela entregue ou paga fica pelo valor antigo; o resto se divide pelas etapas em aberto. A diferença vira aditivo.</p>
      <CampoReais nome="area" rotulo="Área nova (m²)" aoMudar={setNova} />
      <CampoSelecao nome="motivo" rotulo="Motivo" padrao={MOTIVOS_ADITIVO[0]} opcoes={MOTIVOS_ADITIVO.map((m) => ({ value: m, label: m }))} />
      <CampoTexto nome="descricao" rotulo="Descrição (opcional)" dica="Ex.: inclusão do pavimento técnico, revisão 3 do arquitetônico" />
      {previa && (
        <section aria-label="Prévia da mudança de área" className="flex flex-col gap-1 rounded-xl bg-fill px-3.5 py-3 text-[13px]">
          {previa.erro ? (
            <span role="alert" className="font-medium text-bad">{previa.erro}</span>
          ) : (
            <>
              {previa.linhas.map((l) => (
                <span key={l.disciplina} className="flex justify-between gap-3">
                  <span>{l.disciplina}</span>
                  <span className="tabular-nums">{formatarReais(l.antes)} → {formatarReais(l.depois)}</span>
                </span>
              ))}
              <span className="mt-1 flex justify-between gap-3 border-t border-sep pt-1.5 font-semibold">
                <span>Aditivo</span>
                <span className="tabular-nums">{sinal(previa.diferenca)}</span>
              </span>
            </>
          )}
        </section>
      )}
    </Formulario>
  );
}

/** Reajuste anual (INCC): só as parcelas em aberto. */
export function ReajustarProjeto({ acao, disciplinas }: { acao: Acao; disciplinas: DisciplinaCalculo[] }) {
  const [pct, setPct] = useState(NaN);
  const reler = (e: FormEvent<HTMLDivElement>) => {
    const alvo = e.target as HTMLInputElement;
    if (alvo.name === "percentual") setPct(lerNumero(alvo.value));
  };
  return (
    <Formulario acao={acao} textoBotao="Gravar reajuste" sensivel="Reajusta as parcelas em aberto e registra o aditivo de reajuste.">
      <div className="flex flex-col gap-4" onInput={reler}>
        <p className="text-[13px] text-muted-foreground">O reajuste vale só para as parcelas em aberto. Entregue ou paga não muda.</p>
        <CampoTexto nome="percentual" rotulo="INCC acumulado (%)" dica="Ex.: 5,32" />
        <CampoTexto nome="descricao" rotulo="Descrição (opcional)" dica="Ex.: INCC-M de mar/2026 a fev/2027" />
        {Number.isFinite(pct) && pct !== 0 && (
          <p role="status" className="rounded-xl bg-fill px-3.5 py-3 text-[13px]">Aditivo de reajuste: <span className="font-semibold tabular-nums">{sinal(previaReajuste(disciplinas, pct))}</span></p>
        )}
      </div>
    </Formulario>
  );
}

/** Aditivo de escopo (valor numa disciplina), de prazo ou outro. */
export function NovoAditivoProjeto({ acao, disciplinas }: { acao: Acao; disciplinas: { id: string; nome: string }[] }) {
  const [tipo, setTipo] = useState<string | null>("escopo");
  return (
    <Formulario acao={acao} textoBotao="Registrar aditivo" sensivel="Registra um aditivo no contrato de projeto.">
      <GrupoOpcoes
        nome="tipo"
        rotulo="Tipo do aditivo"
        valor={tipo}
        aoMudar={setTipo}
        opcoes={[
          { value: "escopo", label: "Escopo", dica: "Serviço a mais numa disciplina; entra como parcela própria." },
          { value: "prazo", label: "Prazo", dica: "Sem valor." },
          { value: "outro", label: "Outro" },
        ]}
      />
      <CampoSelecao nome="motivo" rotulo="Motivo" opcoes={MOTIVOS_ADITIVO.map((m) => ({ value: m, label: m }))} />
      <CampoTexto nome="descricao" rotulo="Descrição" />
      {tipo !== "prazo" && (
        <>
          <CampoSelecao nome="disciplina" rotulo="Disciplina" opcoes={disciplinas.map((d) => ({ value: d.id, label: d.nome }))} />
          <CampoReais nome="valor" rotulo="Valor do aditivo (R$)" dica="Deixe em branco para aditivo sem valor." />
        </>
      )}
    </Formulario>
  );
}
