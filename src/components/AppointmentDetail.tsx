import type { Appointment, Status } from '../lib/types'
import { ART_LABEL, STATUSES, STATUS_LABEL } from '../lib/types'
import { endInfo } from '../lib/schedule'
import { formatDuration, friendlyDay } from '../lib/dates'
import { getColor } from '../lib/palette'
import { telLink, whatsappLink } from '../lib/phone'
import { Balloon } from './Balloon'
import { StatusIcon } from './StatusPill'
import { IconNote, IconPhone, IconPin, IconSparkle, IconWhats } from './Icons'

interface Props {
  appt: Appointment
  today: string
  onStatus: (a: Appointment, s: Status) => void
}

export function AppointmentDetail({ appt, today, onStatus }: Props) {
  const end = endInfo(appt)
  const wa = appt.phone ? whatsappLink(appt.phone) : null
  const color = getColor(appt.balloonColor)

  return (
    <div className="detail" style={{ '--c': color.hex } as React.CSSProperties}>
      <div className="detail__hero">
        <Balloon color={appt.balloonColor} size={56} string={2} className="detail__balloon" />
        <div>
          <p className="detail__day">{friendlyDay(appt.date, today)}</p>
          <p className="detail__time">
            {appt.startTime} <span aria-hidden="true">–</span>
            <span className="sr-only"> até </span> {end.time}
            {end.daysLater > 0 && <span className="detail__next"> (dia seguinte)</span>}
          </p>
          <p className="detail__dur">{formatDuration(appt.durationMin)} · balão {color.name.toLowerCase()}</p>
        </div>
      </div>

      <fieldset className="field">
        <legend className="label">Situação</legend>
        <div className="chips" role="radiogroup" aria-label="Situação">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={appt.status === s}
              className={`chip chip--status chip--${s}${appt.status === s ? ' is-on' : ''}`}
              onClick={() => onStatus(appt, s)}
            >
              <StatusIcon status={s} />
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </fieldset>

      <ul className="facts">
        {appt.artType && (
          <li>
            <IconSparkle />
            <span>{ART_LABEL[appt.artType]}</span>
          </li>
        )}
        {appt.location && (
          <li>
            <IconPin />
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(appt.location)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {appt.location}
            </a>
          </li>
        )}
        {appt.phone && (
          <li>
            <IconPhone />
            <span>{appt.phone}</span>
          </li>
        )}
        {appt.notes && (
          <li>
            <IconNote />
            <span className="facts__notes">{appt.notes}</span>
          </li>
        )}
      </ul>

      {appt.phone && (
        <div className="row-2">
          {wa && (
            <a className="btn btn--whats btn--block" href={wa} target="_blank" rel="noopener noreferrer">
              <IconWhats />
              WhatsApp
            </a>
          )}
          <a className="btn btn--ghost btn--block" href={telLink(appt.phone)}>
            <IconPhone />
            Ligar
          </a>
        </div>
      )}
    </div>
  )
}
