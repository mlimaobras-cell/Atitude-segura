# Segurança, LGPD e backup

## Quem vê o quê

| Dado | Autor | Responsável pela correção | Gestor da obra | Administrador da empresa | Colegas |
|---|---|---|---|---|---|
| Ato inseguro | sim | sim | sim | sim | não |
| Quem registrou | sim | não | sim, se identificado | sim, se identificado | não |
| Pessoa envolvida | se informou | não | sim | sim | não |
| Reconhecimento validado | sim | — | sim | sim | sim, na mesma empresa |
| Foto do reconhecimento | sim | — | sim | sim | só se liberada na validação |

O envolvido não aparece em indicadores nem em relatórios. O indicador por colaborador conta quem **registrou**, em ordem alfabética. Atenção: descrições e comentários são texto livre, e quem escreve pode citar nomes.

## Relatório para auditoria

Em **Relatórios > Relatório para auditoria**, a gestão escolhe obra, período e categoria, e pode ocultar nomes de pessoas, fotos, nomes de outras empresas e textos. Os três primeiros já vêm marcados.

- A primeira página declara o alcance, o que foi omitido e quantos registros de outras categorias ficaram de fora. O registro original e o histórico não mudam.
- Nomes cadastrados também são trocados dentro das descrições. Apelidos, nomes incompletos e outras pistas podem escapar: leia o arquivo antes de entregar.
- Ocultar dados pessoais protege as pessoas; não substitui a obrigação de apresentar informações exigidas por uma fiscalização.

## Anonimato

- O autor não é gravado no registro, no histórico, nas notificações nem no arquivo da foto. Uma regra do banco recusa qualquer tentativa de incluí-lo depois.
- Se um gestor registra anonimamente, ele também recebe o aviso; excluí-lo da lista o revelaria.
- A opção depende da configuração de cada empresa e começa desligada.

**Limites que devem ser conhecidos.** O anonimato vale dentro do aplicativo. Os provedores (Supabase e hospedagem) mantêm por tempo limitado registros técnicos de acesso, com horário e endereço de rede. Quem tem a senha desses painéis poderia tentar cruzar horários. Restrinja esse acesso a poucas pessoas. O texto e a foto também podem revelar quem escreveu.

## Outras proteções

- Ninguém altera o próprio nível de acesso; administrador de empresa não cria administrador geral nem mexe em outra empresa.
- Usuário desativado perde o acesso na hora, mesmo com o aplicativo aberto.
- Fotos em armazenamento privado, com links que expiram em 10 minutos.
- O aplicativo não guarda páginas nem dados de pessoas no aparelho para uso sem internet.
- Históricos não podem ser editados nem apagados.

## LGPD: o que ainda depende da empresa

O aplicativo traz aviso de privacidade no primeiro acesso, com registro da data de ciência. Antes do uso real, a empresa precisa:

1. Revisar o texto do aviso (`src/components/aviso-privacidade.tsx`) com o jurídico ou o encarregado de dados.
2. Definir a base legal e por quanto tempo guardar registros e fotos. O aplicativo **não apaga nada automaticamente**.
3. Informar o contato de privacidade em **Mais > Empresas**.
4. Combinar como atender pedidos de acesso, correção e eliminação. Hoje eles são atendidos manualmente.
5. Orientar a equipe a não fotografar rostos sem necessidade.

## Backup

- **Banco:** o plano Pro do Supabase faz backup diário. Para uma cópia própria: `npx supabase db dump --linked -f copia.sql` (estrutura) e `npx supabase db dump --linked --data-only -f dados.sql`.
- **Fotos:** o backup do banco **não inclui os arquivos** de fotos. Copie o bucket `fotos` periodicamente.
- Cópias contêm dados pessoais: guarde-as criptografadas e teste a restauração ao menos uma vez.
