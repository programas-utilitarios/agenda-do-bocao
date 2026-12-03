import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Appointment, Status } from './lib/types'
import { STATUS_LABEL } from './lib/types'
import { defaultStart, formatDDMM, friendlyDay, monthName, nowInSaoPaulo, weekdayName } from './lib/dates'
import { entriesForDay, findConflicts, nextEntryId } from './lib/schedule'
import {
  loadAppointments,
  loadDefaultReminders,
  newId,
  requestPersistentStorage,
  saveAppointments,
  saveDefaultReminders,
} from './lib/storage'
import { addToPhoneCalendar } from './lib/phoneCalendar'
import { DEFAULT_COLOR, nextColorAfter } from './lib/palette'
import { mergeAppointments } from './lib/merge'
import { parseBackupJSON, toBackupJSON } from './lib/backup'
import { parseICS, toICS } from './lib/ics'
import { SEED_PREFIX, buildSeed } from './lib/seed'
import { saveFile } from './lib/saveFile'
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
import { IconBox, IconCalendar, IconEdit, IconPlus, IconSearch, IconToday, IconTrash } from './components/Icons'

type View = 'agenda' | 'mes' | 'busca' | 'backup'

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
        reminders: loadDefaultReminders(),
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
    const msg = conflicts.length ? `${base} Atenção: o horário encosta em ${conflicts[0].clientName}.` : base
    if (isNew) saveDefaultReminders(saved.reminders ?? [])
    // com lembretes: um toque para mandar ao calendário do celular, que é quem avisa
    if (saved.reminders?.length && saved.status !== 'cancelado' && saved.status !== 'concluido') {
      notify(msg, () => void sendToCalendar(saved), isNew ? 'Lembrar no celular' : 'Atualizar lembrete')
    } else {
      notify(msg)
    }
  }

  async function sendToCalendar(a: Appointment) {
    try {
      const r = await addToPhoneCalendar(a)
      if (r === 'opened') notify('Toque em “Adicionar ao Calendário” e depois em “OK” para voltar à agenda.')
      else if (r === 'shared') notify('Escolha o Calendário (ou salve em Arquivos e toque no arquivo) para guardar o evento com os lembretes.')
      else if (r === 'downloaded') notify('Arquivo do evento salvo: abra com o app de calendário.')
    } catch {
      notify('Não consegui abrir o calendário. Tente de novo pela tela do agendamento.')
    }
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

  async function exportFile(name: string, text: string, type: string, what: string) {
    if (appointments.length === 0) {
      notify('Ainda não há agendamentos para salvar.')
      return
    }
    try {
      const r = await saveFile(name, text, type)
      if (r === 'shared') notify(`${what} pronto: escolha onde guardar (Arquivos, Drive, WhatsApp…).`)
      else if (r === 'downloaded') notify(`${what} salvo: ${name} (pasta de downloads).`)
    } catch {
      notify('Não consegui salvar o arquivo. Tente de novo.')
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

      <div className="hero">
        <img
          className="hero__logo"
          src={`${import.meta.env.BASE_URL}logo-bocao.webp`}
          alt="Bocão — Artes com Balões"
          width="900"
          height="588"
          decoding="async"
          fetchPriority="high"
        />
      </div>

      <header className="top">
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
            onExportJSON={() =>
              exportFile(`agenda-bocao-backup-${today}.json`, toBackupJSON(appointments), 'application/json', 'Backup')
            }
            onImportJSON={(f) => importFile(f, 'json')}
            onExportICS={() => exportFile(`agenda-bocao-${today}.ics`, toICS(appointments), 'text/calendar', 'Calendário')}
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
          <IconPlus size={26} strokeWidth={2.4} />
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
        {detail && (
          <AppointmentDetail
            appt={detail}
            today={today}
            onStatus={(a, s) => setStatus(a, s)}
            onAddToCalendar={(a) => void sendToCalendar(a)}
          />
        )}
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
