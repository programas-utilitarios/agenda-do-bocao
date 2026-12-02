import { useMemo, useState } from 'react'
import type { Appointment } from '../lib/types'
import { searchByName } from '../lib/schedule'
import { friendlyDay } from '../lib/dates'
import { AppointmentCard } from './AppointmentCard'
import { IconSearch } from './Icons'

interface Props {
  appointments: Appointment[]
  today: string
  onOpen: (a: Appointment) => void
}

export function SearchView({ appointments, today, onOpen }: Props) {
  const [q, setQ] = useState('')
  const results = useMemo(() => searchByName(appointments, q), [appointments, q])
  const upcoming = results
    .filter((a) => a.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))
  const past = results.filter((a) => a.date < today)

  return (
    <section className="search" aria-label="Buscar cliente">
      <h1 className="page-title">Buscar cliente</h1>
      <div className="search__box">
        <IconSearch />
        <label htmlFor="busca" className="sr-only">Nome do cliente</label>
        <input
          id="busca"
          className="input search__input"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Digite o nome…"
          autoComplete="off"
          enterKeyHint="search"
          autoFocus
        />
      </div>
      <p className="hint" role="status">
        {q.trim() === ''
          ? 'Procure pelo nome para ver todos os agendamentos daquele cliente.'
          : results.length === 0
            ? `Ninguém com “${q.trim()}” na agenda.`
            : results.length === 1
              ? '1 agendamento encontrado'
              : `${results.length} agendamentos encontrados`}
      </p>
      {upcoming.length > 0 && (
        <>
          <h2 className="section-title">Próximos</h2>
          <ul className="list">
            {upcoming.map((a, i) => (
              <AppointmentCard key={a.id} appt={a} index={i} dateLabel={friendlyDay(a.date, today)} onOpen={onOpen} />
            ))}
          </ul>
        </>
      )}
      {past.length > 0 && (
        <>
          <h2 className="section-title">Anteriores</h2>
          <ul className="list">
            {past.map((a, i) => (
              <AppointmentCard key={a.id} appt={a} index={i} dateLabel={friendlyDay(a.date, today)} onOpen={onOpen} />
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
