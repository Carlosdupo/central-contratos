import { describe, expect, test } from "vitest";
import {
  ETAPAS_MODELO, dividir, ehDoPL, etapasDaDisciplina, percentuaisIguais, lerNumero, previaAbertura, previaArea, previaReajuste, reajusteVencido, redistribuir, somaPercentuais, totaisDoContrato,
  type DisciplinaCalculo, type ParcelaCalculo,
} from "@/lib/projetos";

// Os mesmos números do teste do banco (supabase/tests/database/trilha_projetos.test.sql): as duas regras precisam bater.
const parcela = (id: string, percentual: number, valor: number, estado: "aberta" | "entregue" | "paga" = "aberta"): ParcelaCalculo => ({
  id, percentual, valor, origem: "base", entregueEm: estado === "aberta" ? null : "2026-12-01", pagaEm: estado === "paga" ? "2026-12-01" : null,
});

const eletrica = (): DisciplinaCalculo => ({
  id: "el", nome: "Elétrica", precoM2: 2.7,
  parcelas: [parcela("ep", 10, 270, "paga"), parcela("ap", 15, 405, "entregue"), parcela("pl1", 7.5, 202.5), parcela("pl2", 7.5, 202.5), parcela("pr", 25, 675), parcela("ex", 35, 945)],
});
const telecom = (): DisciplinaCalculo => ({
  id: "tc", nome: "Telecom", precoM2: 1.8,
  parcelas: [parcela("ep", 10, 180), parcela("ap", 15, 270), parcela("pr", 40, 720), parcela("ex", 35, 630)],
});

describe("Trilha de Projetos: valores", () => {
  test("dividir: centavos certos e a última parcela fica com a sobra", () => {
    expect(dividir(100, [1, 1, 1])).toEqual([33.33, 33.33, 33.34]);
    expect(dividir(2700, ETAPAS_MODELO.map((e) => e.percentual))).toEqual([270, 405, 202.5, 202.5, 675, 945]);
    expect(dividir(50, [0, 0])).toEqual([0, 50]);
  });

  test("o modelo soma 100% e, sem projeto legal, o PL vai para o PR", () => {
    expect(somaPercentuais(ETAPAS_MODELO)).toBe(100);
    const sem = etapasDaDisciplina(ETAPAS_MODELO, false);
    expect(sem.map((e) => `${e.etapa}:${e.percentual}`)).toEqual(["EP:10", "AP:15", "PR:40", "EX:35"]);
    expect(somaPercentuais(sem)).toBe(100);
    expect(ETAPAS_MODELO.find((e) => e.etapa === "PR")?.percentual).toBe(25); // o modelo não é alterado
  });

  test("prévia da abertura: área × R$/m² e parcelas pelos %", () => {
    const [el, tc] = previaAbertura(1000, ETAPAS_MODELO, [
      { nome: "Elétrica", precoM2: 2.7, valor: null, temPL: true },
      { nome: "Telecom", precoM2: 1.8, valor: null, temPL: false },
    ]);
    expect(el.valor).toBe(2700);
    expect(tc.parcelas.map((p) => p.valor)).toEqual([180, 270, 720, 630]);
  });

  test("mudança de área: entregue e paga ficam, o resto se redistribui (igual ao banco)", () => {
    const novo = redistribuir(eletrica(), 3240);
    expect(novo.parcelas.map((p) => p.valor)).toEqual([270, 405, 256.5, 256.5, 855, 1197]);
    const previa = previaArea([eletrica(), telecom()], 1000, 1200);
    expect(previa.erro).toBeUndefined();
    expect(previa.diferenca).toBe(900);
    expect(previa.linhas).toEqual([
      { disciplina: "Elétrica", antes: 2700, depois: 3240 },
      { disciplina: "Telecom", antes: 1800, depois: 2160 },
    ]);
  });

  test("área que deixaria parcela negativa vira erro na prévia", () => {
    expect(previaArea([eletrica()], 1000, 10).erro).toMatch(/negativas em Elétrica/);
  });

  test("sem parcela em aberto, a diferença vira uma parcela de ajuste", () => {
    const tudoPago: DisciplinaCalculo = { id: "x", nome: "Sondagem", precoM2: 1, parcelas: [parcela("a", 100, 1000, "paga")] };
    const novo = redistribuir(tudoPago, 1100);
    expect(novo.parcelas.at(-1)).toMatchObject({ percentual: 0, valor: 100, origem: "base" });
  });

  test("reajuste INCC: só o que está em aberto", () => {
    expect(previaReajuste([redistribuir(eletrica(), 3240), redistribuir(telecom(), 2160)], 10)).toBe(472.5);
  });

  test("totais: atual, pago, entregue a pagar e % executado", () => {
    const t = totaisDoContrato(4500, [...eletrica().parcelas, ...telecom().parcelas], [{ valor: 900 }, { valor: 472.5 }]);
    expect(t).toMatchObject({ original: 4500, aditivos: 1372.5, atual: 4500, pago: 270, entregueAPagar: 405, aPagar: 4230, executado: 6 });
  });

  test("reajuste INCC vence no aniversário da data-base", () => {
    expect(reajusteVencido("2025-03-10", "2026-03-09", null)).toBeNull();
    expect(reajusteVencido("2025-03-10", "2026-03-10", null)).toBe("2026-03-10");
    expect(reajusteVencido("2025-03-10", "2026-12-09", "2026-04-01")).toBeNull();
    expect(reajusteVencido("2026-02-01", "2026-12-09", null)).toBeNull();
  });

  test("lerNumero aceita 1.234,56, 19518.39 e 7,5", () => {
    expect(lerNumero("19.518,39")).toBe(19518.39);
    expect(lerNumero("20.500")).toBe(20500);
    expect(lerNumero("19518.39")).toBe(19518.39);
    expect(lerNumero("7,5")).toBe(7.5);
    expect(lerNumero("")).toBeNaN();
    expect(lerNumero("abc")).toBeNaN();
  });
});

describe("Parcelas editáveis", () => {
  test("dividir igual: 8 parcelas de 12,5% e sobra na última", () => {
    expect(percentuaisIguais(8)).toEqual(Array(8).fill(12.5));
    const tres = percentuaisIguais(3);
    expect(tres).toEqual([33.333, 33.333, 33.334]);
    expect(somaPercentuais(tres.map((percentual) => ({ percentual })))).toBe(100);
  });

  test("a marca PL vale sobre o nome", () => {
    expect(ehDoPL({ etapa: "Protocolo na Prefeitura", percentual: 10, pl: true })).toBe(true);
    expect(ehDoPL({ etapa: "PL protocolo", percentual: 10, pl: false })).toBe(false);
    expect(ehDoPL({ etapa: "PL protocolo", percentual: 10 })).toBe(true);
  });

  test("sem projeto legal: parcelas marcadas PL vão para a última quando não há PR (igual ao banco)", () => {
    const arq = ["Aceite", "30 dias", "Entrega EP", "Aprovação EP", "Protocolo", "AP tipo", "AP embasamento", "Aprovação"].map((etapa, i) => ({ etapa, percentual: 12.5, pl: i === 4 || i === 7 }));
    const sem = etapasDaDisciplina(arq, false);
    expect(sem).toHaveLength(6);
    expect(sem[5]).toEqual({ etapa: "AP embasamento", percentual: 37.5, pl: false });
    expect(etapasDaDisciplina(arq, true)).toHaveLength(8);
  });
});
