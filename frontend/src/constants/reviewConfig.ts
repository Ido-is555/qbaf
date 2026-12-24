import {
  CircleCheck,
  CircleX,
  Clock,
  Swords,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react'
import type { Party, RelationType } from '../types/argumentation'
import type { GraphBlocker, ReviewEntityType, ReviewStatus } from '../types/review'
import type { StatusTone } from './statusTones'

export const PARTIES: readonly Party[] = ['plaintiff', 'defendant', 'third-party', 'shared', 'unknown']

/**
 * Party colours follow the theme's plaintiff (blue) and defendant (orange) tokens. Text uses a
 * darker shade where the token itself is too light for small text. `unknown` is drawn dashed and
 * grey, so uncertain attribution never looks like a decision.
 */
export const PARTY_DISPLAY: Record<Party, { label: string; badge: string; dot: string }> = {
  plaintiff: { label: 'תובע', badge: 'border-plaintiff/25 bg-plaintiff/10 text-plaintiff', dot: 'bg-plaintiff' },
  defendant: { label: 'נתבע', badge: 'border-defendant/30 bg-defendant/10 text-warning', dot: 'bg-defendant' },
  'third-party': { label: 'צד שלישי', badge: 'border-primary-soft/20 bg-primary-soft/10 text-primary-soft', dot: 'bg-primary-soft' },
  shared: { label: 'משותף', badge: 'border-evidence/25 bg-evidence/10 text-muted', dot: 'bg-evidence' },
  unknown: { label: 'שיוך לא ידוע', badge: 'border-dashed border-muted/50 bg-surface text-muted', dot: 'bg-transparent' },
}

export const REVIEW_STATUSES: readonly ReviewStatus[] = ['pending', 'approved', 'rejected']

export const REVIEW_STATUS_DISPLAY: Record<ReviewStatus, { label: string; icon: LucideIcon; tone: StatusTone }> = {
  pending: { label: 'ממתין לסקירה', icon: Clock, tone: 'neutral' },
  approved: { label: 'אושר', icon: CircleCheck, tone: 'success' },
  rejected: { label: 'נדחה', icon: CircleX, tone: 'danger' },
}

/** Support is green and attack red, always together with text and an icon. */
export const RELATION_TYPE_DISPLAY: Record<
  RelationType,
  { label: string; verb: string; icon: LucideIcon; badge: string; text: string }
> = {
  support: { label: 'תמיכה', verb: 'תומכת ב־', icon: ThumbsUp, badge: 'border-support/30 bg-support/10 text-success', text: 'text-success' },
  attack: { label: 'התקפה', verb: 'תוקפת את', icon: Swords, badge: 'border-attack/30 bg-attack/10 text-danger', text: 'text-danger' },
}

export const ORIGIN_LABEL = { extracted: 'חולץ אוטומטית', manual: 'נוסף ידנית' } as const
export const MODIFIED_LABEL = 'נערך'

interface EntityDisplay {
  tab: string
  singular: string
  add: string
  /** Hebrew agreement differs per type (קשר is masculine), so whole phrases are kept here. */
  pending: (count: string) => string
  moreThanOne: string
}

export const ENTITY_DISPLAY: Record<ReviewEntityType, EntityDisplay> = {
  claim: {
    tab: 'טענות', singular: 'טענה', add: 'הוספת טענה', moreThanOne: 'ביותר מטענה אחת',
    pending: (n) => (n === '1' ? 'טענה אחת ממתינה לסקירה.' : `${n} טענות ממתינות לסקירה.`),
  },
  evidence: {
    tab: 'ראיות', singular: 'ראייה', add: 'הוספת ראייה', moreThanOne: 'ביותר מראייה אחת',
    pending: (n) => (n === '1' ? 'ראייה אחת ממתינה לסקירה.' : `${n} ראיות ממתינות לסקירה.`),
  },
  relation: {
    tab: 'קשרים', singular: 'קשר', add: 'הוספת קשר', moreThanOne: 'ביותר מקשר אחד',
    pending: (n) => (n === '1' ? 'קשר אחד ממתין לסקירה.' : `${n} קשרים ממתינים לסקירה.`),
  },
}

export const ENTITY_TYPES: readonly ReviewEntityType[] = ['claim', 'evidence', 'relation']

export const GRAPH_BLOCKER_MESSAGES: Record<GraphBlocker, string> = {
  'pending-items': 'יש פריטים שטרם נסקרו.',
  'validation-errors': 'יש שגיאות שיש לתקן.',
  'no-approved-claims': 'לא אושרה אף טענה.',
  'not-saved-on-server': 'שמירת הסקירה בשרת ואישור המוכנות לבניית הגרף טרם חוברו.',
}

/** Shown wherever the draft is mentioned: the draft lives in this browser tab only. */
export const LOCAL_DRAFT_NOTICE = 'הסקירה נשמרת כטיוטה מקומית בלשונית זו בלבד ולא נשמרה בשרת. רענון הדף או סגירתו ימחקו אותה.'
