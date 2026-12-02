import { IconPlus } from './Icons'

interface Props {
  isToday: boolean
  dayLabel: string
  onCreate: () => void
  onLoadExamples?: () => void
}

export function EmptyState({ isToday, dayLabel, onCreate, onLoadExamples }: Props) {
  return (
    <div className="empty">
      {/* balão em traço fino: discreto, só para dar o tom */}
      <svg className="empty__art float" viewBox="0 0 64 104" width="56" height="91" aria-hidden="true">
        <path
          d="M32 4C17 4 8 15.5 8 30c0 16.5 13 30 24 33.5C43 60 56 46.5 56 30 56 15.5 47 4 32 4z"
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth="2"
        />
        <path d="M28.5 63.5h7l-2 4h-3z" fill="var(--accent)" />
        <path d="M32 67.5c-5 6 5 10 0 16s4 10 0 18" fill="none" stroke="var(--ink-faint)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M19 22c2-5 6-8 10-9" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <h2 className="empty__title">{isToday ? 'Nenhum agendamento hoje' : `Nada marcado para ${dayLabel}`}</h2>
      <p className="empty__text">
        {isToday ? 'O dia está livre. Toque em + para marcar o próximo cliente.' : 'Esse dia está livre para novos serviços.'}
      </p>
      <button type="button" className="btn btn--primary" onClick={onCreate}>
        <IconPlus size={18} />
        Novo agendamento
      </button>
      {onLoadExamples && (
        <button type="button" className="btn btn--link" onClick={onLoadExamples}>
          Ver com exemplos
        </button>
      )}
    </div>
  )
}
