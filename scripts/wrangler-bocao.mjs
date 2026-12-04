// Roda o wrangler (Cloudflare) sempre na conta do Bocão.
// Uso: node scripts/wrangler-bocao.mjs <argumentos do wrangler>
// Ex.: `npm run deploy` (app) e `npm run worker:deploy` (serviço de eventos).
// Precisa de `npx wrangler login` uma vez, entrando na conta do Bocão.
//
// Ignora uma CLOUDFLARE_API_TOKEN que esteja no ambiente: neste computador ela é
// de outra conta e faria o wrangler pular o login do Bocão.
import { spawnSync } from 'node:child_process'

const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: '44e8a26b1b2db4586a9c429e6a102ebf' }
delete env.CLOUDFLARE_API_TOKEN

const r = spawnSync('npx', ['wrangler@4', ...process.argv.slice(2)], { stdio: 'inherit', env, shell: true })
process.exit(r.status ?? 1)
