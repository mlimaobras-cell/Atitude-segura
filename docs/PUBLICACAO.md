# Publicação passo a passo

Tempo de uso real começa quando estes três passos terminam: **banco**, **hospedagem** e **primeiro acesso**.

## 1. Banco de dados (Supabase)

1. Entre em <https://supabase.com/dashboard> e toque em **New project**. Região: **South America (São Paulo)**. Guarde a senha do banco em local seguro.
2. Aplique a estrutura. Escolha um caminho:
   - **Pelo computador:** `npx supabase login`, `npx supabase link` e `npx supabase db push`.
   - **Pelo navegador:** abra **SQL Editor** e execute, um por vez e nesta ordem, o conteúdo dos arquivos de `supabase/migrations/`.
3. Bloqueie cadastros externos: em **Authentication**, nas opções de cadastro de usuários (*Sign In / Providers*), **desligue** "Allow new users to sign up". Mantenha o provedor **Email** ligado, porque o login por usuário depende dele. Defina o tamanho mínimo da senha como 8.
4. Copie as chaves:

| Variável | Onde obter |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Botão **Connect** do projeto, campo *Project URL* |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | **Settings > API Keys**, chave que começa com `sb_publishable_` |
| `SUPABASE_SECRET_KEY` | **Settings > API Keys**, chave que começa com `sb_secret_` |

> A chave `sb_secret_` abre todos os dados. Cole-a somente na hospedagem. Não a envie por WhatsApp, e-mail ou chat, e não a coloque no código.

**Plano:** no gratuito, o Supabase pausa o projeto após 1 semana sem uso e não faz backup automático. Para uso real, considere o Pro (a partir de US$ 25/mês, com backup diário guardado por 7 dias). Confira os valores em <https://supabase.com/pricing>.

## 2. Hospedagem

O aplicativo funciona na **Netlify** ou na **Vercel**. O plano gratuito da Vercel é destinado a uso pessoal, não comercial; para uso em empresa, seria o plano pago.

1. Na Netlify: **Add new project > Import an existing project**, escolha o GitHub e o repositório `atitude-segura`. As opções de compilação são reconhecidas sozinhas.
2. Antes de publicar, em **Environment variables**, cadastre as três variáveis acima e também:

| Variável | O que colocar |
|---|---|
| `CODIGO_INSTALACAO` | Um código longo inventado por você. Protege a tela de primeira instalação |
| `CRON_SECRET` | Opcional. Outro código longo, para os avisos de prazo no celular |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Opcional, avisos no celular. Gere com `npx web-push generate-vapid-keys` |
| `VAPID_CONTATO` | Opcional, junto com as anteriores. `mailto:` seguido de um e-mail da empresa |

3. Publique. Se mudar uma variável depois, publique de novo: as que começam com `NEXT_PUBLIC_` entram na compilação.

## 3. Primeiro acesso

1. Abra o endereço publicado. Aparece **Primeira instalação**.
2. Informe o `CODIGO_INSTALACAO`, a empresa, a primeira obra e os seus dados. A tela deixa de funcionar depois disso.
3. Entre com seu usuário e senha.
4. Em **Mais > Obras**, cadastre o **telefone de emergência**. Ele vira botão de ligação nos casos graves.
5. Em **Mais > Empresas**, decida se o registro anônimo é permitido e informe o contato de LGPD.
6. Em **Mais > Usuários**, cadastre a equipe. A senha provisória aparece uma única vez.

**Instalar no celular:** no Android (Chrome), menu **⋮ > Instalar aplicativo**. No iPhone (Safari), **Compartilhar > Adicionar à Tela de Início**. No iPhone, os avisos só funcionam depois de instalado.

## 4. Avisos de prazo

O banco verifica os prazos todos os dias às 7h (Brasília) e cria os avisos dentro do aplicativo. Confira em **Integrations > Cron** se existe a tarefa `atitude-prazos`.

Para que esses avisos diários também cheguem como notificação ao celular, agende uma chamada diária a `https://SEU-ENDERECO/api/tarefas/prazos` com o cabeçalho `Authorization: Bearer CRON_SECRET`. Os demais avisos são enviados na hora.

## Problemas comuns

| Sintoma | O que verificar |
|---|---|
| Tela "Configuração pendente" | A tela lista as variáveis que faltam. Se não faltar nenhuma, confira as migrações e se o projeto está pausado |
| "Muitas tentativas" ao entrar | Aguarde alguns minutos. O limite fica em **Authentication > Rate Limits** |
| Fotos não são salvas | Confira se `SUPABASE_SECRET_KEY` está correta e se existe o bucket privado `fotos` em **Storage** |
