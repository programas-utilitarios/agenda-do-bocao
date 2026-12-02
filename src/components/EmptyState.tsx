import { Balloon } from './Balloon'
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
      <div className="empty__art" aria-hidden="true">
        <Balloon color="turquesa" size={46} string={2} className="float float--2" />
        <Balloon color="rosa" size={64} string={2} className="float float--1" />
        <Balloon color="amarelo" size={42} string={2} className="float float--3" />
      </div>
      <h2 className="empty__title">{isToday ? 'Dia livre por aqui!' : `Nada marcado para ${dayLabel}`}</h2>
      <p className="empty__text">
        {isToday ? 'Nenhum balão para encher hoje. Que tal marcar o próximo cliente?' : 'Esse dia está livre para novas festas.'}
      </p>
      <button type="button" className="btn btn--primary" onClick={onCreate}>
        <IconPlus />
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
