/** Key to the map. Line style and labels repeat what the colours say. */
export function GraphLegend() {
  return (
    <ul aria-label="מקרא" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
      <li className="flex items-center gap-1.5">
        <span className="h-3.5 w-1 rounded-full bg-plaintiff" aria-hidden="true" />
        צד התובע
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-3.5 w-1 rounded-full bg-defendant" aria-hidden="true" />
        צד הנתבע
      </li>
      <li className="flex items-center gap-1.5">
        <span className="w-6 border-t-2 border-support" aria-hidden="true" />
        תומכת
      </li>
      <li className="flex items-center gap-1.5">
        <span className="w-6 border-t-2 border-dashed border-attack" aria-hidden="true" />
        תוקפת
      </li>
      <li>טענה חיוורת אינה מחוברת לטענה המרכזית</li>
      <li>המספר הוא עוצמת הטענה, בין 0 ל־1</li>
    </ul>
  )
}
