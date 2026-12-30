# CNPJOTO Streaming

Interface de catálogo e reprodução para um acervo autorizado. O projeto usa o TMDB apenas para metadados e só apresenta fontes registradas pelo administrador.

## O que está pronto

- Catálogo, busca, páginas de detalhes e seleção de episódios em pt-BR.
- Player único para vídeo direto, embed de parceiro e torrent do próprio acervo.
- Indicação visível de idioma de áudio e legendas de cada fonte.
- Catálogo privado com confirmação explícita de direitos para cada título.
- Sem descoberta ou inclusão automática de fontes públicas.

## Configuração

1. Copie `backend/.env.example` para `backend/.env` e informe sua chave do TMDB em `TMDB_API_KEY`.
2. Copie `backend/config/authorized-streams.example.json` para `backend/config/authorized-streams.json`.
3. Cadastre somente URLs, embeds ou magnets para os quais sua organização possui os direitos de exibição. Cada entrada precisa de `rightsConfirmed: true`.
4. Em cada fonte, use `language: "pt-BR"` quando ela tiver áudio brasileiro; informe as legendas disponíveis em `subtitles`.

O catálogo é relido a cada consulta, portanto uma alteração no JSON não exige reiniciar o servidor. IDs repetidos de fonte não devem ser usados.

## Rodar localmente

```bash
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
npm start
```

O servidor publica a interface já compilada quando `frontend/dist` existe.

## Android (celular, emulador e Android TV)

O pacote Android fica em `frontend/android` e mantém a interface local no aparelho. As fontes de vídeo continuam as mesmas configuradas pela aplicação; para a API funcionar dentro do aplicativo, ela precisa saber o endereço HTTPS público do seu serviço no Render.

1. Em `frontend`, copie `.env.android.example` para `.env.android` e troque o valor pelo endereço do seu serviço Render (sem a barra final).
2. Caso o Render use a variável `CORS_ORIGIN`, inclua `http://localhost` entre as origens permitidas e faça o redeploy.
3. Instale o Android Studio com o SDK Android e defina um emulador ou conecte seu aparelho com depuração USB.
4. Execute `npm run android:debug`. O APK instalável ficará em `frontend/android/app/build/outputs/apk/debug/app-debug.apk`.

Para abrir o projeto no Android Studio, execute `npm run android:open`. O aplicativo é compatível com toque, teclado e controle remoto: a versão de TV aparece no launcher de Android TV e usa indicadores de foco visíveis.

## Formatos de fonte

- `file`: URL direta HTTPS/HTTP de MP4, WebM ou MOV com CORS habilitado pelo servidor de mídia.
- `embed`: URL HTTPS/HTTP do player de um parceiro autorizado que aceite incorporação.
- `torrent`: magnet cadastrado manualmente para obra que a organização tenha autorização para distribuir. O servidor não descobre nem complementa magnets.
