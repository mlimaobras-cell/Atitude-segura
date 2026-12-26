
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "analises_ia": {
                  Row: {
                    "ato_id": string,"criado_em": string,"id": string,"modelo": string,"revisado_em": string | null,"revisado_por": string | null,"revisao": string,"sugestao": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "ato_id": string,"criado_em"?: string,"id"?: string,"modelo": string,"revisado_em"?: string | null,"revisado_por"?: string | null,"revisao"?: string,"sugestao": NonNullable<Json>
                  }
                  Update: {
                    "ato_id"?: string,"criado_em"?: string,"id"?: string,"modelo"?: string,"revisado_em"?: string | null,"revisado_por"?: string | null,"revisao"?: string,"sugestao"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "analises_ia_ato_id_fkey"
      columns: ["ato_id"]
isOneToOne: false
      referencedRelation: "atos_inseguros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "analises_ia_revisado_por_fkey"
      columns: ["revisado_por"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"atos_identificacao": {
                  Row: {
                    "ato_id": string,"autor_id": string | null,"autor_nome": string | null,"envolvido_id": string | null,"envolvido_nome": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ato_id": string,"autor_id"?: string | null,"autor_nome"?: string | null,"envolvido_id"?: string | null,"envolvido_nome"?: string | null
                  }
                  Update: {
                    "ato_id"?: string,"autor_id"?: string | null,"autor_nome"?: string | null,"envolvido_id"?: string | null,"envolvido_nome"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "atos_identificacao_ato_id_fkey"
      columns: ["ato_id"]
isOneToOne: true
      referencedRelation: "atos_inseguros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "atos_identificacao_autor_id_fkey"
      columns: ["autor_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "atos_identificacao_envolvido_id_fkey"
      columns: ["envolvido_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"atos_inseguros": {
                  Row: {
                    "acao_corretiva": string | null,"anonimo": boolean,"categoria": string,"chave_envio": string,"classificacao": string | null,"concluido_em": string | null,"consequencia": string | null,"criado_em": string,"descricao": string,"empresa_id": string,"encerrado_em": string | null,"exige_evidencia": boolean,"id": string,"local": string,"numero": string,"obra_id": string,"ocorrido_em": string,"outra_empresa": string | null,"prazo": string | null,"responsavel_id": string | null,"responsavel_nome": string | null,"risco_iminente": boolean,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "acao_corretiva"?: string | null,"anonimo"?: boolean,"categoria": string,"chave_envio": string,"classificacao"?: string | null,"concluido_em"?: string | null,"consequencia"?: string | null,"criado_em"?: string,"descricao": string,"empresa_id": string,"encerrado_em"?: string | null,"exige_evidencia"?: boolean,"id"?: string,"local": string,"numero": string,"obra_id": string,"ocorrido_em"?: string,"outra_empresa"?: string | null,"prazo"?: string | null,"responsavel_id"?: string | null,"responsavel_nome"?: string | null,"risco_iminente"?: boolean,"status"?: string
                  }
                  Update: {
                    "acao_corretiva"?: string | null,"anonimo"?: boolean,"categoria"?: string,"chave_envio"?: string,"classificacao"?: string | null,"concluido_em"?: string | null,"consequencia"?: string | null,"criado_em"?: string,"descricao"?: string,"empresa_id"?: string,"encerrado_em"?: string | null,"exige_evidencia"?: boolean,"id"?: string,"local"?: string,"numero"?: string,"obra_id"?: string,"ocorrido_em"?: string,"outra_empresa"?: string | null,"prazo"?: string | null,"responsavel_id"?: string | null,"responsavel_nome"?: string | null,"risco_iminente"?: boolean,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "atos_inseguros_obra_id_empresa_id_fkey"
      columns: ["obra_id","empresa_id"]
isOneToOne: false
      referencedRelation: "obras"
      referencedColumns: ["id","empresa_id"]
    },{
      foreignKeyName: "atos_inseguros_responsavel_id_fkey"
      columns: ["responsavel_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"auditoria": {
                  Row: {
                    "antes": Json | null,"ator_id": string | null,"ator_nome": string | null,"criado_em": string,"depois": Json | null,"empresa_id": string | null,"id": number,"operacao": string,"registro_id": string,"tabela": string
                  }
                  ComputedFields: never
                  Insert: {
                    "antes"?: Json | null,"ator_id"?: string | null,"ator_nome"?: string | null,"criado_em"?: string,"depois"?: Json | null,"empresa_id"?: string | null,"id"?: never,"operacao": string,"registro_id": string,"tabela": string
                  }
                  Update: {
                    "antes"?: Json | null,"ator_id"?: string | null,"ator_nome"?: string | null,"criado_em"?: string,"depois"?: Json | null,"empresa_id"?: string | null,"id"?: never,"operacao"?: string,"registro_id"?: string,"tabela"?: string
                  }
                  Relationships: [
                    
                  ]
                },"empresas": {
                  Row: {
                    "ativo": boolean,"cnpj": string | null,"contato_privacidade": string | null,"criado_em": string,"dias_alerta_prazo": number,"id": string,"nome": string,"permite_anonimo": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"cnpj"?: string | null,"contato_privacidade"?: string | null,"criado_em"?: string,"dias_alerta_prazo"?: number,"id"?: string,"nome": string,"permite_anonimo"?: boolean
                  }
                  Update: {
                    "ativo"?: boolean,"cnpj"?: string | null,"contato_privacidade"?: string | null,"criado_em"?: string,"dias_alerta_prazo"?: number,"id"?: string,"nome"?: string,"permite_anonimo"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"fotos": {
                  Row: {
                    "ato_id": string | null,"caminho": string,"criado_em": string,"id": string,"reconhecimento_id": string | null,"tipo": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ato_id"?: string | null,"caminho": string,"criado_em"?: string,"id"?: string,"reconhecimento_id"?: string | null,"tipo"?: string
                  }
                  Update: {
                    "ato_id"?: string | null,"caminho"?: string,"criado_em"?: string,"id"?: string,"reconhecimento_id"?: string | null,"tipo"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "fotos_ato_id_fkey"
      columns: ["ato_id"]
isOneToOne: false
      referencedRelation: "atos_inseguros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "fotos_reconhecimento_id_fkey"
      columns: ["reconhecimento_id"]
isOneToOne: false
      referencedRelation: "reconhecimentos"
      referencedColumns: ["id"]
    }
                  ]
                },"gestor_obras": {
                  Row: {
                    "obra_id": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "obra_id": string,"usuario_id": string
                  }
                  Update: {
                    "obra_id"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gestor_obras_obra_id_fkey"
      columns: ["obra_id"]
isOneToOne: false
      referencedRelation: "obras"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gestor_obras_usuario_id_fkey"
      columns: ["usuario_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"historico": {
                  Row: {
                    "ato_id": string | null,"ator_id": string | null,"ator_nome": string | null,"comentario": string | null,"criado_em": string,"detalhe": NonNullable<Json>,"evento": string,"id": number,"reconhecimento_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ato_id"?: string | null,"ator_id"?: string | null,"ator_nome"?: string | null,"comentario"?: string | null,"criado_em"?: string,"detalhe"?: NonNullable<Json>,"evento": string,"id"?: never,"reconhecimento_id"?: string | null
                  }
                  Update: {
                    "ato_id"?: string | null,"ator_id"?: string | null,"ator_nome"?: string | null,"comentario"?: string | null,"criado_em"?: string,"detalhe"?: NonNullable<Json>,"evento"?: string,"id"?: never,"reconhecimento_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "historico_ato_id_fkey"
      columns: ["ato_id"]
isOneToOne: false
      referencedRelation: "atos_inseguros"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "historico_ator_id_fkey"
      columns: ["ator_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "historico_reconhecimento_id_fkey"
      columns: ["reconhecimento_id"]
isOneToOne: false
      referencedRelation: "reconhecimentos"
      referencedColumns: ["id"]
    }
                  ]
                },"notificacoes": {
                  Row: {
                    "chave": string | null,"corpo": string,"criado_em": string,"id": number,"lida_em": string | null,"link": string,"push_em": string | null,"tipo": string,"titulo": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chave"?: string | null,"corpo": string,"criado_em"?: string,"id"?: never,"lida_em"?: string | null,"link": string,"push_em"?: string | null,"tipo": string,"titulo": string,"usuario_id": string
                  }
                  Update: {
                    "chave"?: string | null,"corpo"?: string,"criado_em"?: string,"id"?: never,"lida_em"?: string | null,"link"?: string,"push_em"?: string | null,"tipo"?: string,"titulo"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notificacoes_usuario_id_fkey"
      columns: ["usuario_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"obras": {
                  Row: {
                    "ativo": boolean,"cidade": string | null,"contato_seguranca_nome": string | null,"contato_seguranca_telefone": string | null,"criado_em": string,"empresa_id": string,"id": string,"nome": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ativo"?: boolean,"cidade"?: string | null,"contato_seguranca_nome"?: string | null,"contato_seguranca_telefone"?: string | null,"criado_em"?: string,"empresa_id": string,"id"?: string,"nome": string
                  }
                  Update: {
                    "ativo"?: boolean,"cidade"?: string | null,"contato_seguranca_nome"?: string | null,"contato_seguranca_telefone"?: string | null,"criado_em"?: string,"empresa_id"?: string,"id"?: string,"nome"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "obras_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    }
                  ]
                },"push_inscricoes": {
                  Row: {
                    "auth": string,"criado_em": string,"endpoint": string,"p256dh": string,"usuario_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"criado_em"?: string,"endpoint": string,"p256dh": string,"usuario_id": string
                  }
                  Update: {
                    "auth"?: string,"criado_em"?: string,"endpoint"?: string,"p256dh"?: string,"usuario_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_inscricoes_usuario_id_fkey"
      columns: ["usuario_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"reconhecimentos": {
                  Row: {
                    "autor_id": string,"autor_nome": string,"categoria": string,"chave_envio": string,"criado_em": string,"descricao": string,"empresa_id": string,"foto_publica": boolean,"id": string,"local": string,"motivo": string | null,"numero": string,"obra_id": string,"ocorrido_em": string,"outra_empresa": string | null,"reconhecido_funcao": string | null,"reconhecido_id": string | null,"reconhecido_nome": string,"status": string,"validado_em": string | null,"validado_por": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "autor_id": string,"autor_nome": string,"categoria": string,"chave_envio": string,"criado_em"?: string,"descricao": string,"empresa_id": string,"foto_publica"?: boolean,"id"?: string,"local": string,"motivo"?: string | null,"numero": string,"obra_id": string,"ocorrido_em"?: string,"outra_empresa"?: string | null,"reconhecido_funcao"?: string | null,"reconhecido_id"?: string | null,"reconhecido_nome": string,"status"?: string,"validado_em"?: string | null,"validado_por"?: string | null
                  }
                  Update: {
                    "autor_id"?: string,"autor_nome"?: string,"categoria"?: string,"chave_envio"?: string,"criado_em"?: string,"descricao"?: string,"empresa_id"?: string,"foto_publica"?: boolean,"id"?: string,"local"?: string,"motivo"?: string | null,"numero"?: string,"obra_id"?: string,"ocorrido_em"?: string,"outra_empresa"?: string | null,"reconhecido_funcao"?: string | null,"reconhecido_id"?: string | null,"reconhecido_nome"?: string,"status"?: string,"validado_em"?: string | null,"validado_por"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reconhecimentos_autor_id_fkey"
      columns: ["autor_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reconhecimentos_obra_id_empresa_id_fkey"
      columns: ["obra_id","empresa_id"]
isOneToOne: false
      referencedRelation: "obras"
      referencedColumns: ["id","empresa_id"]
    },{
      foreignKeyName: "reconhecimentos_reconhecido_id_fkey"
      columns: ["reconhecido_id"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reconhecimentos_validado_por_fkey"
      columns: ["validado_por"]
isOneToOne: false
      referencedRelation: "usuarios"
      referencedColumns: ["id"]
    }
                  ]
                },"usuarios": {
                  Row: {
                    "admin_geral": boolean,"ativo": boolean,"criado_em": string,"deve_trocar_senha": boolean,"empresa_id": string | null,"funcao": string | null,"id": string,"matricula": string | null,"nome": string,"obra_id": string | null,"perfil": string,"termo_aceito_em": string | null,"termo_versao": string | null,"usuario": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_geral"?: boolean,"ativo"?: boolean,"criado_em"?: string,"deve_trocar_senha"?: boolean,"empresa_id"?: string | null,"funcao"?: string | null,"id": string,"matricula"?: string | null,"nome": string,"obra_id"?: string | null,"perfil"?: string,"termo_aceito_em"?: string | null,"termo_versao"?: string | null,"usuario": string
                  }
                  Update: {
                    "admin_geral"?: boolean,"ativo"?: boolean,"criado_em"?: string,"deve_trocar_senha"?: boolean,"empresa_id"?: string | null,"funcao"?: string | null,"id"?: string,"matricula"?: string | null,"nome"?: string,"obra_id"?: string | null,"perfil"?: string,"termo_aceito_em"?: string | null,"termo_versao"?: string | null,"usuario"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "usuarios_empresa_id_fkey"
      columns: ["empresa_id"]
isOneToOne: false
      referencedRelation: "empresas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "usuarios_obra_id_empresa_id_fkey"
      columns: ["obra_id","empresa_id"]
isOneToOne: false
      referencedRelation: "obras"
      referencedColumns: ["id","empresa_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "aceitar_termo":
{ Args: { "p_versao": string }; Returns: undefined
                           },
"atualizar_andamento":
{ Args: { "p_ato": string,"p_comentario"?: string,"p_status": string }; Returns: undefined
                           },
"concluir_troca_senha":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"criar_ato_inseguro":
{ Args: { "p_anonimo"?: boolean,"p_categoria": string,"p_chave": string,"p_consequencia"?: string,"p_descricao": string,"p_envolvido_id"?: string,"p_envolvido_nome"?: string,"p_local": string,"p_obra": string,"p_outra_empresa"?: string,"p_risco_iminente"?: boolean }; Returns: {
              "id": string,"numero": string,"repetido": boolean
            }[]
                           },
"criar_reconhecimento":
{ Args: { "p_categoria": string,"p_chave": string,"p_descricao": string,"p_local": string,"p_obra": string,"p_outra_empresa"?: string,"p_reconhecido_funcao"?: string,"p_reconhecido_id"?: string,"p_reconhecido_nome"?: string }; Returns: {
              "id": string,"numero": string,"repetido": boolean
            }[]
                           },
"destaques":
{ Args: { "p_dias"?: number,"p_obra"?: string }; Returns: Json
                           },
"indicadores":
{ Args: { "p_categoria"?: string,"p_empresa"?: string,"p_fim"?: string,"p_inicio"?: string,"p_obra"?: string,"p_outra_empresa"?: string,"p_responsavel"?: string,"p_status"?: string }; Returns: Json
                           },
"instalado":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"instalar":
{ Args: { "p_empresa": string,"p_id": string,"p_nome": string,"p_obra": string,"p_usuario": string }; Returns: undefined
                           },
"marcar_lidas":
{ Args: { "p_id"?: number }; Returns: undefined
                           },
"obras_para_registro":
{ Args: Record<PropertyKey, never>; Returns: {
              "contato_nome": string,"contato_telefone": string,"empresa_id": string,"empresa_nome": string,"id": string,"nome": string,"permite_anonimo": boolean
            }[]
                           },
"outras_empresas":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"pessoas_da_obra":
{ Args: { "p_obra": string }; Returns: {
              "funcao": string,"id": string,"nome": string
            }[]
                           },
"pode_enviar_evidencia":
{ Args: { "p_ato": string }; Returns: boolean
                           },
"posso_administrar_usuario":
{ Args: { "p_id": string }; Returns: boolean
                           },
"processar_prazos":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"remover_push":
{ Args: { "p_endpoint": string }; Returns: undefined
                           },
"reservar_push":
{ Args: Record<PropertyKey, never>; Returns: {
              "auth": string,"corpo": string,"endpoint": string,"link": string,"p256dh": string,"titulo": string
            }[]
                           },
"responsaveis_da_obra":
{ Args: { "p_obra": string }; Returns: {
              "funcao": string,"id": string,"nome": string
            }[]
                           },
"salvar_empresa":
{ Args: { "p_ativo": boolean,"p_cnpj": string,"p_contato_privacidade": string,"p_dias_alerta": number,"p_id": string,"p_nome": string,"p_permite_anonimo": boolean }; Returns: string
                           },
"salvar_obra":
{ Args: { "p_ativo": boolean,"p_cidade": string,"p_contato_nome": string,"p_contato_telefone": string,"p_empresa": string,"p_id": string,"p_nome": string }; Returns: string
                           },
"salvar_push":
{ Args: { "p_auth": string,"p_endpoint": string,"p_p256dh": string }; Returns: undefined
                           },
"salvar_usuario":
{ Args: { "p_admin_geral": boolean,"p_ativo": boolean,"p_empresa": string,"p_funcao": string,"p_id": string,"p_matricula": string,"p_nome": string,"p_obra": string,"p_obras_geridas": (string)[],"p_perfil": string,"p_usuario": string }; Returns: undefined
                           },
"senha_provisoria_definida":
{ Args: { "p_id": string }; Returns: undefined
                           },
"tratar_ato":
{ Args: { "p_acao"?: string,"p_ato": string,"p_classificacao"?: string,"p_comentario"?: string,"p_exige_evidencia"?: boolean,"p_outra_empresa"?: string,"p_prazo"?: string,"p_responsavel"?: string,"p_status": string }; Returns: undefined
                           },
"validar_reconhecimento":
{ Args: { "p_aprovar": boolean,"p_foto_publica"?: boolean,"p_id": string,"p_motivo"?: string }; Returns: undefined
                           },
"vincular_foto":
{ Args: { "p_ato": string,"p_ator"?: string,"p_caminho": string,"p_reconhecimento": string,"p_tipo": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
