import { CircleCheck, CircleX, LoaderCircle, type LucideIcon } from 'lucide-react'
import type { DocumentStatus } from '../../types/document'
import type { StatusTone } from '../../constants/statusTones'
import { StatusBadge } from '../common/StatusBadge'

const STATUS_DISPLAY: Record<DocumentStatus, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  validating: { label: 'בבדיקה', icon: LoaderCircle, tone: 'neutral' },
  valid: { label: 'תקין', icon: CircleCheck, tone: 'success' },
  invalid: { label: 'לא תקין', icon: CircleX, tone: 'danger' },
}

interface DocumentStatusBadgeProps {
  status: DocumentStatus
}

export function DocumentStatusBadge({ status }: DocumentStatusBadgeProps) {
  return <StatusBadge {...STATUS_DISPLAY[status]} spinning={status === 'validating'} />
}
