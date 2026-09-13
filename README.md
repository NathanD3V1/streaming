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

## Formatos de fonte

- `file`: URL direta HTTPS/HTTP de MP4, WebM ou MOV com CORS habilitado pelo servidor de mídia.
- `embed`: URL HTTPS/HTTP do player de um parceiro autorizado que aceite incorporação.
- `torrent`: magnet cadastrado manualmente para obra que a organização tenha autorização para distribuir. O servidor não descobre nem complementa magnets.
