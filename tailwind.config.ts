import type { Config } from 'tailwindcss'

// Os valores de cada tema estão em src/index.css
const color = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fundo: color('fundo'),
        cartao: color('cartao'),
        apagado: color('apagado'),
        borda: color('borda'),
        sobre: color('sobre'),
        tinta: { DEFAULT: color('tinta'), fraca: color('tinta-fraca') },
        destaque: { DEFAULT: color('destaque'), forte: color('destaque-forte') },
        tomate: { DEFAULT: color('tomate'), escuro: color('tomate-escuro'), fundo: color('tomate-fundo') },
        ambar: { DEFAULT: color('ambar'), escuro: color('ambar-escuro') },
        ceu: { DEFAULT: color('ceu'), escuro: color('ceu-escuro') },
        folha: { DEFAULT: color('folha'), escuro: color('folha-escuro') },
        painel: {
          DEFAULT: color('painel'),
          descanso: color('painel-descanso'),
          texto: color('painel-texto'),
          fraco: color('painel-fraco'),
          traco: color('painel-traco'),
          foco: color('painel-foco'),
          pausa: color('painel-pausa'),
        },
      },
    },
  },
  plugins: [],
} satisfies Config
