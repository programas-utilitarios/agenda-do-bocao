import type { Appointment } from '../lib/types'
import { addDays, formatDDMM, monthName, weekDates, weekdayName, weekdayShort } from '../lib/dates'
import { entriesForDay } from '../lib/schedule'
import { Balloon } from './Balloon'
import { IconLeft, IconRight } from './Icons'

interface Props {
  selected: string
  today: string
  appointments: Appointment[]
  onSelect: (date: string) => void
}

const MAX_BALLOONS = 3

export function WeekStrip({ selected, today, appointments, onSelect }: Props) {
  const days = weekDates(selected)
  const first = days[0]
  const last = days[6]
  const sameMonth = first.slice(5, 7) === last.slice(5, 7)
  const label = sameMonth
    ? `${Number(first.slice(8))}–${Number(last.slice(8))} de ${monthName(Number(last.slice(5, 7)))}`
    : `${formatDDMM(first)} – ${formatDDMM(last)}`

  return (
    <section className="week" aria-label="Semana">
      <div className="week__bar">
        <button type="button" className="icon-btn" onClick={() => onSelect(addDays(selected, -7))} aria-label="Semana anterior">
          <IconLeft />
        </button>
        <span className="week__label">{label}</span>
        <button type="button" className="icon-btn" onClick={() => onSelect(addDays(selected, 7))} aria-label="Próxima semana">
          <IconRight />
        </button>
      </div>
      <ol className="week__days">
        {days.map((d) => {
          const active = entriesForDay(appointments, d)
            .filter((e) => !e.continued && e.appt.status !== 'cancelado')
            .map((e) => e.appt)
          const isToday = d === today
          const isSel = d === selected
          const extra = active.length - MAX_BALLOONS
          return (
            <li key={d}>
              <button
                type="button"
                className={`day${isSel ? ' is-selected' : ''}${isToday ? ' is-today' : ''}`}
                aria-pressed={isSel}
                aria-label={`${weekdayName(d)}, ${formatDDMM(d)}${isToday ? ' (hoje)' : ''}: ${
                  active.length === 0 ? 'nenhum agendamento' : active.length === 1 ? '1 agendamento' : `${active.length} agendamentos`
                }`}
                onClick={() => onSelect(d)}
              >
                <span className="day__wd">{weekdayShort(d)}</span>
                <span className="day__num">
                  {isToday && (
                    <svg className="day__today" viewBox="0 0 40 46" aria-hidden="true">
                      <path d="M20 2C9.5 2 3 10 3 20c0 11 9 20 17 22.5C28 40 37 31 37 20 37 10 30.5 2 20 2z" />
                      <path d="M17.2 42.2h5.6l-1.4 3.2h-2.8z" />
                    </svg>
                  )}
                  <span>{Number(d.slice(8))}</span>
                </span>
                <span className="day__balloons" aria-hidden="true">
                  {active.slice(0, MAX_BALLOONS).map((a) => (
                    <Balloon key={a.id} color={a.balloonColor} size={11} string={1} />
                  ))}
                  {extra > 0 && <span className="day__more">+{extra}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
