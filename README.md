# Kanban

App de quadros Kanban para computador e celular (PWA): https://felipewind.github.io/kanban/

- Vários quadros, cada um com suas colunas. Todo quadro novo começa com Backlog, Fazendo e Pronto.
- Com login do Google, os dados ficam no Firestore. Só o e-mail liberado em `firestore.rules` lê e grava.
- Sem acesso, o app funciona no modo offline e guarda tudo só no navegador.

## Rodar no computador

```sh
npm install
npm run dev
```

Abra http://localhost:5173/kanban/. `npm test` roda os testes e `npm run build` gera a versão final em `dist`.

## Configurar o Firebase

1. Crie um projeto em https://console.firebase.google.com e registre um app web (`</>`). Copie os valores de
   `firebaseConfig` para `src/firebaseConfig.ts`. Eles não são secretos.
2. Em **Authentication > Sign-in method**, ative o **Google**.
3. Em **Authentication > Settings > Authorized domains**, adicione `felipewind.github.io`.
4. Em **Databases & Storage > Firestore**, crie o banco no modo de produção. Na aba **Rules**, cole o conteúdo de
   `firestore.rules`, troque `SEU_EMAIL@gmail.com` pelo seu e-mail e publique.

## Publicar

Em **Settings > Pages** do repositório, escolha **GitHub Actions** como fonte (só uma vez). Depois disso, cada push na
`main` testa e publica o app.

## Instalar no celular

Abra o endereço do app. No Android (Chrome), use o menu **Instalar app**. No iPhone (Safari), use
**Compartilhar > Adicionar à Tela de Início**.
