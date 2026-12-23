interface SectionHeaderProps {
  id?: string
  title: string
  description?: string
}

/** Heading block for a content section within a page. */
export function SectionHeader({ id, title, description }: SectionHeaderProps) {
  return (
    <div className="mb-3">
      <h2 id={id} className="text-base font-semibold text-text">
        {title}
      </h2>
      {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
    </div>
  )
}
