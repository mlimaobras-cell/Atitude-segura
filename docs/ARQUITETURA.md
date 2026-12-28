# Arquitetura

```
Celular (PWA) ── Next.js (telas, Server Actions, relatórios) ── Supabase
                                                                ├─ Auth: login
                                                                ├─ PostgreSQL: dados, regras de acesso, fluxos
                                                                └─ Storage: fotos privadas
```

## Princípio central

**O banco decide, a tela só apresenta.** O aplicativo não grava direto em nenhuma tabela: toda gravação passa por funções do PostgreSQL que conferem quem está pedindo. As leituras passam por Row Level Security (RLS). Mesmo que uma tela tenha erro, o acesso indevido é barrado.

## Pastas

| Caminho | Conteúdo |
|---|---|
| `supabase/migrations/` | Estrutura, permissões, operações e indicadores, em ordem |
| `src/app/(app)/` | Telas de quem está logado |
| `src/app/entrar`, `instalacao`, `termo`, `trocar-senha` | Acesso e primeiros passos |
| `src/app/api/relatorios` | Geração de PDF e Excel |
| `src/lib/dominio.ts` | Categorias, status e textos do domínio |
| `src/lib/supabase/servidor.ts` | `clienteUsuario()` respeita o RLS; `clienteServidor()` usa a chave secreta e é restrito a logins, fotos e envio de avisos |
| `tests/banco`, `tests/e2e` | Testes |

## Banco

- `atos_inseguros` e `reconhecimentos` são tabelas separadas, com fluxos próprios.
- `atos_identificacao` guarda autor e envolvido à parte, com leitura mais restrita que o registro. O responsável pela correção vê o ato, mas não vê essa tabela.
- `historico` (registros) e `auditoria` (cadastros e permissões) só aceitam inclusão.
- `notificacoes` são criadas pelas próprias funções do banco.

### Fluxos

Ato inseguro: `novo → em_analise → acao_definida → em_andamento → concluido → encerrado`. Para chegar em `acao_definida` é preciso ter classificação, responsável, prazo e ação. Descartar ou reabrir exige comentário. As transições ficam em `privado.transicao_valida` e são espelhadas em `src/lib/dominio.ts`.

Atitude segura: `aguardando → validado` ou `nao_validado`. Só as validadas aparecem em Destaques.

## Decisões que vale conhecer

- **Login por usuário.** O Supabase Auth exige e-mail, então o usuário `joao` vira `joao@usuarios.atitudesegura.invalid`, um domínio reservado que nunca recebe mensagens. Por isso a recuperação de senha é feita pelo administrador.
- **Reenvio seguro.** Cada formulário leva uma chave única; se a conexão cair e a pessoa reenviar, não surge registro duplicado.
- **Fotos** são reduzidas no celular e recriadas no servidor, o que apaga localização e dados do aparelho.
- **Uso interno; uma obra pertence a uma empresa.** Quando a situação envolve outra empresa, o registro guarda o nome dela em `outra_empresa` (opcional). É só um dado para filtro e relatório: ela não tem acesso ao aplicativo.
- **Relatório para auditoria.** A ocultação é aplicada em `src/lib/relatorios/dados.ts`, antes de montar o arquivo, e nunca altera registros. O relatório sempre declara filtros e omissões, inclusive quantos registros ficaram fora da categoria escolhida. Essa declaração não deve ser removida.
- **Horários** seguem o fuso de Brasília.

## Evolução prevista

- **IA:** a tabela `analises_ia` já existe para guardar sugestões (classificação, recorrência) com campo de revisão humana. Nada a usa ainda. Uma sugestão nunca altera o registro: um profissional aceita ou rejeita.
- **Integrações com SST, treinamentos e DDS:** criar novas funções no banco e rotas em `src/app/api`, sempre com uma credencial por empresa.
- **Registro sem internet:** hoje o formulário preserva o que foi digitado e pede novo envio; ainda não há fila automática.
