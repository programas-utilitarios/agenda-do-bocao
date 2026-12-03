import { useId, useMemo, useRef, useState, type FormEvent } from 'react'
import type { Appointment, Status } from '../lib/types'
import { REMINDER_OPTIONS, STATUSES, STATUS_LABEL, normalizeReminders, reminderLabel } from '../lib/types'
import { PALETTE } from '../lib/palette'
import { MIN_PER_DAY, formatDuration, friendlyDay, minToTime, timeToMin } from '../lib/dates'
import { endInfo, findConflicts } from '../lib/schedule'
import { whatsappLink } from '../lib/phone'
import { Balloon } from './Balloon'
import { StatusIcon } from './StatusPill'
import { IconChevronDown, IconWarn, IconWhats } from './Icons'

export type Draft = Omit<Appointment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }

interface Props {
  initial: Draft
  today: string
  all: Appointment[]
  clientNames: string[]
  onSave: (d: Draft) => void
  formId: string
}

const QUICK_DURATIONS = [30, 60, 90, 120, 180, 240]
const TIME_SLOTS = Array.from({ length: 96 }, (_, i) => minToTime(i * 15))

function slotsWith(value: string): string[] {
  return TIME_SLOTS.includes(value) ? TIME_SLOTS : [...TIME_SLOTS, value].sort()
}

export function AppointmentForm({ initial, today, all, clientNames, onSave, formId }: Props) {
  const [d, setD] = useState<Draft>(initial)
  const [more, setMore] = useState(
    Boolean(initial.location || initial.phone || initial.notes),
  )
  const [nameError, setNameError] = useState(false)
  const nameRef = useRef<HTMLInputElement>(null)
  const uid = useId()

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }))

  const reminders = d.reminders ?? []
  function toggleReminder(min: number) {
    const next = reminders.includes(min) ? reminders.filter((m) => m !== min) : [...reminders, min]
    set('reminders', normalizeReminders(next))
  }

  const end = endInfo(d)
  const conflicts = useMemo(
    () => findConflicts({ ...d, id: d.id ?? '__novo__' }, all),
    [d, all],
  )

  /** Mudar o horário de fim recalcula a duração (fim antes do início = dia seguinte). */
  function setEndTime(t: string) {
    let dur = timeToMin(t) - timeToMin(d.startTime)
    if (dur <= 0) dur += MIN_PER_DAY
    set('durationMin', dur)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const name = d.clientName.trim()
    if (!name) {
      setNameError(true)
      nameRef.current?.focus()
      return
    }
    onSave({
      ...d,
      clientName: name,
      location: d.location?.trim() || undefined,
      phone: d.phone?.trim() || undefined,
      notes: d.notes?.trim() || undefined,
    })
  }

  const durOptions = useMemo(() => {
    const list = Array.from({ length: 48 }, (_, i) => (i + 1) * 15) // até 12 h
    return list.includes(d.durationMin) ? list : [...list, d.durationMin].sort((a, b) => a - b)
  }, [d.durationMin])

  const wa = d.phone ? whatsappLink(d.phone) : null

  return (
    <form id={formId} className="form" onSubmit={submit} noValidate>
      <div className="field">
        <label htmlFor={`${uid}-name`} className="label">Nome do cliente</label>
        <input
          ref={nameRef}
          id={`${uid}-name`}
          className="input input--big"
          type="text"
          value={d.clientName}
          onChange={(e) => {
            set('clientName', e.target.value)
            if (nameError) setNameError(false)
          }}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="next"
          list={`${uid}-clients`}
          placeholder="Ex.: Maria da festa"
          aria-invalid={nameError}
          aria-describedby={nameError ? `${uid}-name-err` : undefined}
          data-autofocus={initial.id ? undefined : true}
        />
        <datalist id={`${uid}-clients`}>
          {clientNames.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        {nameError && (
          <p id={`${uid}-name-err`} className="field__error" role="alert">
            Falta o nome do cliente.
          </p>
        )}
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor={`${uid}-date`} className="label">Data</label>
          <input
            id={`${uid}-date`}
            className="input"
            type="date"
            value={d.date}
            required
            onChange={(e) => e.target.value && set('date', e.target.value)}
          />
          <span className="field__help">{friendlyDay(d.date, today)}</span>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-start`} className="label">Começa às</label>
          <select
            id={`${uid}-start`}
            className="input input--time"
            value={d.startTime}
            onChange={(e) => set('startTime', e.target.value)}
          >
            {slotsWith(d.startTime).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="field">
        <legend className="label">Duração</legend>
        <div className="chips chips--grid" role="radiogroup" aria-label="Duração">
          {QUICK_DURATIONS.map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={d.durationMin === m}
              className={`chip${d.durationMin === m ? ' is-on' : ''}`}
              onClick={() => set('durationMin', m)}
            >
              {formatDuration(m)}
            </button>
          ))}
        </div>
        <div className="row-2 row-2--tight">
          <div>
            <label htmlFor={`${uid}-dur`} className="label label--small">Outra duração</label>
            <select
              id={`${uid}-dur`}
              className="input"
              value={d.durationMin}
              onChange={(e) => set('durationMin', Number(e.target.value))}
            >
              {durOptions.map((m) => (
                <option key={m} value={m}>{formatDuration(m)}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`${uid}-end`} className="label label--small">Termina às</label>
            <select
              id={`${uid}-end`}
              className="input input--time"
              value={end.time}
              onChange={(e) => setEndTime(e.target.value)}
            >
              {slotsWith(end.time).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
        </div>
        {end.daysLater > 0 && (
          <p className="field__help field__help--night">
            Termina {end.daysLater === 1 ? 'no dia seguinte' : `${end.daysLater} dias depois`} ({friendlyDay(end.date, today).toLowerCase()}) às {end.time}.
          </p>
        )}
      </fieldset>

      {conflicts.length > 0 && (
        <div className="notice notice--warn" role="status">
          <IconWarn size={22} />
          <div>
            <strong>Esse horário encosta em outro agendamento</strong>
            <ul>
              {conflicts.slice(0, 3).map((c) => (
                <li key={c.id}>
                  {c.clientName} — {c.date !== d.date ? `${friendlyDay(c.date, today)}, ` : ''}
                  {c.startTime} às {endInfo(c).time}
                </li>
              ))}
            </ul>
            <span>Tudo bem, dá para salvar mesmo assim.</span>
          </div>
        </div>
      )}

      <fieldset className="field">
        <legend className="label">Cor do balão</legend>
        <div className="swatches" role="radiogroup" aria-label="Cor do balão">
          {PALETTE.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={d.balloonColor === c.id}
              aria-label={c.name}
              title={c.name}
              className={`swatch${d.balloonColor === c.id ? ' is-on' : ''}`}
              onClick={() => set('balloonColor', c.id)}
            >
              <Balloon color={c.id} size={22} string={0} />
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="label">Situação</legend>
        <div className="chips" role="radiogroup" aria-label="Situação">
          {STATUSES.map((s: Status) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={d.status === s}
              className={`chip chip--status chip--${s}${d.status === s ? ' is-on' : ''}`}
              onClick={() => set('status', s)}
            >
              <StatusIcon status={s} />
              {STATUS_LABEL[s]}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="label">Lembrar no celular</legend>
        <div className="chips chips--remind" role="group" aria-label="Lembretes">
          {REMINDER_OPTIONS.map((o) => {
            const on = reminders.includes(o.min)
            return (
              <button
                key={o.min}
                type="button"
                aria-pressed={on}
                className={`chip${on ? ' is-on' : ''}`}
                onClick={() => toggleReminder(o.min)}
              >
                {o.label}
              </button>
            )
          })}
        </div>
        <span className="field__help field__help--plain">
          {reminders.length === 0
            ? 'Sem lembrete. Toque para escolher quando avisar (pode marcar mais de um).'
            : `Avisa ${reminders.map((m) => reminderLabel(m).toLowerCase()).join(', ')}. Depois de salvar, toque em “Adicionar ao calendário”.`}
        </span>
      </fieldset>

      <button
        type="button"
        className="more-toggle"
        aria-expanded={more}
        aria-controls={`${uid}-more`}
        onClick={() => setMore((m) => !m)}
      >
        Mais detalhes
        <span className="more-toggle__hint">local, telefone, observações</span>
        <IconChevronDown className="more-toggle__chev" />
      </button>

      <div id={`${uid}-more`} className="more" hidden={!more}>
        <div className="field">
          <label htmlFor={`${uid}-loc`} className="label">Local / endereço</label>
          <input
            id={`${uid}-loc`}
            className="input"
            type="text"
            value={d.location ?? ''}
            onChange={(e) => set('location', e.target.value)}
            autoComplete="street-address"
            enterKeyHint="next"
            placeholder="Rua, número, bairro ou nome do salão"
          />
        </div>
        <div className="field">
          <label htmlFor={`${uid}-tel`} className="label">Telefone</label>
          <div className="input-with-btn">
            <input
              id={`${uid}-tel`}
              className="input"
              type="tel"
              inputMode="tel"
              value={d.phone ?? ''}
              onChange={(e) => set('phone', e.target.value)}
              autoComplete="tel"
              placeholder="(11) 98765-4321"
            />
            {wa && (
              <a className="btn btn--whats" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Abrir conversa no WhatsApp">
                <IconWhats />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
        <div className="field">
          <label htmlFor={`${uid}-notes`} className="label">Observações</label>
          <textarea
            id={`${uid}-notes`}
            className="input textarea"
            rows={3}
            value={d.notes ?? ''}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Tema, cores, quantidade de balões…"
          />
        </div>
      </div>
    </form>
  )
}
