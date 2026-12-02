export interface BalloonColor {
  id: string
  name: string
  /** cor do balão */
  hex: string
  /** tom mais escuro (nó do balão e detalhes) */
  dark: string
}

/** Ordem do arco-íris: cores vizinhas formam uma guirlanda. */
export const PALETTE: BalloonColor[] = [
  { id: 'rosa', name: 'Rosa chiclete', hex: '#F2509A', dark: '#B0185F' },
  { id: 'vermelho', name: 'Vermelho', hex: '#E53935', dark: '#A31A17' },
  { id: 'laranja', name: 'Laranja', hex: '#FB8C2E', dark: '#B4560A' },
  { id: 'pessego', name: 'Pêssego', hex: '#FFB59A', dark: '#B0573A' },
  { id: 'amarelo', name: 'Amarelo-banana', hex: '#FFD93B', dark: '#8F6E00' },
  { id: 'dourado', name: 'Dourado', hex: '#D4A72C', dark: '#7D5F0D' },
  { id: 'verde', name: 'Verde', hex: '#43B85C', dark: '#1F6E31' },
  { id: 'turquesa', name: 'Turquesa', hex: '#1CC6C1', dark: '#0B6F6C' },
  { id: 'azul', name: 'Azul', hex: '#2F80ED', dark: '#164F9E' },
  { id: 'roxo', name: 'Roxo', hex: '#8E44D6', dark: '#5B2192' },
  { id: 'lilas', name: 'Lilás', hex: '#C3A1F0', dark: '#6C45A3' },
  { id: 'preto', name: 'Preto', hex: '#34343F', dark: '#111118' },
]

export const DEFAULT_COLOR = 'rosa'

export function getColor(id: string | undefined): BalloonColor {
  return PALETTE.find((c) => c.id === id) ?? PALETTE[0]
}

/** Sugere a próxima cor da guirlanda, girando pela paleta. */
export function nextColorAfter(id: string | undefined): string {
  const i = PALETTE.findIndex((c) => c.id === id)
  return PALETTE[(i + 1) % PALETTE.length].id
}
