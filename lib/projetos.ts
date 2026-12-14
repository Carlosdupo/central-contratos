// Regras de valor da trilha de Projetos (fluxo 4). O banco grava com as mesmas regras
// (supabase/migrations/20261209120000_trilha_projetos.sql); aqui ficam a prévia da tela e os totais.
//   valor da disciplina = área × R$/m² (ou valor fechado); parcela = valor × % (centavos; a última fica com a sobra).
//   Disciplina sem projeto legal: os % do PL passam para o PR.
//   Mudança de área: entregue ou paga fica pelo valor antigo; o resto se divide pelos %; a diferença vira aditivo.

/** Parcela de pagamento. `pl`: é do projeto legal; sem a marca, vale o nome começando com "PL". */
export type EtapaPagamento = { etapa: string; percentual: number; pl?: boolean };

export const ehDoPL = (e: EtapaPagamento) => e.pl ?? e.etapa.trim().toUpperCase().startsWith("PL");

/** Divide 100% em n partes iguais (3 casas); a última fica com a sobra. Ex.: 8 parcelas de 12,5%. */
export function percentuaisIguais(n: number): number[] {
  if (n <= 0) return [];
  const parte = Math.floor(100_000 / n) / 1000;
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? Math.round((100 - parte * (n - 1)) * 1000) / 1000 : parte));
}

/** Modelo da tabela de pagamentos dos complementares (setor de Projetos, 08/12/2026). */
export const ETAPAS_MODELO: EtapaPagamento[] = [
  { etapa: "EP", percentual: 10 },
  { etapa: "AP", percentual: 15 },
  { etapa: "PL protocolo", percentual: 7.5 },
  { etapa: "PL aprovação", percentual: 7.5 },
  { etapa: "PR", percentual: 25 },
  { etapa: "EX", percentual: 35 },
];

export const NOME_ETAPA: Record<string, string> = {
  Aceite: "Aceite de proposta",
  EP: "Estudo preliminar",
  AP: "Anteprojeto",
  "PL protocolo": "Projeto legal: protocolo",
  "PL aprovação": "Projeto legal: aprovação",
  PR: "Pré-executivo",
  EX: "Executivo",
  Ajuste: "Ajuste de área",
};
export const nomeDaEtapa = (etapa: string) => NOME_ETAPA[etapa] ?? etapa;

export const MOTIVOS_ADITIVO = [
  "Mudança de área do empreendimento",
  "Pedido do cliente ou da incorporação",
  "Mudança de produto (tipologia, nº de unidades)",
  "Exigência da prefeitura ou de órgão aprovador",
  "Compatibilização entre projetos",
  "Inclusão de disciplina ou serviço",
  "Revisão por erro de projeto",
  "Outro",
] as const;

export const TIPO_ADITIVO: Record<string, string> = { area: "Área", reajuste: "Reajuste INCC", escopo: "Escopo", prazo: "Prazo", outro: "Outro" };

const centavos = (reais: number) => Math.round(reais * 100);
const reais = (c: number) => c / 100;
export const arredondar = (v: number) => reais(centavos(v));

/** Divide o total pelos pesos, em centavos; a última parte fica com a sobra. Pesos todos zero: tudo na última. */
export function dividir(total: number, pesos: number[]): number[] {
  if (pesos.length === 0) return [];
  const totalC = centavos(total);
  const soma = pesos.reduce((a, b) => a + b, 0);
  let usado = 0;
  return pesos.map((peso, i) => {
    if (i === pesos.length - 1) return reais(totalC - usado);
    const parte = soma === 0 ? 0 : Math.round((totalC * peso) / soma);
    usado += parte;
    return reais(parte);
  });
}

export const somaPercentuais = (etapas: Pick<EtapaPagamento, "percentual">[]) =>
  Math.round(etapas.reduce((a, e) => a + e.percentual, 0) * 1000) / 1000;

/** Etapas de uma disciplina: sem projeto legal, os % do PL vão para o PR (ou para a última etapa). */
export function etapasDaDisciplina(etapas: EtapaPagamento[], temPL: boolean): EtapaPagamento[] {
  if (temPL) return etapas;
  const ehPL = ehDoPL;
  const pl = etapas.filter(ehPL).reduce((a, e) => a + e.percentual, 0);
  const resto = etapas.filter((e) => !ehPL(e)).map((e) => ({ ...e }));
  if (pl > 0 && resto.length > 0) {
    const alvo = resto.find((e) => e.etapa === "PR") ?? resto[resto.length - 1];
    alvo.percentual = Math.round((alvo.percentual + pl) * 1000) / 1000;
  }
  return resto;
}

export type ParcelaCalculo = { id: string; percentual: number; valor: number; origem: "base" | "aditivo"; entregueEm: string | null; pagaEm: string | null };
export type DisciplinaCalculo = { id: string; nome: string; precoM2: number | null; parcelas: ParcelaCalculo[] };

export const travada = (p: Pick<ParcelaCalculo, "entregueEm">) => p.entregueEm !== null;
const somaC = (ps: Pick<ParcelaCalculo, "valor">[]) => ps.reduce((a, p) => a + centavos(p.valor), 0);
export const valorDaDisciplina = (d: Pick<DisciplinaCalculo, "parcelas">) => reais(somaC(d.parcelas));
const baseDa = (d: DisciplinaCalculo) => reais(somaC(d.parcelas.filter((p) => p.origem === "base")));

/** Nova base da disciplina: parcelas travadas mantêm o valor; o resto se divide pelas em aberto. Erro se ficar negativo. */
export function redistribuir(d: DisciplinaCalculo, novaBase: number): DisciplinaCalculo {
  const base = d.parcelas.filter((p) => p.origem === "base");
  const restoC = centavos(novaBase) - somaC(base.filter(travada));
  if (restoC < 0) throw new Error(`A mudança deixaria parcelas negativas em ${d.nome}: o valor novo é menor que o já entregue ou pago.`);
  const abertas = base.filter((p) => !travada(p));
  if (abertas.length === 0) {
    if (restoC === 0) return d;
    const ajuste: ParcelaCalculo = { id: `${d.id}-ajuste`, percentual: 0, valor: reais(restoC), origem: "base", entregueEm: null, pagaEm: null };
    return { ...d, parcelas: [...d.parcelas, ajuste] };
  }
  const valores = new Map(abertas.map((p, i) => [p.id, dividir(reais(restoC), abertas.map((a) => a.percentual))[i]]));
  return { ...d, parcelas: d.parcelas.map((p) => (valores.has(p.id) ? { ...p, valor: valores.get(p.id)! } : p)) };
}

export type PreviaArea = { linhas: { disciplina: string; antes: number; depois: number }[]; diferenca: number; erro?: string };

/** Prévia da mudança de área: cada disciplina por m² muda (área nova − área atual) × R$/m². */
export function previaArea(disciplinas: DisciplinaCalculo[], areaAtual: number, areaNova: number): PreviaArea {
  try {
    const delta = arredondar(areaNova) - areaAtual;
    const linhas = disciplinas.map((d) => {
      const antes = valorDaDisciplina(d);
      if (d.precoM2 == null) return { disciplina: d.nome, antes, depois: antes };
      const depois = valorDaDisciplina(redistribuir(d, arredondar(baseDa(d) + arredondar(delta * d.precoM2))));
      return { disciplina: d.nome, antes, depois };
    });
    return { linhas, diferenca: reais(linhas.reduce((a, l) => a + centavos(l.depois) - centavos(l.antes), 0)) };
  } catch (e) {
    return { linhas: [], diferenca: 0, erro: (e as Error).message };
  }
}

/** Prévia do reajuste: só as parcelas em aberto, cada uma arredondada. */
export function previaReajuste(disciplinas: DisciplinaCalculo[], percentual: number): number {
  const fator = 1 + percentual / 100;
  return reais(
    disciplinas.reduce((a, d) => a + d.parcelas.filter((p) => !travada(p)).reduce((b, p) => b + centavos(arredondar(p.valor * fator)) - centavos(p.valor), 0), 0),
  );
}

/** Prévia da abertura: valor de cada disciplina e das parcelas. */
export function previaAbertura(area: number | null, etapas: EtapaPagamento[], disciplinas: { nome: string; precoM2: number | null; valor: number | null; temPL: boolean }[]) {
  return disciplinas.map((d) => {
    const valor = area != null && d.precoM2 != null ? arredondar(area * d.precoM2) : arredondar(d.valor ?? 0);
    const ets = etapasDaDisciplina(etapas, d.temPL);
    const valores = dividir(valor, ets.map((e) => e.percentual));
    return { nome: d.nome, valor, parcelas: ets.map((e, i) => ({ etapa: e.etapa, percentual: e.percentual, valor: valores[i] })) };
  });
}

export type TotaisProjeto = { original: number; aditivos: number; atual: number; pago: number; entregueAPagar: number; aPagar: number; executado: number };

export function totaisDoContrato(valorOriginal: number, parcelas: Pick<ParcelaCalculo, "valor" | "entregueEm" | "pagaEm">[], aditivos: { valor: number }[]): TotaisProjeto {
  const atualC = somaC(parcelas);
  const pagoC = somaC(parcelas.filter((p) => p.pagaEm));
  const entregueC = somaC(parcelas.filter((p) => p.entregueEm && !p.pagaEm));
  return {
    original: valorOriginal,
    aditivos: reais(aditivos.reduce((a, x) => a + centavos(x.valor), 0)),
    atual: reais(atualC),
    pago: reais(pagoC),
    entregueAPagar: reais(entregueC),
    aPagar: reais(atualC - pagoC),
    executado: atualC > 0 ? Math.round((pagoC / atualC) * 1000) / 10 : 0,
  };
}

/** Reajuste INCC: vence a cada aniversário da data-base. Devolve a data do aniversário se já passou e não houve reajuste desde ele. */
export function reajusteVencido(dataBase: string, hoje: string, ultimoReajuste: string | null): string | null {
  const [a, m, d] = dataBase.split("-").map(Number);
  const [ah] = hoje.split("-").map(Number);
  let ano = ah;
  const aniversario = (y: number) => `${y}-${String(m).padStart(2, "0")}-${String(Math.min(d, m === 2 ? 28 : d)).padStart(2, "0")}`;
  if (aniversario(ano) > hoje) ano -= 1;
  if (ano <= a) return null;
  const data = aniversario(ano);
  return ultimoReajuste && ultimoReajuste >= data ? null : data;
}

/** "1.234,5" ou "1234.5" -> número (área e %). Vazio ou inválido -> NaN. */
export function lerNumero(v: FormDataEntryValue | null | undefined): number {
  const t = String(v ?? "").trim();
  if (t === "") return NaN;
  const normal = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) || t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  return /^-?\d+(\.\d+)?$/.test(normal) ? Number(normal) : NaN;
}
