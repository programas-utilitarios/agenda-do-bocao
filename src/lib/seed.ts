import type { Appointment, ArtType, Status } from './types'
import { addDays } from './dates'

export const SEED_PREFIX = 'exemplo-'

type Row = [dayOffset: number, time: string, dur: number, name: string, color: string, art?: ArtType, status?: Status, extra?: Partial<Appointment>]

const ROWS: Row[] = [
  [0, '08:30', 60, 'Mariana Souza', 'rosa', 'buque', 'concluido', { phone: '(11) 98888-1234' }],
  [0, '10:00', 120, 'Escola Pequeno Príncipe', 'amarelo', 'arco', 'confirmado', { location: 'Rua das Flores, 120 — Vila Mariana' }],
  [0, '11:30', 60, 'Seu Antônio', 'verde', 'escultura', 'pendente', { notes: 'Escultura de cachorrinho para o neto' }],
  [0, '15:00', 180, 'Aniversário da Helena', 'lilas', 'decoracao', 'confirmado', { location: 'Buffet Alegria', phone: '(11) 97777-4321', notes: 'Tema: unicórnio. Tons pastel + dourado' }],
  [0, '22:30', 120, 'Casamento Paula & Rafa', 'dourado', 'decoracao', 'confirmado', { location: 'Espaço Jardim' }],
  [1, '09:00', 90, 'Loja Doce Mel', 'laranja', 'arco', 'pendente'],
  [1, '14:00', 60, 'Júlia Andrade', 'turquesa', 'buque', 'confirmado'],
  [2, '16:00', 240, 'Chá revelação Bia', 'azul', 'decoracao', 'pendente', { notes: 'Azul e rosa, painel com nuvens' }],
  [3, '10:30', 60, 'Clínica Sorriso', 'vermelho', 'escultura', 'cancelado'],
  [4, '13:00', 120, 'Festa do Davi', 'roxo', 'decoracao', 'confirmado'],
  [4, '14:00', 60, 'Padaria Pão Quente', 'pessego', 'arco', 'pendente'],
  [-1, '18:00', 60, 'Ana Clara', 'rosa', 'buque', 'concluido'],
  [-3, '09:00', 120, 'Formatura ETEC', 'preto', 'arco', 'concluido'],
  [8, '11:00', 90, 'Mercado Bom Preço', 'verde', 'arco', 'pendente'],
  [12, '15:00', 180, 'Bodas de Ouro Silva', 'dourado', 'decoracao', 'confirmado'],
  [17, '10:00', 60, 'Lucas Pereira', 'azul', 'escultura', 'pendente'],
]

export function buildSeed(today: string): Appointment[] {
  const now = new Date().toISOString()
  return ROWS.map(([off, time, dur, name, color, art, status, extra], i) => ({
    id: `${SEED_PREFIX}${i + 1}`,
    clientName: name,
    date: addDays(today, off),
    startTime: time,
    durationMin: dur,
    status: status ?? 'pendente',
    balloonColor: color,
    artType: art,
    ...extra,
    createdAt: now,
    updatedAt: now,
  }))
}
