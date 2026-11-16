# GamerHub

Aplicativo Expo + React Native + TypeScript para organizar uma biblioteca de jogos.

## Estado atual

Nesta etapa, a autenticação usa o serviço temporário `devAuthService`, em [`src/services/auth/devAuth.ts`](./src/services/auth/devAuth.ts). As contas ficam somente em memória durante a execução do aplicativo. Isso permite testar cadastro, login, logout e validações sem simular persistência em banco.

O Supabase está isolado em [`src/services/supabase.ts`](./src/services/supabase.ts) e [`supabase/schema.sql`](./supabase/schema.sql) para uma etapa posterior. O fluxo atual não chama Auth, tabelas ou Storage do Supabase.

O catálogo local contém 100 jogos exportados por [`gamesCatalog.ts`](./src/services/catalog/gamesCatalog.ts), com capas referenciadas por Steam CDN e Wikimedia Commons. A biblioteca pessoal, loja, inventário e perfil são temporários em memória/AsyncStorage conforme a funcionalidade.

O Pix está deliberadamente indisponível até a criação de um backend com provedor e webhook. Compras locais ficam `pending`; nenhum QR Code fictício é exibido e nenhum produto entra no inventário sem confirmação real.

## Executar

```bash
npm start
```

Para a implementação futura, a interface em [`src/services/auth/types.ts`](./src/services/auth/types.ts) deve ser implementada por um serviço Supabase, sem alterar as telas ou o `AuthContext`.

## Funcionalidades

- Cadastro temporário com validação de e-mail, senha e confirmação.
- Indicadores de requisitos de senha e visualização/ocultação de senha.
- Login e logout temporários.
- Navegação inferior entre início, biblioteca, catálogo, estatísticas e perfil.
- Biblioteca local com AsyncStorage, busca, filtros, favoritos e exclusão.
- Perfil editável durante a sessão de desenvolvimento.
