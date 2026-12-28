import { BrainCircuit, FileUp, Waypoints } from 'lucide-react'
import type { WorkflowStep } from '../types/workflow'

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    id: 'upload',
    title: 'העלאת מסמך',
    description: 'העלאת פסק הדין כמסמך המקור שעליו מתבסס הניתוח.',
    icon: FileUp,
  },
  {
    id: 'ai-analysis',
    title: 'ניתוח באמצעות AI',
    description:
      'סוכני AI מחלצים את הטענות והראיות של כל צד ומזהים את הקשרים ביניהן – תמיכה או התקפה.',
    icon: BrainCircuit,
  },
  {
    id: 'argument-map',
    title: 'מפת טיעונים אינטראקטיבית',
    description:
      'הצגת הטיעונים כגרף QBAF, שבו עוצמת כל טענה נגזרת מהטענות התומכות בה ומהטענות התוקפות אותה.',
    icon: Waypoints,
  },
]
