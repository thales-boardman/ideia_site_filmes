# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Persistência compartilhada

O site continua publicado como frontend estático no GitHub Pages. A API deste repositório roda no Web Service do Render e guarda o estado completo em uma única linha PostgreSQL; não há contas nem registros separados por pessoa. O `localStorage` permanece como cache local e cópia de contingência.

### Configuração no Render

1. Crie um serviço PostgreSQL no Render e associe a URL interna dele ao Web Service da API como `DATABASE_URL`.
2. No Web Service que aponta para este repositório, configure o comando de build como `npm ci` e o comando de inicialização como `npm run start:server`.
3. Configure estas variáveis no painel do Render:
   - `ADMIN_PASSWORD`: escolha uma senha nova e forte. A senha antiga estava embutida no JavaScript público e deve ser considerada exposta.
   - `SESSION_SECRET`: segredo aleatório com pelo menos 32 caracteres.
   - `DATABASE_URL`: URL interna fornecida pelo PostgreSQL do Render.
   - `ALLOWED_ORIGINS`: `https://thales-boardman.github.io`
4. Mantenha o workflow do GitHub Pages publicando o frontend. A API usa `https://ideia-site-filmes.onrender.com` por padrão; se o domínio do serviço mudar, configure `VITE_API_URL` no build do frontend.

Gere `SESSION_SECRET` localmente com `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` e cole o resultado diretamente no painel do Render.

Não coloque senhas, URLs de conexão ou segredos no repositório nem os envie pelo chat.

### Primeira sincronização

Depois que o banco e a API estiverem configurados, abra o site no dispositivo que contém os dados locais atuais, entre como Admin com a nova senha e confirme **Enviar dados para a nuvem**. A confirmação inicial envia o estado desse navegador para a linha compartilhada. Em seguida, entre como Admin nos outros dispositivos para carregar e sincronizar o mesmo perfil.

As alterações feitas como Admin são salvas automaticamente. Se a API estiver indisponível, o site informa que as alterações ficaram apenas neste dispositivo; elas não são anunciadas como sincronizadas. Memórias marcadas como privadas só são retornadas pela API após autenticação.

O payload completo, incluindo fotos atuais em formato Data URL, tem limite de 10 MB por envio. Para grandes coleções de fotos, será necessário movê-las para armazenamento de objetos.
