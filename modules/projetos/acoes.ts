"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { exigirPapel } from "@/modules/acesso/sessao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { cnpjValido, somenteDigitos } from "@/lib/documentos-br";
import { lerValor } from "@/lib/valor-reais";
import { lerNumero, somaPercentuais } from "@/lib/projetos";
import { mensagemDeErro, type EstadoFormulario } from "@/lib/formulario";
import { despacharPendentes } from "@/modules/notificacoes/enviar";

// Ações da trilha de Projetos (fluxo 4). Só o perfil Projetos grava; o banco confere de novo.

const uuid = z.uuid();
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data.");

const recarregar = (contratacao?: string) => {
  after(() => despacharPendentes(10).catch(() => undefined));
  if (contratacao) revalidatePath(`/contratacoes/${contratacao}`);
  revalidatePath("/projetos");
  revalidatePath("/projetos/lista");
  revalidatePath("/contratacoes");
  revalidatePath("/painel");
};

const esquemaAbertura = z.object({
  obra: z.uuid("Escolha a obra."),
  servico: z.string().trim().min(3, "Descreva o objeto do contrato.").max(200),
  fornecedor: z.string().trim().min(2, "Informe o fornecedor.").max(160),
  cnpj: z.string().transform(somenteDigitos).refine((v) => v === "" || cnpjValido(v), "CNPJ inválido.").transform((v) => v || null),
  origem: z.enum(["tres_orcamentos", "orcamento_unico"], { message: "Informe a origem: 3 orçamentos ou orçamento único." }),
  modo: z.enum(["m2", "fechado"], { message: "Escolha: preço por m² ou valor fechado." }),
  area: z.number().positive("Informe a área em m².").max(10_000_000).nullable(),
  aceite: z.enum(["marco", "parcela"], { message: "Informe como é o aceite da proposta." }),
  etapas: z
    .array(z.object({ etapa: z.string().trim().min(1, "Dê um nome a cada parcela.").max(40, "O nome da parcela cabe em até 40 letras."), percentual: z.number().min(0).max(100), pl: z.boolean() }))
    .min(1, "Informe as parcelas de pagamento.")
    .max(12, "No máximo 12 parcelas.")
    .refine((es) => new Set(es.map((e) => e.etapa.trim().toLowerCase())).size === es.length, "Duas parcelas com o mesmo nome: mude um deles."),
  disciplinas: z
    .array(z.object({ projeto: z.number().int(), nome: z.string().min(2).max(80), preco_m2: z.number().positive().nullable(), valor: z.number().positive().nullable(), tem_pl: z.boolean() }))
    .min(1, "Escolha pelo menos uma disciplina.")
    .max(40),
}).refine((d) => d.modo === "fechado" || d.area !== null, { message: "Informe a área em m².", path: ["area"] })
  .refine((d) => somaPercentuais(d.etapas) === 100, { message: "Os % das etapas de pagamento precisam somar 100.", path: ["etapas"] })
  .refine((d) => d.disciplinas.every((x) => (d.modo === "m2" ? x.preco_m2 !== null : x.valor !== null)), {
    message: "Informe o preço de cada disciplina escolhida.", path: ["disciplinas"],
  });

export async function abrirContratacaoProjeto(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos");
  const modo = dados.get("modo");
  const nomes = dados.getAll("etapa_nome").map(String);
  const pcts = dados.getAll("etapa_pct").map((v) => lerNumero(v));
  const pls = dados.getAll("etapa_pl").map(String);
  if (pcts.some((p) => Number.isNaN(p))) return { erro: "Informe o % de cada etapa de pagamento (0 para não usar)." };
  const etapas = nomes.map((etapa, i) => ({ etapa, percentual: pcts[i], pl: pls[i] === "1" })).filter((e) => e.percentual > 0);
  const numeros = dados.getAll("disciplina").map(Number).filter(Number.isInteger);
  const disciplinas = numeros.map((n) => {
    const preco = lerValor(dados.get(`preco_${n}`));
    const valor = lerValor(dados.get(`valor_${n}`));
    return {
      projeto: n,
      nome: String(dados.get(`nome_${n}`) ?? "").trim(),
      preco_m2: modo === "m2" && Number.isFinite(preco) && preco > 0 ? preco : null,
      valor: modo === "fechado" && Number.isFinite(valor) && valor > 0 ? valor : null,
      tem_pl: dados.get(`pl_${n}`) === "on",
    };
  });
  const area = lerNumero(dados.get("area"));
  const lido = esquemaAbertura.safeParse({
    obra: dados.get("obra"),
    servico: dados.get("servico"),
    fornecedor: dados.get("fornecedor"),
    cnpj: String(dados.get("cnpj") ?? ""),
    origem: dados.get("origem"),
    modo,
    area: modo === "m2" ? (Number.isFinite(area) ? area : null) : null,
    aceite: dados.get("aceite"),
    etapas,
    disciplinas,
  });
  if (!lido.success) return { erro: lido.error.issues[0].message };
  const d = lido.data;
  if (d.aceite === "marco" && d.etapas.some((e) => e.etapa === "Aceite")) return { erro: "Aceite como marco não tem parcela: deixe o % do aceite em 0." };
  if (d.aceite === "parcela" && !d.etapas.some((e) => e.etapa === "Aceite")) return { erro: "Informe o % do aceite de proposta." };
  const supabase = await criarClienteServidor();
  const { data: id, error } = await supabase.rpc("abrir_contratacao_projeto", {
    p_obra: d.obra,
    p_servico: d.servico,
    p_fornecedor: d.fornecedor,
    p_cnpj: d.cnpj,
    p_origem: d.origem,
    p_area: d.area,
    p_aceite: d.aceite,
    p_etapas: d.etapas,
    p_disciplinas: d.disciplinas.map((x) => (d.modo === "m2" ? { ...x, valor: null } : { ...x, preco_m2: null })),
  });
  if (error || !id) return { erro: mensagemDeErro(error, "Não foi possível abrir a contratação de projeto.") };
  recarregar(id);
  redirect(`/contratacoes/${id}`);
}

const situacaoParcela = z.enum(["aberta", "entregue", "paga"]);

export async function marcarParcelaProjeto(contratacao: string, parcela: string, situacao: string, _: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos");
  const s = situacaoParcela.safeParse(situacao);
  if (!uuid.safeParse(contratacao).success || !uuid.safeParse(parcela).success || !s.success) return { erro: "Dados inválidos." };
  const quando = String(dados.get("data") ?? "");
  if (quando && !data.safeParse(quando).success) return { erro: "Data inválida." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("marcar_parcela_projeto", { p_parcela: parcela, p_situacao: s.data, p_data: quando || undefined });
  if (error) return { erro: mensagemDeErro(error, "Não foi possível salvar a parcela.") };
  recarregar(contratacao);
  return { ok: s.data === "paga" ? "Parcela paga." : s.data === "entregue" ? "Parcela entregue." : "Parcela em aberto." };
}

const motivo = z.string().trim().min(3, "Escolha o motivo.").max(120);
const descricao = z.string().trim().max(500, "Descrição grande demais.");

export async function alterarAreaProjeto(contratacao: string, _: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos");
  if (!uuid.safeParse(contratacao).success) return { erro: "Dados inválidos." };
  const area = lerNumero(dados.get("area"));
  if (!Number.isFinite(area) || area <= 0) return { erro: "Informe a área nova em m²." };
  const m = motivo.safeParse(dados.get("motivo"));
  if (!m.success) return { erro: m.error.issues[0].message };
  const t = descricao.safeParse(String(dados.get("descricao") ?? ""));
  if (!t.success) return { erro: t.error.issues[0].message };
  const supabase = await criarClienteServidor();
  const { data: diferenca, error } = await supabase.rpc("alterar_area_projeto", { p_contratacao: contratacao, p_area: area, p_motivo: m.data, p_descricao: t.data || undefined });
  if (error) return { erro: mensagemDeErro(error, "Não foi possível mudar a área.") };
  recarregar(contratacao);
  return { ok: `Área alterada. Aditivo de ${Number(diferenca).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} registrado.` };
}

export async function reajustarProjeto(contratacao: string, _: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos");
  if (!uuid.safeParse(contratacao).success) return { erro: "Dados inválidos." };
  const pct = lerNumero(dados.get("percentual"));
  if (!Number.isFinite(pct) || pct === 0 || pct < -50 || pct > 100) return { erro: "Informe o % do INCC (entre -50 e 100)." };
  const t = descricao.safeParse(String(dados.get("descricao") ?? ""));
  if (!t.success) return { erro: t.error.issues[0].message };
  const supabase = await criarClienteServidor();
  const { data: diferenca, error } = await supabase.rpc("reajustar_projeto", { p_contratacao: contratacao, p_percentual: pct, p_descricao: t.data || undefined });
  if (error) return { erro: mensagemDeErro(error, "Não foi possível reajustar.") };
  recarregar(contratacao);
  return { ok: `Reajuste registrado: ${Number(diferenca).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.` };
}

const esquemaAditivo = z.object({
  tipo: z.enum(["escopo", "prazo", "outro"], { message: "Escolha o tipo do aditivo." }),
  motivo,
  descricao,
  disciplina: z.uuid().nullable(),
  valor: z.number().min(0).max(1e11).nullable(),
}).refine((a) => !a.valor || a.tipo !== "prazo", { message: "Aditivo de prazo não tem valor.", path: ["valor"] })
  .refine((a) => !a.valor || !!a.disciplina, { message: "Escolha a disciplina do aditivo.", path: ["disciplina"] });

export async function registrarAditivoProjeto(contratacao: string, _: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos");
  if (!uuid.safeParse(contratacao).success) return { erro: "Dados inválidos." };
  const valor = lerValor(dados.get("valor"));
  const lido = esquemaAditivo.safeParse({
    tipo: dados.get("tipo"),
    motivo: dados.get("motivo"),
    descricao: String(dados.get("descricao") ?? ""),
    disciplina: String(dados.get("disciplina") ?? "") || null,
    valor: Number.isFinite(valor) ? valor : null,
  });
  if (!lido.success) return { erro: lido.error.issues[0].message };
  const a = lido.data;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("registrar_aditivo_projeto", {
    p_contratacao: contratacao, p_tipo: a.tipo, p_motivo: a.motivo, p_descricao: a.descricao || null,
    p_disciplina: a.valor ? (a.disciplina ?? undefined) : undefined, p_valor: a.valor ?? undefined,
  });
  if (error) return { erro: mensagemDeErro(error, "Não foi possível registrar o aditivo.") };
  recarregar(contratacao);
  return { ok: "Aditivo registrado." };
}

const esquemaItemObra = z.discriminatedUnion("situacao", [
  z.object({ situacao: z.literal("falta") }),
  z.object({ situacao: z.literal("nao_se_aplica"), observacao: z.string().trim().max(300) }),
  z.object({
    situacao: z.literal("sem_contrato"),
    fornecedor: z.string().trim().min(2, "Informe o fornecedor.").max(160),
    valor: z.number({ message: "Informe o valor." }).positive("Informe o valor."),
    data,
    pago: z.boolean(),
    observacao: z.string().trim().max(300),
  }),
]);

export async function marcarProjetoObra(obra: string, numero: number, _: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos");
  if (!uuid.safeParse(obra).success || !Number.isInteger(numero)) return { erro: "Dados inválidos." };
  const valor = lerValor(dados.get("valor"));
  const lido = esquemaItemObra.safeParse({
    situacao: dados.get("situacao"),
    fornecedor: dados.get("fornecedor") ?? "",
    valor: Number.isFinite(valor) ? valor : undefined,
    data: dados.get("data") ?? "",
    pago: dados.get("pago") === "on",
    observacao: String(dados.get("observacao") ?? ""),
  });
  if (!lido.success) return { erro: lido.error.issues[0].message };
  const i = lido.data;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("marcar_projeto_obra", {
    p_obra: obra,
    p_numero: numero,
    p_situacao: i.situacao,
    ...(i.situacao === "sem_contrato" ? { p_fornecedor: i.fornecedor, p_valor: i.valor, p_data: i.data, p_pago: i.pago } : {}),
    ...(i.situacao !== "falta" && i.observacao ? { p_observacao: i.observacao } : {}),
  });
  if (error) return { erro: mensagemDeErro(error, "Não foi possível salvar.") };
  recarregar();
  return { ok: "Salvo." };
}

const esquemaTipo = z.object({
  numero: z.number({ message: "Informe o número." }).int("O número vai de 1 a 99.").min(1, "O número vai de 1 a 99.").max(99, "O número vai de 1 a 99."),
  nome: z.string().trim().min(2, "Escreva o nome do projeto.").max(80, "O nome cabe em até 80 letras."),
  fases: z.string().trim().max(80, "As fases cabem em até 80 letras."),
  temPL: z.boolean(),
  ativo: z.boolean(),
});

/** Inclui um tipo de projeto (numeroAtual nulo) ou altera um que já existe. Tipo desativado sai da abertura e das obras que não o usam. */
export async function salvarProjetoPadrao(numeroAtual: number | null, _: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  await exigirPapel("projetos", "admin");
  const lido = esquemaTipo.safeParse({
    numero: numeroAtual ?? (String(dados.get("numero") ?? "").trim() === "" ? undefined : Number(dados.get("numero"))),
    nome: String(dados.get("nome") ?? ""),
    fases: String(dados.get("fases") ?? ""),
    temPL: dados.get("tem_pl") === "on",
    ativo: numeroAtual === null ? true : dados.get("ativo") === "on",
  });
  if (!lido.success) return { erro: lido.error.issues[0].message };
  const t = lido.data;
  const supabase = await criarClienteServidor();
  if (numeroAtual === null) {
    const { data: existe } = await supabase.from("projetos_padrao").select("numero").eq("numero", t.numero).maybeSingle();
    if (existe) return { erro: `O número ${t.numero} já é usado por outro tipo de projeto.` };
  }
  const { error } = await supabase.rpc("salvar_projeto_padrao", { p_numero: t.numero, p_nome: t.nome, p_fases: t.fases, p_tem_pl: t.temPL, p_ativo: t.ativo });
  if (error) return { erro: mensagemDeErro(error, "Não foi possível salvar o tipo de projeto.") };
  revalidatePath("/projetos/tipos");
  recarregar();
  return { ok: numeroAtual === null ? "Tipo de projeto incluído." : "Tipo de projeto salvo." };
}
