# 🎈 Agenda do Bocão

Agenda simples de clientes para artista de balões. Funciona no celular, instala na tela inicial e abre mesmo sem internet. Os dados ficam só no aparelho (sem login, sem servidor).

## Como rodar no computador

Precisa do [Node.js](https://nodejs.org) 20 ou mais novo.

```bash
npm install
npm run dev        # abre em http://localhost:5173
```

Outros comandos:

```bash
npm test           # testes (horários, meia-noite, .ics, importação)
npm run lint       # confere o código
npm run build      # gera a versão final na pasta dist/
npm run preview    # testa a versão final (com modo offline) em http://localhost:4173
npm run icons      # regera os ícones PNG a partir de public/icone-bocao.png (logo)
```

## Endereço do app

**https://bocao-artes-com-baloes.pages.dev/**

Fica no Cloudflare Pages, na conta Cloudflare do Bocão (projeto `bocao-artes-com-baloes`).
Para publicar uma nova versão (precisa de `npx wrangler login` uma vez, entrando na conta do Bocão):

```bash
npm run deploy     # gera dist/ e envia para o Cloudflare Pages
```

O celular recebe a atualização sozinho na próxima vez que o app for aberto com internet.

**Endereço antigo:** https://programas-utilitarios.github.io/agenda-do-bocao/ (GitHub Pages) não tem mais o app.
Mostra só um aviso com o link novo (pasta `aviso-endereco-antigo/`). Os agendamentos ficam guardados no
celular, presos ao endereço do site. Se um aparelho ainda tiver agendamentos do endereço antigo, o aviso
mostra um botão **Salvar backup**. Depois é só tocar em **Restaurar backup** na agenda nova. O `sw.js` do
aviso desliga o modo offline do app antigo instalado, sem apagar os agendamentos do aparelho.
Para republicar o aviso: `npm run aviso:deploy`.

## Outras formas de publicar (grátis)

O app é só um site estático: publique a pasta `dist/` gerada por `npm run build`.

**Netlify**
1. Crie uma conta em netlify.com e escolha “Add new site”.
2. Ligue ao repositório do GitHub **ou** arraste a pasta `dist/` para a página “Deploy manually”.
3. Se ligar ao GitHub: comando de build `npm run build`, pasta de publicação `dist`.

**GitHub Pages**
1. Suba o projeto para um repositório no GitHub.
2. Rode `npm run build` e publique o conteúdo de `dist/` na branch `gh-pages`
   (por exemplo com `npx gh-pages -d dist`).
3. Em Settings → Pages, escolha a branch `gh-pages`.

O app usa caminhos relativos, então funciona tanto na raiz do domínio quanto em subpasta (`usuario.github.io/agenda-do-bocao/`). Precisa de **HTTPS** para instalar — Netlify e GitHub Pages já dão.

## Como instalar no celular

- **Android (Chrome):** abra o endereço do site → menu ⋮ → **Instalar app** (ou “Adicionar à tela inicial”).
- **iPhone (Safari):** abra o endereço → botão **Compartilhar** → **Adicionar à Tela de Início**.

Depois de aberto uma vez, funciona offline.

## Lembretes (notificações no celular)

O app não tem servidor, então quem avisa é o **calendário do próprio celular** — funciona com a agenda fechada e sem internet.

1. No agendamento, em **Lembrar no celular**, marque quando avisar (1 dia antes, 3 h, 2 h, 1 h, 30 min, na hora — pode marcar vários). O app lembra a última escolha.
2. Depois de salvar, toque em **Lembrar no celular** (no aviso que aparece) ou em **Adicionar ao calendário** na tela do agendamento.
   - **iPhone:** abre direto a tela **Adicionar ao Calendário** (com os avisos escolhidos) → **OK** volta para a agenda.
     Isso usa um pequeno serviço grátis no Cloudflare (pasta `worker/`), porque o iPhone só oferece
     "Adicionar ao Calendário" para eventos vindos de um endereço da internet. O serviço só devolve o
     evento montado pelo app; não guarda nada. Endereço configurado em `.env.production`.
     Para republicar o serviço: `npx wrangler login` (conta do Bocão) e depois `npm run worker:deploy`.
   - **Android:** escolha o app de calendário (ex.: Agenda Samsung), que importa o evento com os avisos. O **Google Agenda** não aceita avisos vindos de fora: pelo botão *Usar o Google Agenda* o evento entra com os avisos padrão dele (*Configurações → Notificações*).
3. Se mudar o horário, adicione de novo.

## Backup (importante!)

Os agendamentos ficam guardados no navegador do celular. Na aba **Backup**:
- **Salvar backup** baixa um arquivo `.json` com tudo. Guarde no Drive/WhatsApp.
- **Restaurar backup** junta o arquivo com o que já existe, sem duplicar (usa o ID de cada agendamento).
- **Exportar para outro calendário** gera um `.ics` (Google Agenda, calendário do iPhone etc.).
- **Importar .ics** lê eventos de outro calendário; importar o mesmo arquivo de novo não duplica.

## Estrutura

```
src/
  lib/            lógica sem tela (testada)
    dates.ts      datas locais "YYYY-MM-DD" e horas "HH:mm", fuso America/Sao_Paulo
    schedule.ts   sobreposição, lista do dia, meia-noite, próximo, busca
    ics.ts        exportar/importar .ics
    backup.ts     backup JSON      merge.ts  junção sem duplicar
    palette.ts    as 12 cores de balão
    storage.ts    localStorage     seed.ts   exemplos
  components/     telas e peças (cartão, semana, mês, formulário…)
  styles/
    tokens.css    TODOS os tokens de design (cores, fontes, raios, sombras)
    app.css       estilos
public/logo-bocao.webp  logo do topo · public/icone-bocao.png  base dos ícones
```
