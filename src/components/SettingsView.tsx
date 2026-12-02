import { useRef } from 'react'
import { Balloon } from './Balloon'
import { IconCalendar, IconDownload, IconSparkle, IconUpload } from './Icons'

interface Props {
  count: number
  hasExamples: boolean
  onExportJSON: () => void
  onImportJSON: (file: File) => void
  onExportICS: () => void
  onImportICS: (file: File) => void
  onLoadExamples: () => void
  onRemoveExamples: () => void
}

export function SettingsView(p: Props) {
  const jsonRef = useRef<HTMLInputElement>(null)
  const icsRef = useRef<HTMLInputElement>(null)

  return (
    <section className="settings" aria-label="Backup e ajustes">
      <h1 className="page-title">Backup</h1>

      <div className="panel panel--soft">
        <Balloon color="dourado" size={34} string={1} />
        <p>
          Seus <strong>{p.count === 1 ? '1 agendamento fica' : `${p.count} agendamentos ficam`}</strong> guardados só neste aparelho.
          Salve um backup de vez em quando (e antes de trocar de celular).
        </p>
      </div>

      <h2 className="section-title">Backup da agenda</h2>
      <div className="stack">
        <button type="button" className="btn btn--primary btn--block" onClick={p.onExportJSON}>
          <IconDownload />
          Salvar backup
        </button>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => jsonRef.current?.click()}>
          <IconUpload />
          Restaurar backup
        </button>
        <input
          ref={jsonRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) p.onImportJSON(f)
            e.target.value = ''
          }}
        />
        <p className="hint">Restaurar junta o backup com o que já está aqui, sem repetir agendamentos.</p>
      </div>

      <h2 className="section-title">Calendário (.ics)</h2>
      <div className="stack">
        <button type="button" className="btn btn--ghost btn--block" onClick={p.onExportICS}>
          <IconCalendar />
          Exportar para outro calendário
        </button>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => icsRef.current?.click()}>
          <IconUpload />
          Importar arquivo .ics
        </button>
        <input
          ref={icsRef}
          type="file"
          accept="text/calendar,.ics"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) p.onImportICS(f)
            e.target.value = ''
          }}
        />
        <p className="hint">Importar o mesmo arquivo de novo não duplica nada.</p>
      </div>

      <h2 className="section-title">Exemplos</h2>
      <div className="stack">
        {p.hasExamples ? (
          <button type="button" className="btn btn--ghost btn--block" onClick={p.onRemoveExamples}>
            Remover exemplos
          </button>
        ) : (
          <button type="button" className="btn btn--ghost btn--block" onClick={p.onLoadExamples}>
            <IconSparkle />
            Carregar exemplos
          </button>
        )}
        <p className="hint">Agendamentos de mentirinha para ver a agenda cheia. Dá para remover depois.</p>
      </div>

      <h2 className="section-title">Instalar no celular</h2>
      <div className="panel">
        <p><strong>Android (Chrome):</strong> menu ⋮ → “Adicionar à tela inicial” ou “Instalar app”.</p>
        <p><strong>iPhone (Safari):</strong> botão Compartilhar → “Adicionar à Tela de Início”.</p>
        <p className="hint">Depois de instalado, funciona mesmo sem internet.</p>
      </div>
    </section>
  )
}
