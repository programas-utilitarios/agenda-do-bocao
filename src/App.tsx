import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Appointment, Status } from './lib/types'
import { STATUS_LABEL } from './lib/types'
import { defaultStart, formatDDMM, friendlyDay, monthName, nowInSaoPaulo, weekdayName } from './lib/dates'
import { entriesForDay, findConflicts, nextEntryId } from './lib/schedule'
import { loadAppointments, newId, requestPersistentStorage, saveAppointments } from './lib/storage'
import { DEFAULT_COLOR, nextColorAfter } from './lib/palette'
import { mergeAppointments } from './lib/merge'
import { parseBackupJSON, toBackupJSON } from './lib/backup'
import { parseICS, toICS } from './lib/ics'
import { SEED_PREFIX, buildSeed } from './lib/seed'
import { Balloon } from './components/Balloon'
import { WeekStrip } from './components/WeekStrip'
import { MonthView } from './components/MonthView'
import { AppointmentCard } from './components/AppointmentCard'
import { AppointmentForm, type Draft } from './components/AppointmentForm'
import { AppointmentDetail } from './components/AppointmentDetail'
import { EmptyState } from './components/EmptyState'
import { SearchView } from './components/SearchView'
import { SettingsView } from './components/SettingsView'
import { Sheet } from './components/Sheet'
import { Toast, type ToastData } from './components/Toast'
import { IconBox, IconCalendar, IconEdit, IconSearch, IconToday, IconTrash } from './components/Icons'

type View = 'agenda' | 'mes' | 'busca' | 'backup'

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`
}

export default function App() {
  const [appointments, setAppointments] = useState<Appointment[]>(loadAppointments)
  const [now, setNow] = useState(() => nowInSaoPaulo())
  const today = now.date
  const [selected, setSelected] = useState(today)
  const [view, setView] = useState<View>('agenda')
  const [form, setForm] = useState<{ draft: Draft; key: number } | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Appointment | null>(null)
  const [toast, setToast] = useState<ToastData | null>(null)

  useEffect(() => {
    if (!saveAppointments(appointments)) {
      // avisa depois do render (o armazenamento é o sistema externo aqui)
      queueMicrotask(() =>
        setToast({ id: Date.now(), message: 'Não consegui salvar no aparelho. Faça um backup agora.' }),
      )
    }
  }, [appointments])

  useEffect(() => {
    requestPersistentStorage()
    const t = setInterval(() => setNow(nowInSaoPaulo()), 30_000)
    return () => clearInterval(t)
  }, [])

  const notify = useCallback((message: string, onAction?: () => void, actionLabel?: string) => {
    setToast({ id: Date.now(), message, onAction, actionLabel })
  }, [])
  const clearToast = useCallback(() => setToast(null), [])

  const entries = useMemo(() => entriesForDay(appointments, selected), [appointments, selected])
  const nextId = nextEntryId(entries, selected, now.date, now.minutes)
  const detail = appointments.find((a) => a.id === detailId) ?? null
  const clientNames = useMemo(
    () => [...new Set(appointments.map((a) => a.clientName))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    [appointments],
  )
  const hasExamples = appointments.some((a) => a.id.startsWith(SEED_PREFIX))

  // ---------- ações ----------

  function openNew(date = selected) {
    const last = [...appointments].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    setDetailId(null)
    setForm({
      key: Date.now(),
      draft: {
        clientName: '',
        date,
        startTime: defaultStart(date, now.date, now.minutes),
        durationMin: 60,
        status: 'pendente',
        balloonColor: last ? nextColorAfter(last.balloonColor) : DEFAULT_COLOR,
      },
    })
  }

  function openEdit(a: Appointment) {
    const { createdAt: _c, updatedAt: _u, ...draft } = a
    void _c
    void _u
    setDetailId(null)
    setForm({ key: Date.now(), draft })
  }

  function saveDraft(d: Draft) {
    const stamp = new Date().toISOString()
    const isNew = !d.id
    const saved: Appointment = isNew
      ? { ...d, id: newId(), createdAt: stamp, updatedAt: stamp }
      : { ...(appointments.find((a) => a.id === d.id) as Appointment), ...d, id: d.id as string, updatedAt: stamp }
    const conflicts = findConflicts(saved, appointments)
    setAppointments((list) => (isNew ? [...list, saved] : list.map((a) => (a.id === saved.id ? saved : a))))
    setForm(null)
    setSelected(saved.date)
    setView('agenda')
    const where = saved.date === today ? 'hoje' : `${weekdayName(saved.date)}, ${formatDDMM(saved.date)}`
    const base = isNew ? `Agendado: ${saved.clientName}, ${where} às ${saved.startTime}.` : 'Alterações salvas.'
    notify(conflicts.length ? `${base} Atenção: o horário encosta em ${conflicts[0].clientName}.` : base)
  }

  function setStatus(a: Appointment, status: Status, withUndo = false) {
    if (a.status === status) return
    const prev = a.status
    const stamp = new Date().toISOString()
    setAppointments((list) => list.map((x) => (x.id === a.id ? { ...x, status, updatedAt: stamp } : x)))
    if (withUndo) {
      notify(`${a.clientName}: ${STATUS_LABEL[status].toLowerCase()}.`, () =>
        setAppointments((list) => list.map((x) => (x.id === a.id ? { ...x, status: prev } : x))),
      )
    }
  }

  function toggleDone(a: Appointment) {
    setStatus(a, a.status === 'concluido' ? 'confirmado' : 'concluido', true)
  }

  function remove(a: Appointment) {
    setConfirmDelete(null)
    setDetailId(null)
    setAppointments((list) => list.filter((x) => x.id !== a.id))
    notify(`Agendamento de ${a.clientName} removido.`, () =>
      setAppointments((list) => (list.some((x) => x.id === a.id) ? list : [...list, a])),
    )
  }

  function pickDay(d: string) {
    setSelected(d)
    setView('agenda')
  }

  async function importFile(file: File, kind: 'json' | 'ics') {
    try {
      const text = await file.text()
      let incoming: Appointment[]
      let invalid = 0
      if (kind === 'json') {
        const r = parseBackupJSON(text)
        incoming = r.appointments
        invalid = r.invalid
      } else {
        incoming = parseICS(text)
        if (incoming.length === 0) throw new Error('Não achei eventos nesse arquivo .ics.')
      }
      const r = mergeAppointments(appointments, incoming)
      setAppointments(r.list)
      const parts: string[] = []
      if (r.added) parts.push(plural(r.added, 'agendamento novo', 'agendamentos novos'))
      if (r.updated) parts.push(plural(r.updated, 'atualizado', 'atualizados'))
      if (r.unchanged) parts.push(plural(r.unchanged, 'já estava aqui', 'já estavam aqui'))
      if (invalid) parts.push(plural(invalid, 'com problema foi ignorado', 'com problema foram ignorados'))
      notify(
        r.added || r.updated
          ? `Importado: ${parts.join(', ')}.`
          : `Nada novo para importar: ${parts.join(', ')}.`,
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Não consegui ler esse arquivo.')
    }
  }

  function loadExamples() {
    const r = mergeAppointments(appointments, buildSeed(today))
    setAppointments(r.list)
    setSelected(today)
    setView('agenda')
    notify('Exemplos carregados. Dá para remover em Backup.')
  }

  function removeExamples() {
    const before = appointments
    setAppointments((list) => list.filter((a) => !a.id.startsWith(SEED_PREFIX)))
    notify('Exemplos removidos.', () => setAppointments(before))
  }

  // ---------- telas ----------

  const isToday = selected === today
  const dayLabel = friendlyDay(selected, today) // "Hoje", "Amanhã", "Ontem" ou "sábado, 05/12"
  const relative = ['Hoje', 'Amanhã', 'Ontem'].includes(dayLabel)
  const wd = weekdayName(selected)
  // título curto para caber ao lado do botão "Ir para hoje"
  const dayTitle = relative ? dayLabel : wd.charAt(0).toUpperCase() + wd.slice(1)
  const dayMonth = `${Number(selected.slice(8))} de ${monthName(Number(selected.slice(5, 7)))}`
  const yearSuffix = selected.slice(0, 4) === today.slice(0, 4) ? '' : ` de ${selected.slice(0, 4)}`
  const daySub = (relative ? `${wd}, ${dayMonth}` : dayMonth) + yearSuffix
  const activeCount = entries.filter((e) => e.appt.status !== 'cancelado').length

  return (
    <div className="app">
      <a href="#conteudo" className="skip">Pular para a agenda</a>

      <header className="top">
        <div className="brand">
          <Balloon color="rosa" size={18} string={1} />
          <span>Agenda do Bocão</span>
        </div>
        {view === 'agenda' && (
          <div className="top__day">
            <div>
              <h1 className="top__title">{dayTitle}</h1>
              <p className="top__sub">{daySub}</p>
            </div>
            {!isToday && (
              <button type="button" className="btn btn--soft btn--small" onClick={() => setSelected(today)}>
                Ir para hoje
              </button>
            )}
          </div>
        )}
      </header>

      <main id="conteudo" className={`main main--${view}`} tabIndex={-1}>
        {view === 'agenda' && (
          <>
            <WeekStrip selected={selected} today={today} appointments={appointments} onSelect={setSelected} />
            <section className="day-list" aria-label={`Agendamentos de ${dayLabel.toLowerCase()}`}>
              {entries.length === 0 ? (
                <EmptyState
                  isToday={isToday}
                  dayLabel={dayLabel.toLowerCase()}
                  onCreate={() => openNew()}
                  onLoadExamples={appointments.length === 0 ? loadExamples : undefined}
                />
              ) : (
                <>
                  <p className="count">
                    {activeCount === 0 ? 'Tudo cancelado neste dia' : plural(activeCount, 'agendamento', 'agendamentos')}
                  </p>
                  <ul className="list" key={selected}>
                    {entries.map((e, i) => (
                      <AppointmentCard
                        key={e.appt.id + (e.continued ? '-c' : '')}
                        appt={e.appt}
                        continued={e.continued}
                        isNext={e.appt.id === nextId}
                        index={i}
                        onOpen={(a) => setDetailId(a.id)}
                        onToggleDone={toggleDone}
                      />
                    ))}
                  </ul>
                </>
              )}
            </section>
          </>
        )}
        {view === 'mes' && (
          <MonthView selected={selected} today={today} appointments={appointments} onPick={pickDay} />
        )}
        {view === 'busca' && (
          <SearchView appointments={appointments} today={today} onOpen={(a) => setDetailId(a.id)} />
        )}
        {view === 'backup' && (
          <SettingsView
            count={appointments.length}
            hasExamples={hasExamples}
            onExportJSON={() => {
              download(`agenda-bocao-backup-${today}.json`, toBackupJSON(appointments), 'application/json')
              notify('Backup salvo na pasta de downloads.')
            }}
            onImportJSON={(f) => importFile(f, 'json')}
            onExportICS={() => {
              download('agenda-bocao.ics', toICS(appointments), 'text/calendar')
              notify('Arquivo .ics salvo.')
            }}
            onImportICS={(f) => importFile(f, 'ics')}
            onLoadExamples={loadExamples}
            onRemoveExamples={removeExamples}
          />
        )}
      </main>

      <nav className="nav" aria-label="Navegação principal">
        <button type="button" className="nav__btn" aria-current={view === 'agenda' ? 'page' : undefined} onClick={() => setView('agenda')}>
          <IconToday />
          <span>Agenda</span>
        </button>
        <button type="button" className="nav__btn" aria-current={view === 'mes' ? 'page' : undefined} onClick={() => setView('mes')}>
          <IconCalendar />
          <span>Mês</span>
        </button>
        <button type="button" className="fab" onClick={() => openNew()} aria-label="Novo agendamento">
          <svg viewBox="0 0 64 80" aria-hidden="true" className="fab__svg">
            <path className="fab__string" d="M32 66c-5 4 5 7 0 12" />
            <path className="fab__body" d="M32 3C15 3 5 15.5 5 31c0 17 14 31 27 35 13-4 27-18 27-35C59 15.5 49 3 32 3z" />
            <path className="fab__knot" d="M28 65.5h8l-2 4.5h-4z" />
            <ellipse cx="20" cy="18" rx="5" ry="9" transform="rotate(28 20 18)" fill="#fff" opacity=".85" />
            <path d="M32 22v20M22 32h20" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          </svg>
        </button>
        <button type="button" className="nav__btn" aria-current={view === 'busca' ? 'page' : undefined} onClick={() => setView('busca')}>
          <IconSearch />
          <span>Buscar</span>
        </button>
        <button type="button" className="nav__btn" aria-current={view === 'backup' ? 'page' : undefined} onClick={() => setView('backup')}>
          <IconBox />
          <span>Backup</span>
        </button>
      </nav>

      <Sheet
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.draft.id ? 'Editar agendamento' : 'Novo agendamento'}
        footer={
          <button type="submit" form="appt-form" className="btn btn--primary btn--block btn--big">
            {form?.draft.id ? 'Salvar alterações' : 'Salvar agendamento'}
          </button>
        }
      >
        {form && (
          <AppointmentForm
            key={form.key}
            formId="appt-form"
            initial={form.draft}
            today={today}
            all={appointments}
            clientNames={clientNames}
            onSave={saveDraft}
          />
        )}
      </Sheet>

      <Sheet
        open={detail !== null && confirmDelete === null}
        onClose={() => setDetailId(null)}
        title={detail?.clientName ?? ''}
        footer={
          detail && (
            <div className="row-2">
              <button type="button" className="btn btn--danger-ghost btn--block" onClick={() => setConfirmDelete(detail)}>
                <IconTrash />
                Remover
              </button>
              <button type="button" className="btn btn--primary btn--block" onClick={() => openEdit(detail)}>
                <IconEdit />
                Editar
              </button>
            </div>
          )
        }
      >
        {detail && <AppointmentDetail appt={detail} today={today} onStatus={(a, s) => setStatus(a, s)} />}
      </Sheet>

      <Sheet
        variant="dialog"
        open={confirmDelete !== null}
        onClose={() => setConfirmDelete(null)}
        title="Remover agendamento?"
        footer={
          confirmDelete && (
            <div className="row-2">
              <button type="button" className="btn btn--ghost btn--block" onClick={() => setConfirmDelete(null)}>
                Voltar
              </button>
              <button type="button" className="btn btn--danger btn--block" onClick={() => remove(confirmDelete)}>
                Remover
              </button>
            </div>
          )
        }
      >
        {confirmDelete && (
          <p className="confirm-text">
            O agendamento de <strong>{confirmDelete.clientName}</strong> ({friendlyDay(confirmDelete.date, today).toLowerCase()}, {confirmDelete.startTime}) vai sair da agenda.
            Você ainda pode desfazer logo em seguida.
          </p>
        )}
      </Sheet>

      <Toast toast={toast} onDone={clearToast} />
    </div>
  )
}
