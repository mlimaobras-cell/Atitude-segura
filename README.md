# Atitude Segura

**Identificar riscos. Reconhecer atitudes. Proteger vidas.**

Aplicativo de gestão participativa de Segurança do Trabalho para construção civil e montagem industrial. Funciona no navegador e pode ser instalado na tela inicial de Android e iPhone (PWA).

## O que faz

| Quem | O que pode fazer |
|---|---|
| Colaborador | Registra atos inseguros (com anonimato, se a empresa permitir) e atitudes seguras; acompanha os próprios registros; vê os Destaques |
| Gestor da obra | Analisa e trata os registros das suas obras, define responsáveis e prazos, valida reconhecimentos, consulta indicadores e relatórios |
| Administrador / Segurança do Trabalho | Tudo o que o gestor faz, em todas as obras da empresa, mais cadastros, permissões, configuração e auditoria |

O **administrador geral** vê todas as empresas. Os demais administradores veem apenas a própria.

## Documentação

- [Publicação passo a passo](docs/PUBLICACAO.md): Supabase, chaves, hospedagem e primeiro acesso
- [Arquitetura](docs/ARQUITETURA.md): estrutura do código, banco e decisões
- [Segurança, LGPD e backup](docs/SEGURANCA.md)

## Desenvolvimento

Requisitos: Node.js 22 ou superior e Docker.

```bash
npm install
npm run banco:iniciar          # sobe um Supabase local e aplica as migrações
cp .env.exemplo .env.local     # preencha com os valores de: npx supabase status
npm run dev                    # http://localhost:3000
```

| Comando | Para quê |
|---|---|
| `npm test` | Regras de acesso, anonimato e fluxos, direto no banco local |
| `npm run test:e2e` | Percorre o aplicativo em tela de celular. Antes: `npm run banco:zerar` e `npm run build`; exige `CRON_SECRET=segredo-local` |
| `npm run tipos` / `npm run lint` | Verificações do código |

Os testes criam dados e recusam rodar fora do Supabase local. O aplicativo em produção começa vazio.
