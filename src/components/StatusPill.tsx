import type { Status } from '../lib/types'
import { STATUS_LABEL } from '../lib/types'
import { IconBan, IconCheck, IconClock, IconStar } from './Icons'

export function StatusIcon({ status, size = 16 }: { status: Status; size?: number }) {
  switch (status) {
    case 'pendente':
      return <IconClock size={size} />
    case 'confirmado':
      return <IconCheck size={size} />
    case 'concluido':
      return <IconStar size={size} />
    case 'cancelado':
      return <IconBan size={size} />
  }
}

/** Status sempre com ícone + texto (nunca só cor). */
export function StatusPill({ status }: { status: Status }) {
  return (
    <span className={`pill pill--${status}`}>
      <StatusIcon status={status} />
      {STATUS_LABEL[status]}
    </span>
  )
}
