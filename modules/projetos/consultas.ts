import "server-only";
import { cache } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { codigoExibicao } from "@/lib/sienge";
import { agoraNoFuso } from "@/lib/datas";
import { reajusteVencido, totaisDoContrato, type DisciplinaCalculo, type TotaisProjeto } from "@/lib/projetos";

// Leituras da trilha de Projetos (fluxo 4). A RLS limita ao que a pessoa vê (como nas contratações).

export type ProjetoPadrao = { numero: number; nome: string; fases: string; temPL: boolean; ativo: boolean };

export const listarProjetosPadrao = cache(async (): Promise<ProjetoPadrao[]> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("projetos_padrao").select("numero, nome, fases, tem_pl, ativo").order("numero");
  return (data ?? []).map((p) => ({ numero: p.numero, nome: p.nome, fases: p.fases, temPL: p.tem_pl, ativo: p.ativo }));
});

export type ParcelaProjeto = {
  id: string; disciplinaId: string; etapa: string; percentual: number; valor: number; origem: "base" | "aditivo"; ordem: number; entregueEm: string | null; pagaEm: string | null;
};
export type DisciplinaProjeto = { id: string; nome: string; projetoNumero: number | null; precoM2: number | null; temPL: boolean; parcelas: ParcelaProjeto[] };
export type AditivoProjeto = {
  id: string; numero: number; tipo: string; motivo: string; descricao: string | null; valor: number;
  areaAnterior: number | null; areaNova: number | null; percentual: number | null; criadoEm: string; autor: string;
};
export type ContratoProjeto = {
  areaM2: number | null; origem: string; aceite: string; dataBase: string; valorOriginal: number;
  disciplinas: DisciplinaProjeto[]; aditivos: AditivoProjeto[]; totais: TotaisProjeto; reajusteVencidoEm: string | null;
};

const paraParcela = (p: { id: string; disciplina_id: string; etapa: string; percentual: number; valor: number; origem: string; ordem: number; entregue_em: string | null; paga_em: string | null }): ParcelaProjeto => ({
  id: p.id, disciplinaId: p.disciplina_id, etapa: p.etapa, percentual: Number(p.percentual), valor: Number(p.valor),
  origem: p.origem === "aditivo" ? "aditivo" : "base", ordem: p.ordem, entregueEm: p.entregue_em, pagaEm: p.paga_em,
});

export const paraCalculo = (d: DisciplinaProjeto): DisciplinaCalculo => ({ id: d.id, nome: d.nome, precoM2: d.precoM2, parcelas: d.parcelas });

const ultimoReajuste = (aditivos: { tipo: string; criadoEm: string }[]) =>
  aditivos.filter((a) => a.tipo === "reajuste").map((a) => a.criadoEm.slice(0, 10)).sort().at(-1) ?? null;

/** Contrato de projeto de uma contratação (fluxo 4): disciplinas, parcelas, aditivos e totais. */
export async function contratoDeProjeto(contratacaoId: string): Promise<ContratoProjeto | null> {
  const supabase = await criarClienteServidor();
  const [{ data: cp }, { data: disciplinas }, { data: parcelas }, { data: aditivos }] = await Promise.all([
    supabase.from("contratos_projeto").select("area_m2, origem, aceite, data_base, valor_original").eq("contratacao_id", contratacaoId).maybeSingle(),
    supabase.from("projeto_disciplinas").select("id, nome, projeto_numero, preco_m2, tem_pl, ordem").eq("contratacao_id", contratacaoId).order("ordem"),
    supabase.from("projeto_parcelas").select("id, disciplina_id, etapa, percentual, valor, origem, ordem, entregue_em, paga_em").eq("contratacao_id", contratacaoId).order("ordem"),
    supabase.from("projeto_aditivos").select("id, numero, tipo, motivo, descricao, valor, area_anterior, area_nova, percentual, criado_em, usuarios:criado_por(nome)").eq("contratacao_id", contratacaoId).order("numero"),
  ]);
  if (!cp) return null;
  const todas = (parcelas ?? []).map(paraParcela);
  const lista: AditivoProjeto[] = (aditivos ?? []).map((a) => ({
    id: a.id, numero: a.numero, tipo: a.tipo, motivo: a.motivo, descricao: a.descricao, valor: Number(a.valor),
    areaAnterior: a.area_anterior == null ? null : Number(a.area_anterior), areaNova: a.area_nova == null ? null : Number(a.area_nova),
    percentual: a.percentual == null ? null : Number(a.percentual), criadoEm: a.criado_em,
    autor: (a.usuarios as { nome: string } | null)?.nome ?? "—",
  }));
  return {
    areaM2: cp.area_m2 == null ? null : Number(cp.area_m2),
    origem: cp.origem,
    aceite: cp.aceite,
    dataBase: cp.data_base,
    valorOriginal: Number(cp.valor_original),
    disciplinas: (disciplinas ?? []).map((d) => ({
      id: d.id, nome: d.nome, projetoNumero: d.projeto_numero, precoM2: d.preco_m2 == null ? null : Number(d.preco_m2), temPL: d.tem_pl,
      parcelas: todas.filter((p) => p.disciplinaId === d.id),
    })),
    aditivos: lista,
    totais: totaisDoContrato(Number(cp.valor_original), todas, lista),
    reajusteVencidoEm: reajusteVencido(cp.data_base, agoraNoFuso().data, ultimoReajuste(lista)),
  };
}

export type LinhaPainelProjeto = {
  id: string; codigo: string; servico: string; fornecedor: string | null; obraId: string; obra: string; situacao: string;
  etapaAtual: string | null; totais: TotaisProjeto; disciplinas: number; aditivos: number; reajusteVencidoEm: string | null;
};
export type SemContrato = { obraId: string; obra: string; projeto: string; fornecedor: string; valor: number; data: string; pago: boolean };

/** Painel do setor de Projetos: todos os contratos de projeto (fluxo 4) e os fechados sem contrato. */
export async function painelDeProjetos(): Promise<{ contratos: LinhaPainelProjeto[]; semContrato: SemContrato[] }> {
  const supabase = await criarClienteServidor();
  const [{ data: cs }, { data: cps }, { data: parcelas }, { data: aditivos }, { data: disciplinas }, { data: etapas }, { data: soltos }, padrao] = await Promise.all([
    supabase.from("contratacoes").select("id, codigo, servico, fornecedor_nome, obra_id, situacao, sienge_contrato, sienge_solicitacao, obras(nome)").eq("fluxo_versao", 4).neq("situacao", "cancelada").order("created_at", { ascending: false }).limit(500),
    supabase.from("contratos_projeto").select("contratacao_id, valor_original, data_base"),
    supabase.from("projeto_parcelas").select("contratacao_id, valor, entregue_em, paga_em"),
    supabase.from("projeto_aditivos").select("contratacao_id, tipo, valor, criado_em"),
    supabase.from("projeto_disciplinas").select("contratacao_id"),
    supabase.from("etapas_fluxo").select("etapa, nome").eq("versao", 4),
    supabase.from("projeto_obra_itens").select("obra_id, projeto_numero, fornecedor, valor, data, pago, obras(nome)").eq("situacao", "sem_contrato"),
    listarProjetosPadrao(),
  ]);
  const ids = (cs ?? []).map((c) => c.id);
  const { data: abertas } = ids.length
    ? await supabase.from("contratacao_etapas").select("contratacao_id, etapa").in("contratacao_id", ids).eq("situacao", "em_andamento")
    : { data: [] as { contratacao_id: string; etapa: number }[] };
  const nomeEtapa = new Map((etapas ?? []).map((e) => [e.etapa, e.nome]));
  const hoje = agoraNoFuso().data;
  const contratos = (cs ?? []).map((c) => {
    const cp = (cps ?? []).find((x) => x.contratacao_id === c.id);
    const ps = (parcelas ?? []).filter((p) => p.contratacao_id === c.id).map((p) => ({ valor: Number(p.valor), entregueEm: p.entregue_em, pagaEm: p.paga_em }));
    const ads = (aditivos ?? []).filter((a) => a.contratacao_id === c.id).map((a) => ({ tipo: a.tipo, valor: Number(a.valor), criadoEm: a.criado_em }));
    const etapa = (abertas ?? []).find((a) => a.contratacao_id === c.id);
    return {
      id: c.id,
      codigo: codigoExibicao(c),
      servico: c.servico,
      fornecedor: c.fornecedor_nome,
      obraId: c.obra_id,
      obra: c.obras?.nome ?? "—",
      situacao: c.situacao,
      etapaAtual: etapa ? (nomeEtapa.get(etapa.etapa) ?? null) : null,
      totais: totaisDoContrato(Number(cp?.valor_original ?? 0), ps, ads),
      disciplinas: (disciplinas ?? []).filter((d) => d.contratacao_id === c.id).length,
      aditivos: ads.length,
      reajusteVencidoEm: cp && c.situacao === "liberada" ? reajusteVencido(cp.data_base, hoje, ultimoReajuste(ads)) : null,
    };
  });
  const nomeProjeto = new Map(padrao.map((p) => [p.numero, p.nome]));
  const semContrato = (soltos ?? []).map((s) => ({
    obraId: s.obra_id, obra: s.obras?.nome ?? "—", projeto: nomeProjeto.get(s.projeto_numero) ?? String(s.projeto_numero),
    fornecedor: s.fornecedor ?? "—", valor: Number(s.valor ?? 0), data: s.data ?? "", pago: s.pago,
  }));
  return { contratos, semContrato };
}

export type SituacaoItemObra = "falta" | "em_contratacao" | "contratado" | "sem_contrato" | "nao_se_aplica";
export type ItemListaObra = ProjetoPadrao & {
  situacao: SituacaoItemObra;
  contratos: { id: string; codigo: string; fornecedor: string | null; situacao: string }[];
  semContrato: { fornecedor: string; valor: number; data: string; pago: boolean } | null;
  observacao: string | null;
};

/** Lista-padrão de projetos de uma obra: o que já está contratado, em contratação, fechado sem contrato, não se aplica ou falta. */
export async function listaDaObra(obraId: string): Promise<ItemListaObra[]> {
  const supabase = await criarClienteServidor();
  const [padrao, { data: itens }, { data: cs }] = await Promise.all([
    listarProjetosPadrao(),
    supabase.from("projeto_obra_itens").select("projeto_numero, situacao, fornecedor, valor, data, pago, observacao").eq("obra_id", obraId),
    supabase.from("contratacoes").select("id, codigo, situacao, fornecedor_nome, sienge_contrato, sienge_solicitacao").eq("obra_id", obraId).eq("fluxo_versao", 4).neq("situacao", "cancelada"),
  ]);
  const ids = (cs ?? []).map((c) => c.id);
  const { data: disciplinas } = ids.length
    ? await supabase.from("projeto_disciplinas").select("contratacao_id, projeto_numero").in("contratacao_id", ids)
    : { data: [] as { contratacao_id: string; projeto_numero: number | null }[] };
  // Tipo desativado só aparece na obra que já tem contrato ou marcação dele.
  const usados = new Set<number>([...(itens ?? []).map((i) => i.projeto_numero), ...(disciplinas ?? []).flatMap((d) => (d.projeto_numero == null ? [] : [d.projeto_numero]))]);
  return padrao.filter((p) => p.ativo || usados.has(p.numero)).map((p) => {
    const contratos = (cs ?? [])
      .filter((c) => (disciplinas ?? []).some((d) => d.contratacao_id === c.id && d.projeto_numero === p.numero))
      .map((c) => ({ id: c.id, codigo: codigoExibicao(c), fornecedor: c.fornecedor_nome, situacao: c.situacao }));
    const item = (itens ?? []).find((i) => i.projeto_numero === p.numero);
    const situacao: SituacaoItemObra = contratos.some((c) => c.situacao === "liberada")
      ? "contratado"
      : contratos.length > 0
        ? "em_contratacao"
        : item?.situacao === "sem_contrato"
          ? "sem_contrato"
          : item?.situacao === "nao_se_aplica"
            ? "nao_se_aplica"
            : "falta";
    return {
      ...p,
      situacao,
      contratos,
      semContrato: item?.situacao === "sem_contrato" ? { fornecedor: item.fornecedor ?? "—", valor: Number(item.valor ?? 0), data: item.data ?? "", pago: item.pago } : null,
      observacao: item?.observacao ?? null,
    };
  });
}

/** Obras ativas, para escolher onde abrir a contratação de projeto e qual lista ver. */
export const obrasAtivas = cache(async (): Promise<{ id: string; nome: string; prefixoSienge: string | null }[]> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("obras").select("id, nome, prefixo_sienge").eq("ativa", true).order("nome");
  return (data ?? []).map((o) => ({ id: o.id, nome: o.nome, prefixoSienge: o.prefixo_sienge }));
});
