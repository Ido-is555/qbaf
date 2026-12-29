import { CircleCheck, CircleX, Clock, Database, LoaderCircle, OctagonX, Send, type LucideIcon } from 'lucide-react'
import type { AnalysisRequestState, SessionEventType } from '../types/analysisSession'
import type { StatusTone } from './statusTones'

interface StatusDisplay {
  label: string
  icon: LucideIcon
  tone: StatusTone
  spinning?: boolean
}

/** The analysis request's state. The backend reports nothing in between, so there are no stages. */
export const SESSION_STATUS_DISPLAY: Record<AnalysisRequestState['status'], StatusDisplay> = {
  submitting: { label: 'בניתוח', icon: LoaderCircle, tone: 'info', spinning: true },
  succeeded: { label: 'הושלם', icon: CircleCheck, tone: 'success' },
  failed: { label: 'נכשל', icon: CircleX, tone: 'danger' },
  cancelled: { label: 'בוטל', icon: OctagonX, tone: 'neutral' },
}

/** Shown when a document is selected locally but has not been sent. */
export const NOT_STARTED_STATUS_DISPLAY: StatusDisplay = { label: 'טרם התחיל', icon: Clock, tone: 'neutral' }

/** Events this browser recorded itself: sending, receiving, failing, cancelling. */
export const SESSION_EVENT_DISPLAY: Record<SessionEventType, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  'request-sent': { label: 'המסמך נשלח לניתוח', icon: Send, tone: 'info' },
  'response-received': { label: 'התקבלה תשובה תקינה מהשרת', icon: CircleCheck, tone: 'success' },
  'request-failed': { label: 'הבקשה נכשלה', icon: CircleX, tone: 'danger' },
  'request-cancelled': { label: 'הבקשה בוטלה', icon: OctagonX, tone: 'neutral' },
  'opened-from-database': { label: 'הניתוח נפתח מהמאגר המקומי', icon: Database, tone: 'info' },
}

/** Explains why there is no per-agent view. */
export const SYNCHRONOUS_API_NOTE =
  'שרת הניתוח מעבד את המסמך בבקשה אחת ואינו מדווח על שלבים, על סוכנים או על אחוזי התקדמות. ניתוח באמצעות מודל שפה עשוי להימשך כמה עשרות שניות.'
