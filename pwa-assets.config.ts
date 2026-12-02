import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Ícones PNG do app gerados a partir da logo do Bocão (public/icone-bocao.png, 1024×1024, fundo branco).
// Para trocar: substitua esse arquivo e rode `npm run icons`.
const white = { background: '#FFFFFF', kernel: 'lanczos3' as const }

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0, resizeOptions: white },
    // o Android recorta o ícone em círculo/forma: margem extra para não cortar a logo
    maskable: { ...minimal2023Preset.maskable, padding: 0.14, resizeOptions: white },
    apple: { ...minimal2023Preset.apple, padding: 0.02, resizeOptions: white },
  },
  images: ['public/icone-bocao.png'],
})
