import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, describe, expect, test, vi } from "vitest";
import { CamposContratacaoProjeto } from "@/components/app/campos-contratacao-projeto";
import { MudarAreaProjeto, NovoAditivoProjeto } from "@/components/app/mudancas-projeto";
import type { DisciplinaCalculo, ParcelaCalculo } from "@/lib/projetos";

let aprovar = false;
const agente = createAgent({ allow: (passo) => !passo.confirm || aprovar });
afterEach(() => {
  cleanup();
  aprovar = false;
});
const esperar = () => act(() => new Promise((r) => setTimeout(r, 0)));
// Digitar campo a campo é lento no jsdom (máscara de R$ a cada tecla).
const LENTO = 30_000;

const projetos = [
  { numero: 15, nome: "Elétrico", fases: "EP · AP · PL · PR · EX", temPL: true },
  { numero: 16, nome: "Telecom", fases: "EP · AP · PR · EX", temPL: false },
];
const obras = [{ id: "o1", nome: "Block" }];

const parcela = (id: string, percentual: number, valor: number, paga = false): ParcelaCalculo => ({
  id, percentual, valor, origem: "base", entregueEm: paga ? "2026-12-01" : null, pagaEm: paga ? "2026-12-01" : null,
});
const disciplinas: DisciplinaCalculo[] = [
  { id: "el", nome: "Elétrica", precoM2: 2.7, parcelas: [parcela("ep", 10, 270, true), parcela("ap", 15, 405, true), parcela("pl1", 7.5, 202.5), parcela("pl2", 7.5, 202.5), parcela("pr", 25, 675), parcela("ex", 35, 945)] },
  { id: "tc", nome: "Telecom", precoM2: 1.8, parcelas: [parcela("ep", 10, 180), parcela("ap", 15, 270), parcela("pr", 40, 720), parcela("ex", 35, 630)] },
];

describe("Trilha de Projetos: abertura", () => {
  test("todo controle tem nome para o agente", async () => {
    render(<form><CamposContratacaoProjeto obras={obras} projetos={projetos} /></form>);
    await esperar();
    const componentes = agente.snapshot().filter((e) => !e.offPage && e.component !== "more");
    for (const e of componentes) expect(e.label, `${e.component} ${e.ref} sem nome`).toBeTruthy();
    const rotulos = componentes.map((e) => e.label);
    for (const r of ["Obra", "Objeto do contrato", "Como chegou ao fornecedor", "Preço do contrato", "Aceite de proposta", "% de Estudo preliminar"]) expect(rotulos).toContain(r);
  });

  test("escolher disciplina, área e R$/m² mostra a prévia com as parcelas", async () => {
    const usuario = userEvent.setup();
    render(<form><CamposContratacaoProjeto obras={obras} projetos={projetos} /></form>);
    await usuario.click(screen.getByRole("checkbox", { name: /15 Elétrico/ }));
    await usuario.type(screen.getByRole("textbox", { name: "Área do empreendimento (m²)" }), "100000");
    await usuario.type(screen.getByRole("textbox", { name: "R$/m² de Elétrico" }), "270");
    const previa = screen.getByRole("region", { name: "Prévia do contrato" });
    expect(previa.textContent).toMatch(/Prévia: R\$\s2\.700,00/);
    expect(previa.textContent).toMatch(/EP R\$\s270,00/);
    expect(previa.textContent).toMatch(/EX R\$\s945,00/);
    expect(screen.getByRole("status").textContent).toContain("Soma: 100%");
  }, LENTO);

  test("disciplina sem projeto legal passa o PL para o pré-executivo", async () => {
    const usuario = userEvent.setup();
    render(<form><CamposContratacaoProjeto obras={obras} projetos={projetos} /></form>);
    await usuario.click(screen.getByRole("checkbox", { name: /16 Telecom/ }));
    expect(screen.getByRole("checkbox", { name: "Tem projeto legal (PL)" }).getAttribute("aria-checked")).toBe("false");
    await usuario.type(screen.getByRole("textbox", { name: "Área do empreendimento (m²)" }), "100000");
    await usuario.type(screen.getByRole("textbox", { name: "R$/m² de Telecom" }), "180");
    expect(screen.getByRole("region", { name: "Prévia do contrato" }).textContent).toMatch(/PR R\$\s720,00/);
  }, LENTO);

  test("aceite como parcela entra nas etapas e a soma avisa quando passa de 100%", async () => {
    const usuario = userEvent.setup();
    render(<form><CamposContratacaoProjeto obras={obras} projetos={projetos} /></form>);
    await usuario.click(screen.getByRole("radio", { name: /Parcela paga/ }));
    const aceite = screen.getByRole("textbox", { name: "% de Aceite de proposta" });
    await usuario.clear(aceite);
    await usuario.type(aceite, "5");
    expect(screen.getByRole("status").textContent).toContain("Soma: 105% (precisa ser 100%)");
  }, LENTO);
});

describe("Trilha de Projetos: parcelas editáveis", () => {
  test("nova parcela, nome livre, remover e dividir igual", async () => {
    const usuario = userEvent.setup();
    render(<form><CamposContratacaoProjeto obras={obras} projetos={projetos} /></form>);
    expect(screen.getAllByRole("textbox", { name: /^Nome da parcela/ })).toHaveLength(6);
    await usuario.click(screen.getByRole("button", { name: /Nova parcela/ }));
    await usuario.click(screen.getByRole("button", { name: /Nova parcela/ }));
    const nova = screen.getByRole("textbox", { name: "Nome da parcela 8" });
    await usuario.type(nova, "Aprovação na Prefeitura");
    expect(screen.getByRole("textbox", { name: "% de Aprovação na Prefeitura" })).toBeTruthy();
    await usuario.click(screen.getByRole("checkbox", { name: /parcela 8 é do projeto legal/ }));
    await usuario.click(screen.getByRole("button", { name: "Remover parcela 7" }));
    expect(screen.getAllByRole("textbox", { name: /^Nome da parcela/ })).toHaveLength(7);
    await usuario.click(screen.getByRole("button", { name: "Dividir igual" }));
    expect(screen.getByRole("status").textContent).toContain("Soma: 100%");
    const pcts = screen.getAllByRole("textbox", { name: /^% de/ }).map((e) => (e as HTMLInputElement).value);
    expect(pcts).toEqual(["14,285", "14,285", "14,285", "14,285", "14,285", "14,285", "14,29"]);
    const form = document.querySelector("form")!;
    const dados = new FormData(form);
    expect(dados.getAll("etapa_nome").at(-1)).toBe("Aprovação na Prefeitura");
    expect(dados.getAll("etapa_pl")).toEqual(["0", "0", "1", "1", "0", "0", "1"]);
  }, LENTO);

  test("nomes repetidos são avisados", async () => {
    const usuario = userEvent.setup();
    render(<form><CamposContratacaoProjeto obras={obras} projetos={projetos} /></form>);
    const nome = screen.getByRole("textbox", { name: "Nome da parcela 2" });
    await usuario.clear(nome);
    await usuario.type(nome, "ep");
    expect(screen.getByRole("status").textContent).toContain("mesmo nome");
  }, LENTO);
});

describe("Trilha de Projetos: mudanças no contrato", () => {
  test("mudar a área mostra a prévia por disciplina e o aditivo antes de gravar", async () => {
    const usuario = userEvent.setup();
    let enviado: FormData | null = null;
    const acao = vi.fn(async (_: object, dados: FormData) => {
      enviado = dados;
      return { ok: "Área alterada." };
    });
    render(<MudarAreaProjeto acao={acao} disciplinas={disciplinas} areaAtual={1000} />);
    const botao = screen.getByRole("button", { name: "Gravar nova área" });
    expect(botao.hasAttribute("disabled")).toBe(true);
    await usuario.type(screen.getByRole("textbox", { name: "Área nova (m²)" }), "120000");
    const previa = screen.getByRole("region", { name: "Prévia da mudança de área" });
    expect(within(previa).getByText("Elétrica").nextSibling?.textContent).toMatch(/2\.700,00 → R\$\s3\.240,00/);
    expect(previa.textContent).toMatch(/Aditivo\+R\$\s900,00/);
    expect(botao.getAttribute("data-agent-confirm")).toBeTruthy();
    await usuario.click(botao);
    await esperar();
    expect(acao).toHaveBeenCalledOnce();
    expect(enviado!.get("area")).toBe("1.200,00");
    expect(enviado!.get("motivo")).toBe("Mudança de área do empreendimento");
    expect(await screen.findByRole("status")).toBeTruthy();
  }, LENTO);

  test("área que deixaria parcela negativa: avisa e não deixa gravar", async () => {
    const usuario = userEvent.setup();
    render(<MudarAreaProjeto acao={vi.fn()} disciplinas={disciplinas} areaAtual={1000} />);
    await usuario.type(screen.getByRole("textbox", { name: "Área nova (m²)" }), "1000");
    expect(screen.getByRole("alert").textContent).toMatch(/negativas em Elétrica/);
    expect(screen.getByRole("button", { name: "Gravar nova área" }).hasAttribute("disabled")).toBe(true);
  }, LENTO);

  test("o agente só registra aditivo com a confirmação de uma pessoa", async () => {
    const acao = vi.fn(async () => ({ ok: "Aditivo registrado." }));
    render(<NovoAditivoProjeto acao={acao} disciplinas={[{ id: "tc", nome: "Telecom" }]} />);
    await esperar();
    const passos = { steps: [{ ref: "Descrição", action: "setValue", args: ["Cabeamento extra"] }, { ref: "Registrar aditivo", action: "press", args: [] }] };
    expect((await agente.act(passos)).ok).toBe(false);
    expect(acao).not.toHaveBeenCalled();
    aprovar = true;
    expect((await agente.act(passos)).ok).toBe(true);
    await esperar();
    expect(acao).toHaveBeenCalledOnce();
  });
});
