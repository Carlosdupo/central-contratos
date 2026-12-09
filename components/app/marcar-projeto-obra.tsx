"use client";

import { useState } from "react";
import { CampoReais } from "@/components/app/campos-mascara";
import { CampoTexto, Formulario, GrupoOpcoes, Marcador } from "@/components/app/formulario";
import type { EstadoFormulario } from "@/lib/formulario";

/** Marca um projeto da lista da obra como "não se aplica" ou "fechado sem contrato" (com fornecedor, valor, data e se já foi pago). */
export function MarcarProjetoObra({ acao, hoje }: { acao: (e: EstadoFormulario, d: FormData) => Promise<EstadoFormulario>; hoje: string }) {
  const [situacao, setSituacao] = useState<string | null>("nao_se_aplica");
  return (
    <Formulario acao={acao} textoBotao="Salvar">
      <GrupoOpcoes
        nome="situacao"
        rotulo="Situação"
        valor={situacao}
        aoMudar={setSituacao}
        opcoes={[
          { value: "nao_se_aplica", label: "Não se aplica", dica: "Esta obra não precisa deste projeto." },
          { value: "sem_contrato", label: "Fechado sem contrato", dica: "Serviço pequeno, fechado direto. Entra nos totais do painel." },
        ]}
      />
      {situacao === "sem_contrato" && (
        <>
          <CampoTexto nome="fornecedor" rotulo="Fornecedor" />
          <CampoReais nome="valor" rotulo="Valor (R$)" />
          <CampoTexto nome="data" rotulo="Data do fechamento" tipo="date" padrao={hoje} />
          <Marcador nome="pago" rotulo="Já foi pago" className="flex cursor-pointer items-center gap-2 text-[13px]" />
        </>
      )}
      <CampoTexto nome="observacao" rotulo="Observação (opcional)" />
    </Formulario>
  );
}
