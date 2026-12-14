export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      acessos_documentos: {
        Row: {
          arquivo_id: string
          em: string
          id: number
          usuario_id: string
        }
        Insert: {
          arquivo_id: string
          em?: string
          id?: never
          usuario_id?: string
        }
        Update: {
          arquivo_id?: string
          em?: string
          id?: never
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "acessos_documentos_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "documento_arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "acessos_documentos_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      alocacoes: {
        Row: {
          bloqueio_motivo: string | null
          created_at: string
          id: string
          integracao_data: string | null
          liberado_em: string | null
          obra_id: string
          situacao: Database["public"]["Enums"]["situacao_alocacao"]
          updated_at: string
          vinculo_id: string
        }
        Insert: {
          bloqueio_motivo?: string | null
          created_at?: string
          id?: string
          integracao_data?: string | null
          liberado_em?: string | null
          obra_id: string
          situacao?: Database["public"]["Enums"]["situacao_alocacao"]
          updated_at?: string
          vinculo_id: string
        }
        Update: {
          bloqueio_motivo?: string | null
          created_at?: string
          id?: string
          integracao_data?: string | null
          liberado_em?: string | null
          obra_id?: string
          situacao?: Database["public"]["Enums"]["situacao_alocacao"]
          updated_at?: string
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alocacoes_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alocacoes_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      assinantes_fluxo: {
        Row: {
          ordem: number
          papel: Database["public"]["Enums"]["papel"]
          rotulo: string
        }
        Insert: {
          ordem: number
          papel: Database["public"]["Enums"]["papel"]
          rotulo: string
        }
        Update: {
          ordem?: number
          papel?: Database["public"]["Enums"]["papel"]
          rotulo?: string
        }
        Relationships: []
      }
      assinaturas: {
        Row: {
          assinado_em: string
          assinado_por: string
          contratacao_id: string
          ordem: number
        }
        Insert: {
          assinado_em?: string
          assinado_por: string
          contratacao_id: string
          ordem: number
        }
        Update: {
          assinado_em?: string
          assinado_por?: string
          contratacao_id?: string
          ordem?: number
        }
        Relationships: [
          {
            foreignKeyName: "assinaturas_assinado_por_fkey"
            columns: ["assinado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assinaturas_ordem_fkey"
            columns: ["ordem"]
            isOneToOne: false
            referencedRelation: "assinantes_fluxo"
            referencedColumns: ["ordem"]
          },
        ]
      }
      auditoria: {
        Row: {
          acao: string
          antes: Json | null
          ator: string | null
          depois: Json | null
          em: string
          id: number
          registro_id: string | null
          tabela: string
        }
        Insert: {
          acao: string
          antes?: Json | null
          ator?: string | null
          depois?: Json | null
          em?: string
          id?: never
          registro_id?: string | null
          tabela: string
        }
        Update: {
          acao?: string
          antes?: Json | null
          ator?: string | null
          depois?: Json | null
          em?: string
          id?: never
          registro_id?: string | null
          tabela?: string
        }
        Relationships: []
      }
      avisos_vencimento: {
        Row: {
          criado_em: string
          documento_id: string
          marco: number
          validade: string
        }
        Insert: {
          criado_em?: string
          documento_id: string
          marco: number
          validade: string
        }
        Update: {
          criado_em?: string
          documento_id?: string
          marco?: number
          validade?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_vencimento_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos_internos: {
        Row: {
          chave: string | null
          contratacao_id: string | null
          criado_em: string
          id: string
          lido_em: string | null
          texto: string | null
          tipo: string
          titulo: string
          usuario_id: string
        }
        Insert: {
          chave?: string | null
          contratacao_id?: string | null
          criado_em?: string
          id?: string
          lido_em?: string | null
          texto?: string | null
          tipo: string
          titulo: string
          usuario_id: string
        }
        Update: {
          chave?: string | null
          contratacao_id?: string | null
          criado_em?: string
          id?: string
          lido_em?: string | null
          texto?: string | null
          tipo?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: []
      }
      preferencias_aviso: {
        Row: {
          email: boolean
          som: boolean
          usuario_id: string
        }
        Insert: {
          email?: boolean
          som?: boolean
          usuario_id: string
        }
        Update: {
          email?: boolean
          som?: boolean
          usuario_id?: string
        }
        Relationships: []
      }
      calendario_suprimentos: {
        Row: {
          ano: number
          ciclo: number
          id: string
          inicio: string
          limite: string
          mes: number
        }
        Insert: {
          ano: number
          ciclo: number
          id?: string
          inicio: string
          limite: string
          mes: number
        }
        Update: {
          ano?: number
          ciclo?: number
          id?: string
          inicio?: string
          limite?: string
          mes?: number
        }
        Relationships: []
      }
      cronograma_pacotes: {
        Row: {
          id: string
          id_pacote: string
          inicio: string
          obra_id: string
        }
        Insert: {
          id?: string
          id_pacote: string
          inicio: string
          obra_id: string
        }
        Update: {
          id?: string
          id_pacote?: string
          inicio?: string
          obra_id?: string
        }
        Relationships: []
      }
      planejamento_itens: {
        Row: {
          contratacao_id: string | null
          descricao: string
          fase: string | null
          id: string
          id_pacote: string | null
          inicio_manual: string | null
          local: string | null
          data_real_compras: string | null
          data_real_obra: string | null
          obra_id: string
          observacao: string | null
          ordem: number
          pacote_vinculado: string | null
          prazo_chegada_dias: number | null
          prazo_compras_dias: number | null
          responsavel: string | null
          sienge_solicitacao: string | null
          situacao_compras: string
          situacao_obra: string
          tipo: string
        }
        Insert: {
          contratacao_id?: string | null
          descricao: string
          fase?: string | null
          id?: string
          id_pacote?: string | null
          inicio_manual?: string | null
          local?: string | null
          data_real_compras?: string | null
          data_real_obra?: string | null
          obra_id: string
          observacao?: string | null
          ordem?: number
          pacote_vinculado?: string | null
          prazo_chegada_dias?: number | null
          prazo_compras_dias?: number | null
          responsavel?: string | null
          sienge_solicitacao?: string | null
          situacao_compras?: string
          situacao_obra?: string
          tipo: string
        }
        Update: {
          contratacao_id?: string | null
          descricao?: string
          fase?: string | null
          id?: string
          id_pacote?: string | null
          inicio_manual?: string | null
          local?: string | null
          data_real_compras?: string | null
          data_real_obra?: string | null
          obra_id?: string
          observacao?: string | null
          ordem?: number
          pacote_vinculado?: string | null
          prazo_chegada_dias?: number | null
          prazo_compras_dias?: number | null
          responsavel?: string | null
          sienge_solicitacao?: string | null
          situacao_compras?: string
          situacao_obra?: string
          tipo?: string
        }
        Relationships: []
      }
      contratacao_atividades: {
        Row: {
          contratacao_id: string
          matriz_id: string
        }
        Insert: {
          contratacao_id: string
          matriz_id: string
        }
        Update: {
          contratacao_id?: string
          matriz_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contratacao_atividades_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratacao_atividades_matriz_id_fkey"
            columns: ["matriz_id"]
            isOneToOne: false
            referencedRelation: "matriz_contratacao"
            referencedColumns: ["id"]
          },
        ]
      }
      contratacao_devolucoes: {
        Row: {
          contratacao_id: string
          de_etapa: number | null
          em: string
          id: string
          motivo: string
          para_etapa: number
          por: string
          tipo: string
        }
        Insert: {
          contratacao_id: string
          de_etapa?: number | null
          em?: string
          id?: string
          motivo: string
          para_etapa: number
          por?: string
          tipo?: string
        }
        Update: {
          contratacao_id?: string
          de_etapa?: number | null
          em?: string
          id?: string
          motivo?: string
          para_etapa?: number
          por?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "contratacao_devolucoes_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratacao_devolucoes_por_fkey"
            columns: ["por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      contratacao_etapas: {
        Row: {
          concluida_em: string | null
          concluida_por: string | null
          contratacao_id: string
          etapa: number
          iniciada_em: string | null
          situacao: Database["public"]["Enums"]["situacao_etapa"]
        }
        Insert: {
          concluida_em?: string | null
          concluida_por?: string | null
          contratacao_id: string
          etapa: number
          iniciada_em?: string | null
          situacao?: Database["public"]["Enums"]["situacao_etapa"]
        }
        Update: {
          concluida_em?: string | null
          concluida_por?: string | null
          contratacao_id?: string
          etapa?: number
          iniciada_em?: string | null
          situacao?: Database["public"]["Enums"]["situacao_etapa"]
        }
        Relationships: [
          {
            foreignKeyName: "contratacao_etapas_concluida_por_fkey"
            columns: ["concluida_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratacao_etapas_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      contratacoes: {
        Row: {
          cancelamento_motivo: string | null
          caucao: string | null
          codigo: string
          contrato_original: string | null
          forma_legal: string | null
          fora_da_matriz: string | null
          matriz_id: string | null
          aditivo_destino: string | null
          empresa_ja_liberada: boolean
          fora_do_prazo: boolean
          negociacao_a_partir_de: string | null
          planejamento_item_id: string | null
          urgente: boolean
          urgente_data: string | null
          urgente_em: string | null
          urgente_motivo: string | null
          urgente_por: string | null
          created_at: string
          criado_por: string
          eap_item_id: string | null
          empresa_id: string | null
          fat_direto: boolean | null
          fat_direto_percentual: number | null
          fat_direto_valor: number | null
          fluxo_versao: number
          fornecedor_cnpj: string | null
          fornecedor_email: string | null
          fornecedor_nome: string | null
          id: string
          limite_obra: number
          negociacao: string
          negociacao_pulada: boolean
          obra_id: string
          pacote: string | null
          permuta: boolean | null
          permuta_formato: string | null
          permuta_valor: number | null
          prazos: Json
          servico: string
          sienge_contrato: string | null
          sienge_solicitacao: string | null
          sinal: boolean | null
          sinal_valor: number | null
          situacao: Database["public"]["Enums"]["situacao_contratacao"]
          tipo: Database["public"]["Enums"]["tipo_contratacao"]
          updated_at: string
          valor_negociado: number | null
          valor_orcado: number | null
        }
        Insert: {
          cancelamento_motivo?: string | null
          caucao?: string | null
          codigo: string
          contrato_original?: string | null
          forma_legal?: string | null
          fora_da_matriz?: string | null
          matriz_id?: string | null
          aditivo_destino?: string | null
          empresa_ja_liberada?: boolean
          fora_do_prazo?: boolean
          negociacao_a_partir_de?: string | null
          planejamento_item_id?: string | null
          urgente?: boolean
          urgente_data?: string | null
          urgente_em?: string | null
          urgente_motivo?: string | null
          urgente_por?: string | null
          created_at?: string
          criado_por?: string
          eap_item_id?: string | null
          empresa_id?: string | null
          fat_direto?: boolean | null
          fat_direto_percentual?: number | null
          fat_direto_valor?: number | null
          fluxo_versao?: number
          fornecedor_cnpj?: string | null
          fornecedor_email?: string | null
          fornecedor_nome?: string | null
          id?: string
          limite_obra: number
          negociacao?: string
          negociacao_pulada?: boolean
          obra_id: string
          pacote?: string | null
          permuta?: boolean | null
          permuta_formato?: string | null
          permuta_valor?: number | null
          prazos?: Json
          servico: string
          sienge_contrato?: string | null
          sienge_solicitacao?: string | null
          sinal?: boolean | null
          sinal_valor?: number | null
          situacao?: Database["public"]["Enums"]["situacao_contratacao"]
          tipo: Database["public"]["Enums"]["tipo_contratacao"]
          updated_at?: string
          valor_negociado?: number | null
          valor_orcado?: number | null
        }
        Update: {
          cancelamento_motivo?: string | null
          caucao?: string | null
          codigo?: string
          contrato_original?: string | null
          forma_legal?: string | null
          fora_da_matriz?: string | null
          matriz_id?: string | null
          aditivo_destino?: string | null
          empresa_ja_liberada?: boolean
          fora_do_prazo?: boolean
          negociacao_a_partir_de?: string | null
          planejamento_item_id?: string | null
          urgente?: boolean
          urgente_data?: string | null
          urgente_em?: string | null
          urgente_motivo?: string | null
          urgente_por?: string | null
          created_at?: string
          criado_por?: string
          eap_item_id?: string | null
          empresa_id?: string | null
          fat_direto?: boolean | null
          fat_direto_percentual?: number | null
          fat_direto_valor?: number | null
          fluxo_versao?: number
          fornecedor_cnpj?: string | null
          fornecedor_email?: string | null
          fornecedor_nome?: string | null
          id?: string
          limite_obra?: number
          negociacao?: string
          negociacao_pulada?: boolean
          obra_id?: string
          pacote?: string | null
          permuta?: boolean | null
          permuta_formato?: string | null
          permuta_valor?: number | null
          prazos?: Json
          servico?: string
          sienge_contrato?: string | null
          sienge_solicitacao?: string | null
          sinal?: boolean | null
          sinal_valor?: number | null
          situacao?: Database["public"]["Enums"]["situacao_contratacao"]
          tipo?: Database["public"]["Enums"]["tipo_contratacao"]
          updated_at?: string
          valor_negociado?: number | null
          valor_orcado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "contratacoes_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratacoes_eap_item_id_fkey"
            columns: ["eap_item_id"]
            isOneToOne: false
            referencedRelation: "obra_eap"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contratacoes_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacao_propostas: {
        Row: {
          cotacao_id: string
          created_at: string
          created_by: string | null
          id: string
          rodada: number
          valor: number
        }
        Insert: {
          cotacao_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          rodada: number
          valor: number
        }
        Update: {
          cotacao_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          rodada?: number
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cotacao_propostas_cotacao_id_fkey"
            columns: ["cotacao_id"]
            isOneToOne: false
            referencedRelation: "cotacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacao_propostas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      cotacoes: {
        Row: {
          cnpj: string
          contratacao_id: string
          created_at: string
          created_by: string | null
          escolhida: boolean
          escolhida_por: string | null
          fornecedor: string
          id: string
          prazo_dias: number | null
          valor: number
        }
        Insert: {
          cnpj: string
          contratacao_id: string
          created_at?: string
          created_by?: string | null
          escolhida?: boolean
          escolhida_por?: string | null
          fornecedor: string
          id?: string
          prazo_dias?: number | null
          valor: number
        }
        Update: {
          cnpj?: string
          contratacao_id?: string
          created_at?: string
          created_by?: string | null
          escolhida?: boolean
          escolhida_por?: string | null
          fornecedor?: string
          id?: string
          prazo_dias?: number | null
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "cotacoes_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cotacoes_escolhida_por_fkey"
            columns: ["escolhida_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      documento_arquivos: {
        Row: {
          documento_id: string
          enviado_em: string
          enviado_por: string
          id: string
          mime: string
          nome_original: string
          sha256: string
          storage_path: string
          tamanho: number
        }
        Insert: {
          documento_id: string
          enviado_em?: string
          enviado_por?: string
          id?: string
          mime: string
          nome_original: string
          sha256: string
          storage_path: string
          tamanho: number
        }
        Update: {
          documento_id?: string
          enviado_em?: string
          enviado_por?: string
          id?: string
          mime?: string
          nome_original?: string
          sha256?: string
          storage_path?: string
          tamanho?: number
        }
        Relationships: [
          {
            foreignKeyName: "documento_arquivos_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documento_arquivos_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      documentos: {
        Row: {
          analisado_em: string | null
          analisado_por: string | null
          arquivo_atual_id: string | null
          aproveitado_de: string | null
          competencia: string | null
          created_at: string
          data_emissao: string | null
          data_validade: string | null
          empresa_id: string
          id: string
          motivo_reprovacao: string | null
          situacao: Database["public"]["Enums"]["situacao_documento"]
          tipo_documento: string
          updated_at: string
          valor_texto: string | null
          vinculo_id: string | null
        }
        Insert: {
          analisado_em?: string | null
          analisado_por?: string | null
          arquivo_atual_id?: string | null
          aproveitado_de?: string | null
          competencia?: string | null
          created_at?: string
          data_emissao?: string | null
          data_validade?: string | null
          empresa_id: string
          id?: string
          motivo_reprovacao?: string | null
          situacao?: Database["public"]["Enums"]["situacao_documento"]
          tipo_documento: string
          updated_at?: string
          valor_texto?: string | null
          vinculo_id?: string | null
        }
        Update: {
          analisado_em?: string | null
          analisado_por?: string | null
          arquivo_atual_id?: string | null
          aproveitado_de?: string | null
          competencia?: string | null
          created_at?: string
          data_emissao?: string | null
          data_validade?: string | null
          empresa_id?: string
          id?: string
          motivo_reprovacao?: string | null
          situacao?: Database["public"]["Enums"]["situacao_documento"]
          tipo_documento?: string
          updated_at?: string
          valor_texto?: string | null
          vinculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documentos_analisado_por_fkey"
            columns: ["analisado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_arquivo_atual_fk"
            columns: ["arquivo_atual_id"]
            isOneToOne: false
            referencedRelation: "documento_arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentos_tipo_documento_fkey"
            columns: ["tipo_documento"]
            isOneToOne: false
            referencedRelation: "tipos_documento"
            referencedColumns: ["codigo"]
          },
          {
            foreignKeyName: "documentos_vinculo_fk"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_obras: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          empresa_id: string
          obra_id: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          empresa_id: string
          obra_id: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          obra_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_obras_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_obras_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_obras_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa_usuarios: {
        Row: {
          created_at: string
          created_by: string | null
          empresa_id: string
          responsavel: boolean
          usuario_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          empresa_id: string
          responsavel?: boolean
          usuario_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          empresa_id?: string
          responsavel?: boolean
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresa_usuarios_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_usuarios_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_usuarios_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      empresas_terceiras: {
        Row: {
          cnpj: string
          created_at: string
          created_by: string | null
          email: string
          id: string
          optante_simples: boolean
          razao_social: string
          situacao: Database["public"]["Enums"]["situacao_empresa"]
          telefone: string | null
          updated_at: string
        }
        Insert: {
          cnpj: string
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          optante_simples?: boolean
          razao_social: string
          situacao?: Database["public"]["Enums"]["situacao_empresa"]
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cnpj?: string
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          optante_simples?: boolean
          razao_social?: string
          situacao?: Database["public"]["Enums"]["situacao_empresa"]
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "empresas_terceiras_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      envio_itens: {
        Row: {
          arquivo_id: string | null
          decidido_em: string | null
          decidido_por: string | null
          decisao: Database["public"]["Enums"]["decisao_documento"] | null
          documento_id: string
          envio_id: string
          id: string
          motivo: string | null
        }
        Insert: {
          arquivo_id?: string | null
          decidido_em?: string | null
          decidido_por?: string | null
          decisao?: Database["public"]["Enums"]["decisao_documento"] | null
          documento_id: string
          envio_id: string
          id?: string
          motivo?: string | null
        }
        Update: {
          arquivo_id?: string | null
          decidido_em?: string | null
          decidido_por?: string | null
          decisao?: Database["public"]["Enums"]["decisao_documento"] | null
          documento_id?: string
          envio_id?: string
          id?: string
          motivo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "envio_itens_arquivo_id_fkey"
            columns: ["arquivo_id"]
            isOneToOne: false
            referencedRelation: "documento_arquivos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envio_itens_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envio_itens_documento_id_fkey"
            columns: ["documento_id"]
            isOneToOne: false
            referencedRelation: "documentos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envio_itens_envio_id_fkey"
            columns: ["envio_id"]
            isOneToOne: false
            referencedRelation: "envios_analise"
            referencedColumns: ["id"]
          },
        ]
      }
      envios_analise: {
        Row: {
          concluido_em: string | null
          concluido_por: string | null
          empresa_id: string
          enviado_em: string
          enviado_por: string
          id: string
          reapresentacao: boolean
          situacao: Database["public"]["Enums"]["situacao_envio"]
          vinculo_id: string | null
        }
        Insert: {
          concluido_em?: string | null
          concluido_por?: string | null
          empresa_id: string
          enviado_em?: string
          enviado_por?: string
          id?: string
          reapresentacao?: boolean
          situacao?: Database["public"]["Enums"]["situacao_envio"]
          vinculo_id?: string | null
        }
        Update: {
          concluido_em?: string | null
          concluido_por?: string | null
          empresa_id?: string
          enviado_em?: string
          enviado_por?: string
          id?: string
          reapresentacao?: boolean
          situacao?: Database["public"]["Enums"]["situacao_envio"]
          vinculo_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "envios_analise_concluido_por_fkey"
            columns: ["concluido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envios_analise_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envios_analise_enviado_por_fkey"
            columns: ["enviado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "envios_vinculo_fk"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
      etapa_checklist: {
        Row: {
          contratacao_id: string
          etapa: number
          item: number
          marcado: boolean
          marcado_em: string | null
          marcado_por: string | null
        }
        Insert: {
          contratacao_id: string
          etapa: number
          item: number
          marcado?: boolean
          marcado_em?: string | null
          marcado_por?: string | null
        }
        Update: {
          contratacao_id?: string
          etapa?: number
          item?: number
          marcado?: boolean
          marcado_em?: string | null
          marcado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "etapa_checklist_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "etapa_checklist_marcado_por_fkey"
            columns: ["marcado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      etapas_fluxo: {
        Row: {
          chave: string
          dependencias: number[]
          etapa: number
          itens: string[]
          nome: string
          papel: Database["public"]["Enums"]["papel"] | null
          pode_pular: boolean
          responsavel: string
          trilha: string
          versao: number
        }
        Insert: {
          chave: string
          dependencias?: number[]
          etapa: number
          itens?: string[]
          nome: string
          papel?: Database["public"]["Enums"]["papel"] | null
          pode_pular?: boolean
          responsavel: string
          trilha: string
          versao?: number
        }
        Update: {
          dependencias?: number[]
          etapa?: number
          itens?: string[]
          nome?: string
          papel?: Database["public"]["Enums"]["papel"] | null
          pode_pular?: boolean
          responsavel?: string
          trilha?: string
          versao?: number
        }
        Relationships: []
      }
      contratos_projeto: {
        Row: {
          id: string
          contratacao_id: string
          area_m2: number | null
          origem: string
          aceite: string
          data_base: string
          valor_original: number
          created_at: string
        }
        Insert: {
          id?: string
          contratacao_id?: string
          area_m2?: number | null
          origem?: string
          aceite?: string
          data_base?: string
          valor_original?: number
          created_at?: string
        }
        Update: {
          id?: string
          contratacao_id?: string
          area_m2?: number | null
          origem?: string
          aceite?: string
          data_base?: string
          valor_original?: number
          created_at?: string
        }
        Relationships: []
      }
      projeto_aditivos: {
        Row: {
          id: string
          contratacao_id: string
          numero: number
          tipo: string
          motivo: string
          descricao: string | null
          valor: number
          area_anterior: number | null
          area_nova: number | null
          percentual: number | null
          criado_por: string
          criado_em: string
        }
        Insert: {
          id?: string
          contratacao_id?: string
          numero?: number
          tipo?: string
          motivo?: string
          descricao?: string | null
          valor?: number
          area_anterior?: number | null
          area_nova?: number | null
          percentual?: number | null
          criado_por?: string
          criado_em?: string
        }
        Update: {
          id?: string
          contratacao_id?: string
          numero?: number
          tipo?: string
          motivo?: string
          descricao?: string | null
          valor?: number
          area_anterior?: number | null
          area_nova?: number | null
          percentual?: number | null
          criado_por?: string
          criado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "projeto_aditivos_criado_por_fkey"
            columns: ["criado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projeto_aditivos_contratacao_id_fkey"
            columns: ["contratacao_id"]
            isOneToOne: false
            referencedRelation: "contratacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      projeto_disciplinas: {
        Row: {
          id: string
          contratacao_id: string
          projeto_numero: number | null
          nome: string
          preco_m2: number | null
          tem_pl: boolean
          ordem: number
        }
        Insert: {
          id?: string
          contratacao_id?: string
          projeto_numero?: number | null
          nome?: string
          preco_m2?: number | null
          tem_pl?: boolean
          ordem?: number
        }
        Update: {
          id?: string
          contratacao_id?: string
          projeto_numero?: number | null
          nome?: string
          preco_m2?: number | null
          tem_pl?: boolean
          ordem?: number
        }
        Relationships: []
      }
      projeto_obra_itens: {
        Row: {
          id: string
          obra_id: string
          projeto_numero: number
          situacao: string
          fornecedor: string | null
          valor: number | null
          data: string | null
          pago: boolean
          observacao: string | null
          atualizado_por: string | null
          atualizado_em: string
        }
        Insert: {
          id?: string
          obra_id?: string
          projeto_numero?: number
          situacao?: string
          fornecedor?: string | null
          valor?: number | null
          data?: string | null
          pago?: boolean
          observacao?: string | null
          atualizado_por?: string | null
          atualizado_em?: string
        }
        Update: {
          id?: string
          obra_id?: string
          projeto_numero?: number
          situacao?: string
          fornecedor?: string | null
          valor?: number | null
          data?: string | null
          pago?: boolean
          observacao?: string | null
          atualizado_por?: string | null
          atualizado_em?: string
        }
        Relationships: [
          {
            foreignKeyName: "projeto_obra_itens_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      projeto_parcelas: {
        Row: {
          id: string
          disciplina_id: string
          contratacao_id: string
          etapa: string
          percentual: number
          valor: number
          origem: string
          ordem: number
          entregue_em: string | null
          paga_em: string | null
        }
        Insert: {
          id?: string
          disciplina_id?: string
          contratacao_id?: string
          etapa?: string
          percentual?: number
          valor?: number
          origem?: string
          ordem?: number
          entregue_em?: string | null
          paga_em?: string | null
        }
        Update: {
          id?: string
          disciplina_id?: string
          contratacao_id?: string
          etapa?: string
          percentual?: number
          valor?: number
          origem?: string
          ordem?: number
          entregue_em?: string | null
          paga_em?: string | null
        }
        Relationships: []
      }
      projetos_padrao: {
        Row: {
          numero: number
          nome: string
          fases: string
          tem_pl: boolean
          ativo: boolean
        }
        Insert: {
          numero?: number
          nome?: string
          fases?: string
          tem_pl?: boolean
          ativo?: boolean
        }
        Update: {
          numero?: number
          nome?: string
          fases?: string
          tem_pl?: boolean
          ativo?: boolean
        }
        Relationships: []
      }
      feriados: {
        Row: {
          abrangencia: Database["public"]["Enums"]["abrangencia_feriado"]
          cidade: string | null
          created_at: string
          created_by: string | null
          data: string
          descricao: string
          id: string
          uf: string | null
        }
        Insert: {
          abrangencia: Database["public"]["Enums"]["abrangencia_feriado"]
          cidade?: string | null
          created_at?: string
          created_by?: string | null
          data: string
          descricao: string
          id?: string
          uf?: string | null
        }
        Update: {
          abrangencia?: Database["public"]["Enums"]["abrangencia_feriado"]
          cidade?: string | null
          created_at?: string
          created_by?: string | null
          data?: string
          descricao?: string
          id?: string
          uf?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feriados_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      limites_tentativas: {
        Row: {
          chave: string
          contagem: number
          janela: string
        }
        Insert: {
          chave: string
          contagem?: number
          janela: string
        }
        Update: {
          chave?: string
          contagem?: number
          janela?: string
        }
        Relationships: []
      }
      matriz_documental: {
        Row: {
          aplica_a: Database["public"]["Enums"]["aplica_a_documento"]
          ativo: boolean
          condicao: Database["public"]["Enums"]["condicao_documento"]
          id: string
          tipo_documento: string
        }
        Insert: {
          aplica_a: Database["public"]["Enums"]["aplica_a_documento"]
          ativo?: boolean
          condicao?: Database["public"]["Enums"]["condicao_documento"]
          id?: string
          tipo_documento: string
        }
        Update: {
          aplica_a?: Database["public"]["Enums"]["aplica_a_documento"]
          ativo?: boolean
          condicao?: Database["public"]["Enums"]["condicao_documento"]
          id?: string
          tipo_documento?: string
        }
        Relationships: [
          {
            foreignKeyName: "matriz_documental_tipo_documento_fkey"
            columns: ["tipo_documento"]
            isOneToOne: false
            referencedRelation: "tipos_documento"
            referencedColumns: ["codigo"]
          },
        ]
      }
      notificacoes: {
        Row: {
          assunto: string
          canal: string
          criado_em: string
          destinatario: string
          empresa_id: string | null
          enviado_em: string | null
          erro: string | null
          id: string
          reservado_em: string | null
          situacao: Database["public"]["Enums"]["situacao_notificacao"]
          tentativas: number
          texto: string
        }
        Insert: {
          assunto: string
          canal?: string
          criado_em?: string
          destinatario: string
          empresa_id?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          reservado_em?: string | null
          situacao?: Database["public"]["Enums"]["situacao_notificacao"]
          tentativas?: number
          texto: string
        }
        Update: {
          assunto?: string
          canal?: string
          criado_em?: string
          destinatario?: string
          empresa_id?: string | null
          enviado_em?: string | null
          erro?: string | null
          id?: string
          reservado_em?: string | null
          situacao?: Database["public"]["Enums"]["situacao_notificacao"]
          tentativas?: number
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificacoes_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
        ]
      }
      matriz_contratacao: {
        Row: {
          atividade: string
          criterio_apropriacao: string | null
          forma_legal: string
          grupo: string
          grupo_codigo: string
          id: string
          lotes: string | null
          observacoes: string | null
          ordem: number
          subgrupo: string | null
          subgrupo_codigo: string | null
          tipo: string | null
          unidade_medicao: string | null
          unidade_negociacao: string | null
        }
        Insert: {
          atividade: string
          criterio_apropriacao?: string | null
          forma_legal: string
          grupo: string
          grupo_codigo: string
          id?: string
          lotes?: string | null
          observacoes?: string | null
          ordem: number
          subgrupo?: string | null
          subgrupo_codigo?: string | null
          tipo?: string | null
          unidade_medicao?: string | null
          unidade_negociacao?: string | null
        }
        Update: {
          atividade?: string
          criterio_apropriacao?: string | null
          forma_legal?: string
          grupo?: string
          grupo_codigo?: string
          id?: string
          lotes?: string | null
          observacoes?: string | null
          ordem?: number
          subgrupo?: string | null
          subgrupo_codigo?: string | null
          tipo?: string | null
          unidade_medicao?: string | null
          unidade_negociacao?: string | null
        }
        Relationships: []
      }
      obra_eap: {
        Row: {
          descricao: string
          id: string
          nivel: number
          obra_id: string
          ordem: number
          referencia: string
        }
        Insert: {
          descricao: string
          id?: string
          nivel: number
          obra_id: string
          ordem: number
          referencia: string
        }
        Update: {
          descricao?: string
          id?: string
          nivel?: number
          obra_id?: string
          ordem?: number
          referencia?: string
        }
        Relationships: [
          {
            foreignKeyName: "obra_eap_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_sienge: {
        Row: {
          atualizado_em: string
          atualizado_por: string | null
          conta_financeira: string | null
          criado_em: string
          criado_por: string
          id: string
          itens: Json
          obra_id: string
          titulo: string
          unidade_construtiva: string | null
        }
        Insert: {
          atualizado_em?: string
          atualizado_por?: string | null
          conta_financeira?: string | null
          criado_em?: string
          criado_por?: string
          id?: string
          itens?: Json
          obra_id: string
          titulo: string
          unidade_construtiva?: string | null
        }
        Update: {
          atualizado_em?: string
          atualizado_por?: string | null
          conta_financeira?: string | null
          criado_em?: string
          criado_por?: string
          id?: string
          itens?: Json
          obra_id?: string
          titulo?: string
          unidade_construtiva?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_sienge_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      negociacoes: {
        Row: {
          atividades: string | null
          contratacao_id: string | null
          coluna: string
          criado_em: string
          criado_por: string
          empresa: string | null
          fora_da_matriz: boolean
          id: string
          movido_em: string
          obra_id: string
          observacao: string | null
          tipo: string
          titulo: string
          valor_estimado: number | null
          valor_negociado: number | null
        }
        Insert: {
          atividades?: string | null
          contratacao_id?: string | null
          coluna?: string
          criado_em?: string
          criado_por?: string
          empresa?: string | null
          fora_da_matriz?: boolean
          id?: string
          movido_em?: string
          obra_id: string
          observacao?: string | null
          tipo?: string
          titulo: string
          valor_estimado?: number | null
          valor_negociado?: number | null
        }
        Update: {
          atividades?: string | null
          contratacao_id?: string | null
          coluna?: string
          criado_em?: string
          criado_por?: string
          empresa?: string | null
          fora_da_matriz?: boolean
          id?: string
          movido_em?: string
          obra_id?: string
          observacao?: string | null
          tipo?: string
          titulo?: string
          valor_estimado?: number | null
          valor_negociado?: number | null
        }
        Relationships: []
      }
      obras: {
        Row: {
          ativa: boolean
          cidade: string
          codigo: string
          created_at: string
          created_by: string | null
          eap_importada_em: string | null
          id: string
          nome: string
          prefixo_sienge: string | null
          uf: string
          updated_at: string
        }
        Insert: {
          ativa?: boolean
          cidade: string
          codigo: string
          created_at?: string
          created_by?: string | null
          eap_importada_em?: string | null
          id?: string
          nome: string
          prefixo_sienge?: string | null
          uf: string
          updated_at?: string
        }
        Update: {
          ativa?: boolean
          cidade?: string
          codigo?: string
          created_at?: string
          created_by?: string | null
          eap_importada_em?: string | null
          id?: string
          nome?: string
          prefixo_sienge?: string | null
          uf?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      parametros: {
        Row: {
          chave: string
          descricao: string
          updated_at: string
          updated_by: string | null
          valor: Json
        }
        Insert: {
          chave: string
          descricao: string
          updated_at?: string
          updated_by?: string | null
          valor: Json
        }
        Update: {
          chave?: string
          descricao?: string
          updated_at?: string
          updated_by?: string | null
          valor?: Json
        }
        Relationships: [
          {
            foreignKeyName: "parametros_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      pessoas: {
        Row: {
          cpf: string
          created_at: string
          created_by: string | null
          foto_path: string | null
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        Insert: {
          cpf: string
          created_at?: string
          created_by?: string | null
          foto_path?: string | null
          id?: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cpf?: string
          created_at?: string
          created_by?: string | null
          foto_path?: string | null
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pessoas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tipos_documento: {
        Row: {
          aceita_texto: boolean
          ativo: boolean
          aproveitavel: boolean
          chave_validade: string | null
          codigo: string
          escopo: Database["public"]["Enums"]["escopo_documento"]
          etapa: string
          nome: string
          observacao: string | null
          ordem: number
          regra_validade: Database["public"]["Enums"]["regra_validade"]
          responsavel: string
          sensivel: boolean
          so_optante_simples: boolean
        }
        Insert: {
          aceita_texto?: boolean
          ativo?: boolean
          aproveitavel?: boolean
          chave_validade?: string | null
          codigo: string
          escopo: Database["public"]["Enums"]["escopo_documento"]
          etapa?: string
          nome: string
          observacao?: string | null
          ordem?: number
          regra_validade: Database["public"]["Enums"]["regra_validade"]
          responsavel?: string
          sensivel?: boolean
          so_optante_simples?: boolean
        }
        Update: {
          aceita_texto?: boolean
          ativo?: boolean
          aproveitavel?: boolean
          chave_validade?: string | null
          codigo?: string
          escopo?: Database["public"]["Enums"]["escopo_documento"]
          etapa?: string
          nome?: string
          observacao?: string | null
          ordem?: number
          regra_validade?: Database["public"]["Enums"]["regra_validade"]
          responsavel?: string
          sensivel?: boolean
          so_optante_simples?: boolean
        }
        Relationships: []
      }
      usuario_obras: {
        Row: {
          created_at: string
          created_by: string | null
          nivel: string
          obra_id: string
          usuario_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          nivel?: string
          obra_id: string
          usuario_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          nivel?: string
          obra_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_obras_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_obras_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_obras_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuario_papeis: {
        Row: {
          created_at: string
          created_by: string | null
          papel: Database["public"]["Enums"]["papel"]
          usuario_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          papel: Database["public"]["Enums"]["papel"]
          usuario_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          papel?: Database["public"]["Enums"]["papel"]
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "usuario_papeis_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "usuario_papeis_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          ativo: boolean
          created_at: string
          email: string
          id: string
          nome: string
          tipo: Database["public"]["Enums"]["tipo_usuario"]
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          email: string
          id: string
          nome: string
          tipo?: Database["public"]["Enums"]["tipo_usuario"]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          email?: string
          id?: string
          nome?: string
          tipo?: Database["public"]["Enums"]["tipo_usuario"]
          updated_at?: string
        }
        Relationships: []
      }
      vinculos: {
        Row: {
          ativo: boolean
          created_at: string
          created_by: string | null
          eletricidade: boolean
          empresa_id: string
          funcao: string
          id: string
          pessoa_id: string
          tipo: Database["public"]["Enums"]["tipo_vinculo"]
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          eletricidade?: boolean
          empresa_id: string
          funcao: string
          id?: string
          pessoa_id: string
          tipo: Database["public"]["Enums"]["tipo_vinculo"]
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          created_by?: string | null
          eletricidade?: boolean
          empresa_id?: string
          funcao?: string
          id?: string
          pessoa_id?: string
          tipo?: Database["public"]["Enums"]["tipo_vinculo"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vinculos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vinculos_empresa_id_fkey"
            columns: ["empresa_id"]
            isOneToOne: false
            referencedRelation: "empresas_terceiras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vinculos_pessoa_id_fkey"
            columns: ["pessoa_id"]
            isOneToOne: false
            referencedRelation: "pessoas"
            referencedColumns: ["id"]
          },
        ]
      }
      visitas: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          decidido_em: string | null
          decidido_por: string | null
          documento_foto_nome: string
          documento_foto_path: string
          id: string
          motivo: string | null
          obra_id: string
          situacao: Database["public"]["Enums"]["situacao_visita"]
          vinculo_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          data: string
          decidido_em?: string | null
          decidido_por?: string | null
          documento_foto_nome: string
          documento_foto_path: string
          id?: string
          motivo?: string | null
          obra_id: string
          situacao?: Database["public"]["Enums"]["situacao_visita"]
          vinculo_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          decidido_em?: string | null
          decidido_por?: string | null
          documento_foto_nome?: string
          documento_foto_path?: string
          id?: string
          motivo?: string | null
          obra_id?: string
          situacao?: Database["public"]["Enums"]["situacao_visita"]
          vinculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visitas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_decidido_por_fkey"
            columns: ["decidido_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visitas_vinculo_id_fkey"
            columns: ["vinculo_id"]
            isOneToOne: false
            referencedRelation: "vinculos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      planejamento_calculado: {
        Row: {
          contratacao_id: string | null
          descricao: string
          fase: string | null
          id: string
          id_pacote: string | null
          inicio_manual: string | null
          local: string | null
          data_real_compras: string | null
          data_real_obra: string | null
          obra_id: string
          observacao: string | null
          ordem: number
          pacote_vinculado: string | null
          prazo_chegada_dias: number | null
          prazo_compras_dias: number | null
          responsavel: string | null
          sienge_solicitacao: string | null
          tipo: string
          inicio_pacote: string | null
          data_solicitar: string | null
          data_estudo: string | null
          data_compras_fechar: string | null
          data_deveria_fechar: string | null
          situacao_compras: string
          situacao_obra: string
        }
        Relationships: []
      }
    }
    Functions: {
      abrir_contratacao: {
        Args: {
          p_aditivo: boolean
          p_atividades: string[]
          p_contrato_original?: string
          p_escopo?: string
          p_fora_matriz?: string
          p_negociacao: string
          p_obra: string
          p_planejamento_item?: string
          p_servico: string
          p_valor: number
        }
        Returns: string
      }
      autorizar_contratacao: {
        Args: {
          p_caucao: string
          p_contratacao: string
          p_fat_direto: boolean
          p_fat_direto_percentual: number
          p_fat_direto_valor: number
          p_permuta: boolean
          p_permuta_formato: string
          p_permuta_valor: number
          p_sinal: boolean
          p_sinal_valor: number
        }
        Returns: undefined
      }
      assinar_contrato: {
        Args: { p_contratacao: string; p_ordem: number }
        Returns: undefined
      }
      buscar_pessoas: {
        Args: { p_termo: string }
        Returns: {
          cpf_mascarado: string
          empresa: string
          funcao: string
          integracao_data: string
          nome: string
          obra: string
          situacao: Database["public"]["Enums"]["situacao_alocacao"]
          tipo: Database["public"]["Enums"]["tipo_vinculo"]
          vinculo_id: string
        }[]
      }
      aproveitar_documento: {
        Args: { p_origem: string; p_vinculo: string }
        Returns: string
      }
      tem_documentos_em_outra_empresa: {
        Args: { p_vinculo: string }
        Returns: boolean
      }
      cadastrar_pessoa: {
        Args: {
          p_cpf: string
          p_eletricidade: boolean
          p_empresa: string
          p_funcao: string
          p_nome: string
          p_obra: string
          p_telefone: string
          p_tipo: Database["public"]["Enums"]["tipo_vinculo"]
        }
        Returns: string
      }
      gerar_aviso_prazo: {
        Args: { p_contratacao: string; p_dia: string; p_etapa: number; p_tipo: string }
        Returns: undefined
      }
      marcar_avisos_lidos: {
        Args: { p_ids?: string[] }
        Returns: number
      }
      marcar_urgencia: {
        Args: { p_contratacao: string; p_data: string; p_motivo: string; p_urgente: boolean }
        Returns: undefined
      }
      salvar_preferencias_aviso: {
        Args: { p_email: boolean; p_som: boolean }
        Returns: undefined
      }
      definir_destino_aditivo: {
        Args: { p_contratacao: string; p_destino: string }
        Returns: undefined
      }
      definir_fornecedor_aditivo: {
        Args: { p_cnpj: string; p_contratacao: string; p_nome: string; p_valor: number }
        Returns: undefined
      }
      ciclo_do_pedido: {
        Args: { p_dia: string }
        Returns: { inicio: string; limite: string }[]
      }
      editar_planejamento_item: {
        Args: { p_id: string; p_inicio_manual: string; p_observacao: string; p_prazo_chegada: number; p_prazo_compras: number; p_responsavel: string }
        Returns: undefined
      }
      importar_cronograma: {
        Args: { p_obra: string; p_pacotes: Json }
        Returns: number
      }
      importar_planejamento: {
        Args: { p_itens: Json; p_obra: string; p_tipo: string }
        Returns: number
      }
      indicadores_planejamento: {
        Args: { p_ano: number; p_mes: number }
        Returns: {
          compras_atrasada: number
          compras_no_prazo: number
          obra: string
          obra_atrasada: number
          obra_id: string
          obra_no_prazo: number
          previstos_compras: number
          previstos_obra: number
        }[]
      }
      registrar_senha_provisoria: {
        Args: { p_conta_nova?: boolean; p_usuario: string }
        Returns: undefined
      }
      salvar_calendario: {
        Args: { p_ano: number; p_ciclos: Json }
        Returns: number
      }
      devolver_etapa: {
        Args: { p_contratacao: string; p_de: number; p_motivo: string; p_para: number }
        Returns: undefined
      }
      cancelar_contratacao: {
        Args: { p_contratacao: string; p_motivo: string }
        Returns: undefined
      }
      concluir_envio: {
        Args: {
          p_assunto: string
          p_data_integracao: string
          p_envio: string
          p_texto: string
        }
        Returns: string
      }
      concluir_etapa: {
        Args: { p_contratacao: string; p_etapa: number }
        Returns: undefined
      }
      consumir_limite: {
        Args: { p_chave: string; p_janela_seg: number; p_max: number }
        Returns: boolean
      }
      cpf_mascarado: { Args: { p_pessoa: string }; Returns: string }
      decidir_documento: {
        Args: {
          p_decisao: Database["public"]["Enums"]["decisao_documento"]
          p_item: string
          p_motivo?: string
        }
        Returns: undefined
      }
      decidir_visita: {
        Args: {
          p_aprovar: boolean
          p_assunto: string
          p_motivo: string
          p_texto: string
          p_visita: string
        }
        Returns: undefined
      }
      definir_optante_simples: {
        Args: { p_empresa: string; p_optante: boolean }
        Returns: undefined
      }
      registrar_download_foto: {
        Args: { p_vinculo: string }
        Returns: string
      }
      resumo_financeiro: {
        Args: { p_hoje?: string }
        Returns: number
      }
      painel_financeiro: {
        Args: { p_competencia: string }
        Returns: {
          empresa_id: string
          razao_social: string
          cnpj: string
          obras: string | null
          exigidos: number
          aprovados: number
          em_analise: number
          reprovados: number
          liberada_em: string | null
        }[]
      }
      lembretes_documentacao_mensal: {
        Args: { p_hoje?: string }
        Returns: number
      }
      definir_fornecedor: {
        Args: { p_cotacao: string; p_valor: number }
        Returns: undefined
      }
      enviar_documentos_empresa: {
        Args: { p_empresa: string }
        Returns: string
      }
      enviar_documentos_pessoa: { Args: { p_vinculo: string }; Returns: string }
      importar_eap: { Args: { p_itens: Json; p_obra: string }; Returns: number }
      liberar_obra_empresa: {
        Args: { p_empresa: string; p_obra: string }
        Returns: undefined
      }
      abrir_contratacao_projeto: {
        Args: {
          p_obra: string
          p_servico: string
          p_fornecedor: string
          p_cnpj: string | null
          p_origem: string
          p_area: number | null
          p_aceite: string
          p_etapas: Json
          p_disciplinas: Json
        }
        Returns: string
      }
      marcar_parcela_projeto: {
        Args: {
          p_parcela: string
          p_situacao: string
          p_data?: string
        }
        Returns: undefined
      }
      alterar_area_projeto: {
        Args: {
          p_contratacao: string
          p_area: number
          p_motivo: string
          p_descricao?: string
        }
        Returns: number
      }
      reajustar_projeto: {
        Args: {
          p_contratacao: string
          p_percentual: number
          p_descricao?: string
        }
        Returns: number
      }
      registrar_aditivo_projeto: {
        Args: {
          p_contratacao: string
          p_tipo: string
          p_motivo: string
          p_descricao: string | null
          p_disciplina?: string
          p_valor?: number
        }
        Returns: undefined
      }
      salvar_projeto_padrao: {
        Args: {
          p_numero: number
          p_nome: string
          p_fases: string
          p_tem_pl: boolean
          p_ativo?: boolean
        }
        Returns: undefined
      }
      marcar_projeto_obra: {
        Args: {
          p_obra: string
          p_numero: number
          p_situacao: string
          p_fornecedor?: string
          p_valor?: number
          p_data?: string
          p_pago?: boolean
          p_observacao?: string
        }
        Returns: undefined
      }
      marcar_item: {
        Args: {
          p_contratacao: string
          p_etapa: number
          p_item: number
          p_marcado: boolean
        }
        Returns: undefined
      }
      nova_proposta: {
        Args: { p_cotacao: string; p_valor: number }
        Returns: number
      }
      processar_vencimentos: { Args: { p_hoje: string }; Returns: Json }
      pular_negociacao: { Args: { p_contratacao: string }; Returns: undefined }
      reabrir_etapa: {
        Args: { p_contratacao: string; p_etapa: number; p_motivo: string }
        Returns: undefined
      }
      registrar_acesso_arquivo: { Args: { p_arquivo: string }; Returns: string }
      registrar_arquivo_empresa: {
        Args: {
          p_competencia?: string
          p_data_emissao?: string
          p_data_validade?: string
          p_empresa: string
          p_mime: string
          p_nome: string
          p_sha256: string
          p_storage_path: string
          p_tamanho: number
          p_tipo: string
        }
        Returns: string
      }
      registrar_arquivo_pessoa: {
        Args: {
          p_competencia?: string
          p_data_emissao?: string
          p_data_validade?: string
          p_mime: string
          p_nome: string
          p_sha256: string
          p_storage_path: string
          p_tamanho: number
          p_tipo: string
          p_vinculo: string
        }
        Returns: string
      }
      registrar_cotacao: {
        Args: {
          p_cnpj: string
          p_contratacao: string
          p_fornecedor: string
          p_prazo: number
          p_valor: number
        }
        Returns: string
      }
      registrar_foto_pessoa: {
        Args: { p_storage_path: string; p_vinculo: string }
        Returns: undefined
      }
      registrar_integracao: {
        Args: {
          p_alocacao: string
          p_assunto: string
          p_nova_data: string
          p_presente: boolean
          p_texto: string
        }
        Returns: undefined
      }
      registrar_primeiro_acesso: {
        Args: { p_empresa: string }
        Returns: undefined
      }
      reservar_notificacoes: {
        Args: { p_limite: number; p_max_tentativas?: number }
        Returns: {
          assunto: string
          canal: string
          criado_em: string
          destinatario: string
          empresa_id: string | null
          enviado_em: string | null
          erro: string | null
          id: string
          reservado_em: string | null
          situacao: Database["public"]["Enums"]["situacao_notificacao"]
          tentativas: number
          texto: string
        }[]
        SetofOptions: {
          from: "*"
          to: "notificacoes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      salvar_campo_etapa: {
        Args: { p_contratacao: string; p_etapa: number; p_valor: string }
        Returns: undefined
      }
      salvar_condicoes_gerente: {
        Args: {
          p_caucao: string
          p_contratacao: string
          p_fat_direto: boolean
          p_fat_direto_percentual: number
          p_fat_direto_valor: number
          p_permuta: boolean
          p_permuta_formato: string
          p_permuta_valor: number
          p_sinal: boolean
          p_sinal_valor: number
        }
        Returns: undefined
      }
      salvar_email_fornecedor: {
        Args: { p_contratacao: string; p_email: string }
        Returns: undefined
      }
      salvar_texto_empresa: {
        Args: { p_empresa: string; p_texto: string; p_tipo: string }
        Returns: string
      }
      solicitar_visita: {
        Args: {
          p_data: string
          p_nome: string
          p_obra: string
          p_storage_path: string
          p_vinculo: string
        }
        Returns: string
      }
    }
    Enums: {
      abrangencia_feriado: "nacional" | "estadual" | "municipal"
      aplica_a_documento: "empresa" | "funcionario" | "socio_diario"
      condicao_documento: "sempre" | "eletricidade" | "mais_de_5_na_obra"
      decisao_documento: "aprovado" | "reprovado"
      escopo_documento: "empresa" | "pessoa"
      papel:
        | "admin"
        | "coordenador_obra"
        | "suprimentos"
        | "gerente_suprimentos"
        | "contratos"
        | "direcao"
        | "rh"
        | "sst"
        | "financeiro"
        | "projetos"
      regra_validade:
        | "meses_apos_emissao"
        | "data_informada"
        | "sem_validade"
        | "mensal"
      situacao_alocacao:
        | "rascunho"
        | "em_analise"
        | "pendente"
        | "aguardando_empresa"
        | "integracao_agendada"
        | "liberado"
        | "bloqueado"
      situacao_contratacao: "em_andamento" | "liberada" | "cancelada"
      situacao_documento:
        | "anexado"
        | "enviado"
        | "aprovado"
        | "reprovado"
        | "vencido"
      situacao_empresa:
        | "convidada"
        | "cadastro_incompleto"
        | "em_analise"
        | "pendente"
        | "aprovada"
        | "bloqueada"
      situacao_envio: "aberto" | "concluido"
      situacao_etapa: "pendente" | "em_andamento" | "concluida" | "pulada"
      situacao_notificacao: "pendente" | "enviada" | "erro" | "enviando"
      situacao_visita: "solicitada" | "aprovada" | "recusada"
      tipo_contratacao: "unico" | "contrato" | "aditivo"
      tipo_usuario: "interno" | "externo"
      tipo_vinculo: "funcionario" | "socio_diario" | "socio_esporadico"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      abrangencia_feriado: ["nacional", "estadual", "municipal"],
      aplica_a_documento: ["empresa", "funcionario", "socio_diario"],
      condicao_documento: ["sempre", "eletricidade", "mais_de_5_na_obra"],
      decisao_documento: ["aprovado", "reprovado"],
      escopo_documento: ["empresa", "pessoa"],
      papel: [
        "admin",
        "coordenador_obra",
        "suprimentos",
        "gerente_suprimentos",
        "contratos",
        "direcao",
        "rh",
        "sst",
        "financeiro",
        "projetos",
      ],
      regra_validade: [
        "meses_apos_emissao",
        "data_informada",
        "sem_validade",
        "mensal",
      ],
      situacao_alocacao: [
        "rascunho",
        "em_analise",
        "pendente",
        "aguardando_empresa",
        "integracao_agendada",
        "liberado",
        "bloqueado",
      ],
      situacao_contratacao: ["em_andamento", "liberada", "cancelada"],
      situacao_documento: [
        "anexado",
        "enviado",
        "aprovado",
        "reprovado",
        "vencido",
      ],
      situacao_empresa: [
        "convidada",
        "cadastro_incompleto",
        "em_analise",
        "pendente",
        "aprovada",
        "bloqueada",
      ],
      situacao_envio: ["aberto", "concluido"],
      situacao_etapa: ["pendente", "em_andamento", "concluida", "pulada"],
      situacao_notificacao: ["pendente", "enviada", "erro", "enviando"],
      situacao_visita: ["solicitada", "aprovada", "recusada"],
      tipo_contratacao: ["unico", "contrato", "aditivo"],
      tipo_usuario: ["interno", "externo"],
      tipo_vinculo: ["funcionario", "socio_diario", "socio_esporadico"],
    },
  },
} as const
