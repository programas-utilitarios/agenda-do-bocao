import { useState } from 'react'
import type { Appointment } from '../lib/types'
import { addMonths, formatDDMM, monthGrid, monthName, weekdayName } from '../lib/dates'
import { getColor } from '../lib/palette'
import { IconLeft, IconRight } from './Icons'

interface Props {
  selected: string
  today: string
  appointments: Appointment[]
  onPick: (date: string) => void
}

const HEAD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const MAX_DOTS = 4

export function MonthView({ selected, today, appointments, onPick }: Props) {
  const [ym, setYm] = useState<[number, number]>(() => [Number(selected.slice(0, 4)), Number(selected.slice(5, 7))])
  const [year, month] = ym
  const weeks = monthGrid(year, month)

  const byDate = new Map<string, Appointment[]>()
  for (const a of appointments) {
    if (a.status === 'cancelado') continue
    const list = byDate.get(a.date)
    if (list) list.push(a)
    else byDate.set(a.date, [a])
  }
  for (const l of byDate.values()) l.sort((a, b) => a.startTime.localeCompare(b.startTime))

  const total = [...byDate.entries()]
    .filter(([d]) => Number(d.slice(0, 4)) === year && Number(d.slice(5, 7)) === month)
    .reduce((n, [, l]) => n + l.length, 0)

  return (
    <section className="month" aria-label="Mês">
      <div className="month__bar">
        <button type="button" className="icon-btn" onClick={() => setYm(addMonths(year, month, -1))} aria-label="Mês anterior">
          <IconLeft />
        </button>
        <h2 className="month__title">
          {monthName(month)} <span>{year}</span>
        </h2>
        <button type="button" className="icon-btn" onClick={() => setYm(addMonths(year, month, 1))} aria-label="Próximo mês">
          <IconRight />
        </button>
      </div>
      <p className="month__sum">
        {total === 0 ? 'Nenhum agendamento neste mês.' : total === 1 ? '1 agendamento neste mês' : `${total} agendamentos neste mês`}
      </p>
      <div className="month__grid" role="grid">
        <div role="row" className="month__row month__row--head">
          {HEAD.map((h, i) => (
            <span role="columnheader" key={i} className="month__wd">{h}</span>
          ))}
        </div>
        {weeks.map((w) => (
          <div role="row" className="month__row" key={w[0]}>
            {w.map((d) => {
              const list = byDate.get(d) ?? []
              const out = Number(d.slice(5, 7)) !== month
              const isToday = d === today
              return (
                <span role="gridcell" key={d}>
                  <button
                    type="button"
                    className={`mday${out ? ' is-out' : ''}${isToday ? ' is-today' : ''}${d === selected ? ' is-selected' : ''}`}
                    onClick={() => onPick(d)}
                    aria-label={`${weekdayName(d)}, ${formatDDMM(d)}${isToday ? ' (hoje)' : ''}: ${
                      list.length === 0 ? 'livre' : list.length === 1 ? '1 agendamento' : `${list.length} agendamentos`
                    }`}
                  >
                    <span className="mday__num">{Number(d.slice(8))}</span>
                    <span className="mday__dots" aria-hidden="true">
                      {list.slice(0, MAX_DOTS).map((a) => (
                        <i key={a.id} style={{ background: getColor(a.balloonColor).hex }} />
                      ))}
                    </span>
                  </button>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <p className="hint">Toque em um dia para ver a lista.</p>
    </section>
  )
}
