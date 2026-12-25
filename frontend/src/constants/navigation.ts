import {
  Bot,
  ClipboardList,
  FilePlusCorner,
  FileSearch,
  LayoutDashboard,
  ListChecks,
  Network,
} from 'lucide-react'
import type { NavSection } from '../types/navigation'
import { ROUTES } from './routes'

export const APP_NAME = 'ArguGraph'

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'workspace',
    title: 'סביבת עבודה',
    items: [
      {
        id: 'overview',
        label: 'סקירה כללית',
        path: ROUTES.home,
        icon: LayoutDashboard,
        description:
          'ניתוח חזותי של טענות, ראיות והקשרים ביניהן בפסקי דין, באמצעות בינה מלאכותית ומודל QBAF.',
      },
      {
        id: 'new-analysis',
        label: 'ניתוח חדש',
        path: ROUTES.newAnalysis,
        icon: FilePlusCorner,
        description: 'העלאת פסק דין והגדרת ניתוח חדש.',
      },
    ],
  },
  {
    id: 'case-analysis',
    title: 'ניתוח תיק',
    items: [
      {
        id: 'agents',
        label: "מרכז האייג'נטים",
        path: ROUTES.agents,
        icon: Bot,
        description: 'מצב הניתוח האוטומטי של התיק ותוצאות החילוץ.',
      },
      {
        id: 'review',
        label: 'סקירת טענות',
        path: ROUTES.review,
        icon: ListChecks,
        description: 'סקירה של הטענות שחולצו מפסק הדין.',
      },
      {
        id: 'graph',
        label: 'מפת הטיעונים',
        path: ROUTES.graph,
        icon: Network,
        description: 'תצוגה גרפית של הטענות והקשרי התמיכה וההתקפה ביניהן.',
        wide: true,
      },
      {
        id: 'evidence',
        label: 'אימות ראיות',
        path: ROUTES.evidence,
        icon: FileSearch,
        description: 'בדיקת הראיות שעליהן נשענות הטענות.',
      },
      {
        id: 'summary',
        label: 'סיכום ניתוח',
        path: ROUTES.summary,
        icon: ClipboardList,
        description: 'סיכום ממצאי הניתוח ועוצמת הטענות.',
      },
    ],
  },
]
