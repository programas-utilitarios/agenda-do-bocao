import { getColor } from '../lib/palette'

interface Props {
  color: string
  /** largura em px; a altura acompanha */
  size?: number
  /** tamanho do fiozinho: 0 = sem fio */
  string?: 0 | 1 | 2
  className?: string
  title?: string
}

/** Balão em SVG: corpo, brilho branco, nó e fiozinho. */
export function Balloon({ color, size = 28, string = 1, className, title }: Props) {
  const c = getColor(color)
  const h = string === 0 ? 46 : string === 1 ? 56 : 68
  return (
    <svg
      className={className}
      width={size}
      height={(size * h) / 40}
      viewBox={`0 0 40 ${h}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable={false}
    >
      {string > 0 && (
        <path
          d={string === 1 ? 'M20 45c-3 3 3 5 0 8' : 'M20 45c-4 4 4 6 0 10s3 7 0 11'}
          fill="none"
          stroke="currentColor"
          strokeOpacity=".45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      )}
      <path d="M20 2C9.5 2 3 10 3 20c0 11 9 20 17 22.5C28 40 37 31 37 20 37 10 30.5 2 20 2z" fill={c.hex} />
      <path d="M17.2 42.2h5.6l-1.4 3.2h-2.8z" fill={c.dark} />
      <ellipse cx="12.8" cy="13" rx="3.4" ry="6" transform="rotate(28 12.8 13)" fill="#fff" opacity=".8" />
      <circle cx="15.5" cy="22" r="1.3" fill="#fff" opacity=".5" />
    </svg>
  )
}
