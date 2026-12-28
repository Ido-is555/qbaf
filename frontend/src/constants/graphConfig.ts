import type { Side } from '../types/qbaf'

/**
 * Card sizes of the argument nodes. They are fixed (the claim text is clamped on the card and shown
 * in full in the details panel), so the automatic layout knows each node's exact size.
 */
export const NODE_SIZE = {
  argument: { width: 232, height: 138 },
  root: { width: 272, height: 156 },
} as const

/**
 * Dagre options. `BT` puts the claims a relation points to above the claims that influence them, so
 * the root claim (the target of the main relations) is at the top. Layout only: edges keep the
 * backend's direction whatever their place on screen.
 */
export const GRAPH_LAYOUT = { rankdir: 'BT', nodesep: 28, ranksep: 88, edgesep: 16 } as const

/**
 * SVG colors of relations and the minimap. SVG markers cannot read CSS variables, so these repeat
 * the theme tokens of index.css (--color-support, --color-attack, side colors) and must stay in step.
 */
export const GRAPH_COLORS = {
  support: '#16a34a',
  attack: '#dc2626',
  neutral: '#94a3b8',
  plaintiff: '#2563eb',
  defendant: '#d97706',
  court: '#1e3a5f',
  unknown: '#cbd5e1',
} as const

/** Size of the minimap in the canvas's bottom corner. */
export const MINIMAP_SIZE = { width: 132, height: 84 } as const

/**
 * Fitting the whole graph into view. The bottom padding keeps the claims clear of the minimap
 * (its height plus its margins).
 */
export const FIT_VIEW_OPTIONS = {
  padding: { top: '28px', x: '28px', bottom: `${MINIMAP_SIZE.height + 30}px` },
  maxZoom: 1.1,
} as const

/**
 * The automatic view never zooms out below this when the graph is too large to fit: the cards stay
 * readable, the root claim is placed at the top, and the rest is reached by panning or the minimap.
 * "Fit to view" still shows the whole graph at any zoom.
 */
export const READABLE_ZOOM = 0.8

/** Width and opacity of relation lines. Dimmed lines stay visible so the graph keeps its context. */
export const EDGE_STROKE = { normal: 2.25, related: 3, selected: 3.5, dimmed: 2 } as const
export const DIMMED_EDGE_OPACITY = 0.35

/** Arrowhead size, in screen-independent graph units. */
export const ARROW_SIZE = 22

/** Gap between arrowheads that reach the same side of one card. */
export const EDGE_PORT_SPACING = 30

/** Attack is dashed so the two relation types differ without relying on color. */
export const EDGE_DASH = { support: undefined, attack: '8 5' } as const

/**
 * Card colors per side: a start-edge accent and a light tint of the side color. Court claims are
 * navy-grey; unknown attribution is dashed and untinted, so it never looks like a party.
 */
export const NODE_SIDE_STYLE: Record<Side, string> = {
  plaintiff: 'border-s-plaintiff bg-[color-mix(in_srgb,var(--color-plaintiff)_7%,white)]',
  defendant: 'border-s-defendant bg-[color-mix(in_srgb,var(--color-defendant)_9%,white)]',
  court: 'border-s-primary-soft bg-[color-mix(in_srgb,var(--color-primary-soft)_7%,white)]',
  unknown: 'border-dashed border-s-muted/60 bg-surface',
}

/** Shown as given when the extractor supplied a level; any other value is shown verbatim. */
export const STRENGTH_LEVEL_LABELS: Record<string, string> = {
  weak: 'חלשה',
  medium: 'בינונית',
  strong: 'חזקה',
}

/** The backend's `unclear_reasons` (qbaf_analysis). Unknown codes are shown as received. */
export const UNCLEAR_REASON_LABELS: Record<string, string> = {
  quote_not_found: 'הציטוט לא אותר במסמך',
  quote_missing: 'לא סופק ציטוט',
  balanced: 'התמיכה וההתקפה על הטענה מאזנות זו את זו',
}

export const SIDE_WARNINGS: Partial<Record<Side, string>> = {
  unknown: 'השרת לא זיהה איזה צד העלה את הטענה.',
  court: 'הטענה שויכה לבית המשפט. לפי חוזה ה־API טענות בית המשפט אינן אמורות להופיע בגרף.',
}

/** Scores are the backend's DF-QuAD values, 0 to 1, shown with this many decimals. */
export const SCORE_DECIMALS = { card: 2, details: 4 } as const

export const SCORE_NOTE = 'הציונים חושבו בשרת (DF-QuAD). הם מודדים עוצמה טיעונית בלבד ואינם הסתברות לזכייה בתיק.'

export const MISMATCH_NOTE =
  'השרת איתר את הציטוט, אך הטקסט במיקום שדווח אינו זהה לו אות באות (למשל ברווחים, בניקוד או בסוג המירכאות), ולכן הוא אינו מסומן במסמך.'

export const BEYOND_PREVIEW_NOTE = 'הציטוט נמצא מעבר לחלק המסמך שמוצג בתצוגה, ולכן אינו מסומן.'

/** React Flow's built-in accessible labels, in Hebrew. */
export const FLOW_ARIA_LABELS = {
  'node.a11yDescription.default': 'לבחירת טענה יש ללחוץ Enter או רווח. Escape מבטל את הבחירה.',
  'node.a11yDescription.keyboardDisabled': 'לבחירת טענה יש ללחוץ Enter או רווח.',
  'node.a11yDescription.ariaLiveMessage': ({ direction, x, y }: { direction: string; x: number; y: number }) =>
    `הטענה הוזזה ${direction}, למיקום ${x}, ${y}`,
  'edge.a11yDescription.default': 'לבחירת קשר יש ללחוץ Enter או רווח. Escape מבטל את הבחירה.',
  'controls.ariaLabel': 'פקדי הגרף',
  'controls.zoomIn.ariaLabel': 'הגדלה',
  'controls.zoomOut.ariaLabel': 'הקטנה',
  'controls.fitView.ariaLabel': 'התאמה לתצוגה',
  'controls.interactive.ariaLabel': 'נעילת הגרף',
  'minimap.ariaLabel': 'מפה מוקטנת של הגרף',
  'handle.ariaLabel': 'נקודת חיבור',
}

/** A calculation that did not converge (qbaf.converged === false): its values are not reliable. */
export const NON_CONVERGED = {
  title: 'החישוב לא התכנס — התוצאות אינן אמינות',
  text: 'השרת דיווח שחישוב העוצמות לא התכנס. העוצמות והנטייה מוצגות כפי שהתקבלו מהשרת, ללא תיקון וללא חישוב בדפדפן, ואין להסיק מהן מסקנה.',
  scoreLabel: 'לא התכנס',
  leaningLabel: 'לא אמינה',
} as const

/** A cycle is a property of the graph, not a failed calculation. */
export const CYCLE_NOTE = {
  converged: 'הגרף מכיל מעגל של קשרים. החישוב התכנס.',
  notConverged: 'הגרף מכיל מעגל של קשרים.',
} as const
