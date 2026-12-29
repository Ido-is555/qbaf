import {
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  FileQuestionMark,
  PencilLine,
  SearchX,
  Swords,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react'
import type { EdgeType, Side } from '../types/qbaf'
import type { EvaluateBlocker, ReviewEntityType, ReviewStatus, ReviewTab } from '../types/review'
import type { EvidenceStatus } from '../utils/reviewSelectors'
import type { StatusTone } from './statusTones'

/** The backend's side vocabulary (qbaf_analysis._side). */
export const SIDES: readonly Side[] = ['plaintiff', 'defendant', 'court', 'unknown']

/**
 * Plaintiff blue and defendant orange follow the theme. Court claims are not expected in the
 * extraction (CONTRACT.md) and are drawn neutral. `unknown` is dashed grey, so uncertain
 * attribution never looks like a decision.
 */
export const SIDE_DISPLAY: Record<Side, { label: string; badge: string; dot: string }> = {
  plaintiff: { label: 'תובע', badge: 'border-plaintiff/25 bg-plaintiff/10 text-plaintiff', dot: 'bg-plaintiff' },
  defendant: { label: 'נתבע', badge: 'border-defendant/30 bg-defendant/10 text-warning', dot: 'bg-defendant' },
  court: { label: 'בית המשפט', badge: 'border-primary-soft/25 bg-primary-soft/10 text-primary-soft', dot: 'bg-primary-soft' },
  unknown: { label: 'צד לא ידוע', badge: 'border-dashed border-muted/50 bg-surface text-muted', dot: 'bg-transparent' },
}

export const REVIEW_STATUSES: readonly ReviewStatus[] = ['pending', 'approved', 'rejected']

export const REVIEW_STATUS_DISPLAY: Record<ReviewStatus, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  pending: { label: 'ממתין לסקירה', icon: Clock, tone: 'neutral' },
  approved: { label: 'אושר', icon: CircleCheck, tone: 'success' },
  rejected: { label: 'נדחה', icon: CircleX, tone: 'danger' },
}

/** Support is green and attack red, always together with text and an icon. */
export const RELATION_TYPE_DISPLAY: Record<EdgeType, { label: string; verb: string; icon: LucideIcon; badge: string; text: string }> = {
  support: { label: 'תמיכה', verb: 'תומכת ב־', icon: ThumbsUp, badge: 'border-support/30 bg-support/10 text-success', text: 'text-success' },
  attack: { label: 'התקפה', verb: 'תוקפת את', icon: Swords, badge: 'border-attack/30 bg-attack/10 text-danger', text: 'text-danger' },
}

/** Result of the backend's quote check, and `edited` for a quote changed in this draft. */
export const QUOTE_STATUS_DISPLAY: Record<EvidenceStatus, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  found: { label: 'הציטוט אותר במסמך', icon: CircleCheck, tone: 'success' },
  not_found: { label: 'הציטוט לא אותר במסמך', icon: SearchX, tone: 'warning' },
  missing: { label: 'לא סופק ציטוט', icon: FileQuestionMark, tone: 'neutral' },
  not_checked: { label: 'הציטוט לא נבדק', icon: CircleDashed, tone: 'neutral' },
  edited: { label: 'נערך · ייבדק בחישוב מחדש', icon: PencilLine, tone: 'info' },
}
export const EVIDENCE_STATUSES: readonly EvidenceStatus[] = ['found', 'not_found', 'missing', 'not_checked', 'edited']

/** Shown with every quote: locating a quote says nothing about whether the claim is true. */
export const QUOTE_DISCLAIMER = 'איתור הציטוט במסמך מעיד רק שהמילים מופיעות בו, ואינו מוכיח שהטענה נכונה.'

export const ORIGIN_LABEL = { extracted: 'חולץ אוטומטית', manual: 'נוסף ידנית' } as const
export const MODIFIED_LABEL = 'נערך'
export const ROOT_LABEL = 'טענה מרכזית'

interface TabDisplay {
  tab: string
  singular: string
  /** Absent for evidence, which is added together with a claim. */
  add?: string
}

export const TAB_DISPLAY: Record<ReviewTab, TabDisplay> = {
  claim: { tab: 'טענות', singular: 'טענה', add: 'הוספת טענה' },
  evidence: { tab: 'ראיות', singular: 'ראייה' },
  relation: { tab: 'קשרים', singular: 'קשר', add: 'הוספת קשר' },
}

export const REVIEW_TABS: readonly ReviewTab[] = ['claim', 'evidence', 'relation']

/** Hebrew agreement differs per type (קשר is masculine), so whole phrases are kept here. */
export const PENDING_MESSAGE: Record<ReviewEntityType, (count: string) => string> = {
  claim: (n) => (n === '1' ? 'טענה אחת ממתינה לסקירה.' : `${n} טענות ממתינות לסקירה.`),
  relation: (n) => (n === '1' ? 'קשר אחד ממתין לסקירה.' : `${n} קשרים ממתינים לסקירה.`),
}

export const EVALUATE_BLOCKER_MESSAGES: Record<EvaluateBlocker, string> = {
  evaluating: 'החישוב מתבצע כעת.',
  'pending-items': 'יש פריטים שטרם אושרו או נדחו.',
  'validation-errors': 'יש שגיאות שיש לתקן לפני החישוב.',
}

/** Shown wherever the draft is mentioned: until it is evaluated it lives in this browser tab only. */
export const LOCAL_DRAFT_NOTICE = 'השינויים נשמרים במאגר רק אחרי "אישור וחישוב מחדש". עד אז הם נמצאים בלשונית זו בלבד, ורענון הדף או סגירתו ימחקו אותם.'

/** Root strength is an argumentation measure; never present it as a chance of winning. */
export const ROOT_STRENGTH_NOTE = 'עוצמת הטענה המרכזית לפי מודל הטיעונים (DF-QuAD). זו אינה הסתברות לזכייה בתיק.'
