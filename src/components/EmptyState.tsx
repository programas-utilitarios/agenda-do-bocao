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
        <Balloon color="azul" size={40} string={2} className="float float--2" />
        <Balloon color="rosa" size={52} string={2} className="float float--1" />
        <Balloon color="amarelo" size={38} string={2} className="float float--3" />
      </div>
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
