import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Ícones gerados a partir da logo do Bocão (fundo branco).
// Para trocar a logo: substitua public/logo-bocao.png (de preferência 1024×1024) e rode `npm run icons`.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: {
      ...minimal2023Preset.transparent,
      padding: 0.04,
      resizeOptions: { background: '#FFFFFF', kernel: 'lanczos3' },
    },
    // maskable: o Android recorta em círculo/forma; margem maior para não cortar o texto
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0.2,
      resizeOptions: { background: '#FFFFFF', kernel: 'lanczos3' },
    },
    apple: {
      ...minimal2023Preset.apple,
      padding: 0.06,
      resizeOptions: { background: '#FFFFFF', kernel: 'lanczos3' },
    },
  },
  images: ['public/logo-bocao.png'],
})
