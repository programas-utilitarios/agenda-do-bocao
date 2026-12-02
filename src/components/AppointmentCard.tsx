import type { Appointment } from '../lib/types'
import { ART_LABEL } from '../lib/types'
import { getColor } from '../lib/palette'
import { endInfo } from '../lib/schedule'
import { formatDuration } from '../lib/dates'
import { Balloon } from './Balloon'
import { StatusPill } from './StatusPill'
import { IconCheck, IconPin } from './Icons'

interface Props {
  appt: Appointment
  continued?: boolean
  isNext?: boolean
  /** texto acima do horário, ex.: "sexta, 05/12" na busca */
  dateLabel?: string
  index?: number
  onOpen: (a: Appointment) => void
  onToggleDone?: (a: Appointment) => void
}

export function AppointmentCard({ appt, continued, isNext, dateLabel, index = 0, onOpen, onToggleDone }: Props) {
  const color = getColor(appt.balloonColor)
  const end = endInfo(appt)
  const done = appt.status === 'concluido'
  const cancelled = appt.status === 'cancelado'

  return (
    <li
      className={`card${isNext ? ' card--next' : ''}${done ? ' card--done' : ''}${cancelled ? ' card--cancelled' : ''}`}
      style={{ '--c': color.hex, '--c-dark': color.dark, '--i': index } as React.CSSProperties}
    >
      {isNext && <span className="card__flag">Próximo</span>}
      <button type="button" className="card__main" onClick={() => onOpen(appt)}>
        <span className="card__balloon">
          <Balloon color={appt.balloonColor} size={30} string={2} />
        </span>
        <span className="card__time">
          {dateLabel && <span className="card__date">{dateLabel}</span>}
          <span className="card__start">{continued ? 'até' : appt.startTime}</span>
          <span className="sr-only">{continued ? '' : ` até `}</span>
          <span className="card__end">
            {continued ? (
              <strong>{end.time}</strong>
            ) : (
              <>
                {end.time}
                {end.daysLater > 0 && (
                  <span className="card__plus" title="termina no dia seguinte">
                    +1<span className="sr-only"> dia</span>
                  </span>
                )}
                <span className="sr-only">, {formatDuration(appt.durationMin)}</span>
              </>
            )}
          </span>
        </span>
        <span className="card__info">
          <span className="card__name">{appt.clientName}</span>
          {(continued || appt.artType) && (
            <span className="card__meta">
              {continued ? `Começou ontem às ${appt.startTime}` : appt.artType && ART_LABEL[appt.artType]}
            </span>
          )}
          {appt.location && (
            <span className="card__loc">
              <IconPin size={14} />
              <span>{appt.location}</span>
            </span>
          )}
          <StatusPill status={appt.status} />
        </span>
      </button>
      {onToggleDone && !cancelled && (
        <button
          type="button"
          className={`card__done${done ? ' is-on' : ''}`}
          aria-pressed={done}
          aria-label={done ? `Desmarcar concluído: ${appt.clientName}` : `Marcar como concluído: ${appt.clientName}`}
          title={done ? 'Desmarcar concluído' : 'Marcar como concluído'}
          onClick={() => onToggleDone(appt)}
        >
          <IconCheck size={22} />
        </button>
      )}
    </li>
  )
}
