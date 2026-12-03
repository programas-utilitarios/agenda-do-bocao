import type { Appointment, Status } from '../lib/types'
import { STATUSES, STATUS_LABEL, reminderLabel } from '../lib/types'
import { EVENT_SERVICE_URL, detectPlatform, googleCalendarUrl } from '../lib/phoneCalendar'
import { endInfo } from '../lib/schedule'
import { formatDuration, friendlyDay } from '../lib/dates'
import { getColor } from '../lib/palette'
import { telLink, whatsappLink } from '../lib/phone'
import { Balloon } from './Balloon'
import { StatusIcon } from './StatusPill'
import { IconBell, IconCalendarPlus, IconNote, IconPhone, IconPin, IconWhats } from './Icons'

interface Props {
  appt: Appointment
  today: string
  onStatus: (a: Appointment, s: Status) => void
  onAddToCalendar: (a: Appointment) => void
}

export function AppointmentDetail({ appt, today, onStatus, onAddToCalendar }: Props) {
  const end = endInfo(appt)
  const reminders = appt.reminders ?? []
  const active = appt.status !== 'cancelado' && appt.status !== 'concluido'
  const platform = detectPlatform()
  const wa = appt.phone ? whatsappLink(appt.phone) : null
  const color = getColor(appt.balloonColor)

  return (
    <div className="detail" style={{ '--c': color.hex } as React.CSSProperties}>
      <div className="detail__hero">
        <Balloon color={appt.balloonColor} size={30} string={0} className="detail__balloon" />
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

      <section className="remind" aria-labelledby="remind-title">
        <h3 id="remind-title" className="remind__title">
          <IconBell size={18} />
          Lembretes
        </h3>
        {!active ? (
          <p className="hint">Agendamento {appt.status === 'cancelado' ? 'cancelado' : 'concluído'}: sem lembretes.</p>
        ) : reminders.length === 0 ? (
          <p className="hint">Nenhum lembrete escolhido. Toque em “Editar” para escolher quando avisar.</p>
        ) : (
          <>
            <ul className="remind__list">
              {reminders.map((m) => (
                <li key={m}>{reminderLabel(m)}</li>
              ))}
            </ul>
            <button type="button" className="btn btn--primary btn--block" onClick={() => onAddToCalendar(appt)}>
              <IconCalendarPlus />
              {platform === 'ios' ? 'Adicionar ao Calendário do iPhone' : 'Adicionar ao calendário do celular'}
            </button>
            {platform === 'android' && (
              <a className="btn btn--ghost btn--block" href={googleCalendarUrl(appt)} target="_blank" rel="noopener noreferrer">
                Usar o Google Agenda
              </a>
            )}
            <p className="hint">
              {platform === 'ios'
                ? EVENT_SERVICE_URL
                  ? 'Abre direto a tela do Calendário: toque em “Adicionar ao Calendário” e depois em “OK”. O iPhone avisa nos horários escolhidos, mesmo com a agenda fechada.'
                  : 'No menu que abrir, escolha “Calendário”. Se não aparecer, toque em “Salvar em Arquivos”, abra o app Arquivos e toque no arquivo → Adicionar. O iPhone avisa nos horários escolhidos, mesmo com a agenda fechada.'
                : platform === 'android'
                  ? 'O primeiro botão manda o evento com os lembretes para o app de calendário (ex.: Agenda Samsung). No Google Agenda, o aviso segue o padrão dele (Configurações → Notificações).'
                  : 'Salva o evento com os lembretes para abrir no calendário.'}{' '}
              Se mudar o horário, adicione de novo.
            </p>
          </>
        )}
      </section>
    </div>
  )
}
