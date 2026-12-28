import { CloudUpload, Database, type LucideIcon } from 'lucide-react'
import type { StartBlocker } from '../types/analysis'
import type { DocumentSource } from '../types/document'
import { ANALYZE_MIN_TEXT_LENGTH } from './apiConfig'

export const DOCUMENT_SOURCE_OPTIONS: { value: DocumentSource; label: string; icon: LucideIcon }[] = [
  { value: 'upload', label: 'העלאת קובץ', icon: CloudUpload },
  { value: 'dataset', label: 'בחירה ממאגר', icon: Database },
]

export const MULTIPLE_FILES_MESSAGE = 'ניתן לבחור קובץ אחד בלבד.'

export const START_BLOCKER_MESSAGES: Record<StartBlocker, string> = {
  'no-document': 'יש לבחור מסמך כדי להתחיל ניתוח.',
  validating: 'המסמך נבדק כעת.',
  'invalid-document': 'יש לבחור מסמך תקין כדי להתחיל ניתוח.',
  'dataset-unavailable': 'בחירה ממאגר אינה זמינה עדיין.',
  'format-not-supported':
    'הניתוח החי תומך כרגע בקובצי טקסט (TXT) בלבד. ניתן לצפות בקובצי PDF ו-JSON, אך הם אינם נשלחים לניתוח ואינם מומרים לטקסט.',
  'text-too-short': `הטקסט קצר מדי לניתוח: השרת דורש לפחות ${ANALYZE_MIN_TEXT_LENGTH} תווים.`,
  'api-not-configured': 'כתובת שרת הניתוח לא הוגדרה (VITE_API_BASE_URL), ולכן לא ניתן להפעיל ניתוח.',
  'analysis-running': 'ניתוח קודם עדיין מתבצע. ניתן לעקוב אחריו במרכז האייג׳נטים.',
}
