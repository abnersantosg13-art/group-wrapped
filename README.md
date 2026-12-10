# Group Wrapped ✦

Uma retrospectiva de conversas em grupo do Instagram, com cards animados e estatísticas.

## Como executar

1. Baixe ou clone este repositório.
2. Abra `index.html` no navegador.
3. Selecione o arquivo `message_1.json` exportado pelo Instagram.

Não precisa instalar dependências nem configurar servidor.

## Como exportar a conversa do Instagram

No Instagram, procure a Central de Contas e a opção de baixar suas informações. Escolha mensagens e, se possível, o formato JSON. Depois de baixar e extrair o arquivo, abra a pasta da conversa e selecione `message_1.json`.

Os nomes das opções podem mudar conforme a versão do Instagram.

## Privacidade

O processamento acontece no navegador. O projeto não envia o arquivo para um servidor e não solicita senha do Instagram.

## Limitações da primeira versão

- A primeira versão lê arquivos JSON com uma lista `messages`.
- Conversas divididas em vários arquivos podem ser importadas uma por vez.
- Algumas mensagens sem texto (fotos, áudios, stickers) não entram nas estatísticas de palavras e emojis.

## Publicar no GitHub Pages

1. Crie um repositório chamado `group-wrapped`.
2. Envie `index.html`, `style.css`, `app.js` e `README.md` para a raiz.
3. Abra **Settings → Pages**.
4. Em **Build and deployment**, escolha **Deploy from a branch**.
5. Selecione a branch `main` e a pasta `/ (root)`, depois salve.

Depois que o GitHub publicar, ele mostrará o endereço do site nessa mesma página.
