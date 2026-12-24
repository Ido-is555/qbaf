import {
  Ban,
  CircleCheck,
  CircleQuestionMark,
  CircleX,
  Clock,
  Info,
  LoaderCircle,
  Play,
  type LucideIcon,
} from 'lucide-react'
import type { StatusTone } from './statusTones'
import type { ActivityEventType, AgentStatus, AnalysisRunStatus } from '../types/execution'

interface StatusDisplay {
  label: string
  icon: LucideIcon
  tone: StatusTone
  spinning?: boolean
}

/** Provisional UI statuses: pending gray, running blue, completed green, failed red, blocked amber. */
export const AGENT_STATUS_DISPLAY: Record<AgentStatus, StatusDisplay> = {
  pending: { label: 'ממתין', icon: Clock, tone: 'neutral' },
  running: { label: 'בביצוע', icon: LoaderCircle, tone: 'info', spinning: true },
  completed: { label: 'הושלם', icon: CircleCheck, tone: 'success' },
  failed: { label: 'נכשל', icon: CircleX, tone: 'danger' },
  blocked: { label: 'חסום', icon: Ban, tone: 'warning' },
  unknown: { label: 'סטטוס לא מוכר', icon: CircleQuestionMark, tone: 'neutral' },
}

export const ANALYSIS_STATUS_DISPLAY: Record<AnalysisRunStatus, StatusDisplay> = {
  queued: { label: 'בתור', icon: Clock, tone: 'neutral' },
  running: { label: 'בביצוע', icon: LoaderCircle, tone: 'info', spinning: true },
  completed: { label: 'הושלם', icon: CircleCheck, tone: 'success' },
  failed: { label: 'נכשל', icon: CircleX, tone: 'danger' },
  unknown: { label: 'סטטוס לא מוכר', icon: CircleQuestionMark, tone: 'neutral' },
}

/** Shown when a document is selected locally but no analysis has been accepted by the backend. */
export const NOT_STARTED_STATUS_DISPLAY: StatusDisplay = {
  label: 'טרם התחיל',
  icon: Clock,
  tone: 'neutral',
}

export const ACTIVITY_EVENT_DISPLAY: Record<ActivityEventType, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  'agent-started': { label: 'הסוכן התחיל לפעול', icon: Play, tone: 'info' },
  'agent-completed': { label: 'הסוכן סיים בהצלחה', icon: CircleCheck, tone: 'success' },
  'agent-failed': { label: 'הסוכן נכשל', icon: CircleX, tone: 'danger' },
  'analysis-status-changed': { label: 'סטטוס הניתוח השתנה', icon: Info, tone: 'neutral' },
}

/** Why "continue to review" is unavailable; keyed by ReviewReadiness reason. */
export const REVIEW_BLOCKER_MESSAGES: Record<'not-completed' | 'results-unconfirmed', string> = {
  'not-completed': 'יתאפשר לאחר שהניתוח יושלם ותוצאותיו יהיו זמינות לסקירה.',
  'results-unconfirmed': 'הניתוח הושלם, אך זמינות התוצאות לסקירה טרם אושרה מול השרת.',
}
