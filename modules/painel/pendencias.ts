import "server-only";
import { cache } from "react";
import { criarClienteServidor } from "@/lib/supabase/server";
import { temAlgumPapel, type Papel } from "@/modules/acesso/papeis";
import { obterUsuarioAtual } from "@/modules/acesso/sessao";
import { etapasEmAberto, type EtapaAberta } from "@/modules/contratacoes/consultas";

// O que espera a pessoa logada, com a mesma regra de papéis do sistema (app.pode_agir_como).
// Usado no contador do menu e no bloco "O que precisa de você hoje" do Painel.

/** A etapa é de um papel que a pessoa tem? (Suprimentos vale para o gerente também.) */
/** Obras em que a pessoa é auxiliar (não coordenadora): ali ela só age até a etapa 3 e não assina. */
export const obrasComoAuxiliar = cache(async (): Promise<ReadonlySet<string>> => {
  const usuario = await obterUsuarioAtual();
  if (!usuario) return new Set();
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("usuario_obras").select("obra_id").eq("usuario_id", usuario.id).eq("nivel", "auxiliar");
  return new Set((data ?? []).map((o) => o.obra_id));
});

export const etapaEhMinha = (a: EtapaAberta, papeis: Papel[], auxiliarEm: ReadonlySet<string> = new Set()) =>
  a.etapa.chave !== "assinaturas" &&
  !(a.etapa.papel === "coordenador_obra" && a.etapa.etapa > 3 && auxiliarEm.has(a.obraId)) &&
  (a.etapa.papel === "suprimentos" ? temAlgumPapel(papeis, ["suprimentos", "gerente_suprimentos"]) : !!a.etapa.papel && papeis.includes(a.etapa.papel));

export type AssinaturaMinha = { contratacaoId: string; codigo: string; servico: string; obra: string; rotulo: string; prazo: EtapaAberta["prazo"]; uteis: boolean };

/** Contratações na etapa de assinaturas em que é a vez de um papel da pessoa. */
export const assinaturasMinhas = cache(async (papeis: Papel[]): Promise<AssinaturaMinha[]> => {
  const abertas = (await etapasEmAberto()).filter((a) => a.etapa.chave === "assinaturas");
  if (abertas.length === 0) return [];
  const auxiliarEm = await obrasComoAuxiliar();
  const supabase = await criarClienteServidor();
  const [{ data: assinantes }, { data: feitas }] = await Promise.all([
    supabase.from("assinantes_fluxo").select("ordem, rotulo, papel").order("ordem"),
    supabase.from("assinaturas").select("contratacao_id, ordem").in("contratacao_id", abertas.map((a) => a.contratacaoId)),
  ]);
  return abertas.flatMap((a) => {
    const assinadas = new Set((feitas ?? []).filter((f) => f.contratacao_id === a.contratacaoId).map((f) => f.ordem));
    const proximo = (assinantes ?? []).find((s) => !assinadas.has(s.ordem));
    const papel = proximo?.papel as Papel | undefined;
    const minha = !(papel === "coordenador_obra" && auxiliarEm.has(a.obraId)) && !!papel && (papel === "suprimentos" ? temAlgumPapel(papeis, ["suprimentos", "gerente_suprimentos"]) : papeis.includes(papel));
    return minha ? [{ contratacaoId: a.contratacaoId, codigo: a.codigo, servico: a.servico, obra: a.obra, rotulo: proximo!.rotulo, prazo: a.prazo, uteis: a.uteis }] : [];
  });
});

/** Número para o contador do menu: etapas e assinaturas da pessoa + fila do RH + integrações de hoje ou atrasadas. */
export const contarPendencias = cache(async (papeis: Papel[]): Promise<number> => {
  const supabase = await criarClienteServidor();
  const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const [abertas, assinaturas, rh, sst, auxiliarEm] = await Promise.all([
    etapasEmAberto(),
    assinaturasMinhas(papeis),
    papeis.includes("rh") ? supabase.from("envios_analise").select("id", { count: "exact", head: true }).eq("situacao", "aberto") : null,
    papeis.includes("sst")
      ? supabase.from("alocacoes").select("id", { count: "exact", head: true }).eq("situacao", "integracao_agendada").lte("integracao_data", hoje)
      : null,
    obrasComoAuxiliar(),
  ]);
  return abertas.filter((a) => etapaEhMinha(a, papeis, auxiliarEm)).length + assinaturas.length + (rh?.count ?? 0) + (sst?.count ?? 0);
});
