import { ArrowLeft, Scale } from 'lucide-react'
import { ROUTES } from '../../constants/routes'
import { ButtonLink } from '../common/Button'

export function AnalysisHero() {
  return (
    <section
      aria-labelledby="analysis-hero-title"
      className="relative flex flex-col justify-center overflow-hidden rounded-xl bg-primary px-7 py-7 text-white shadow-card lg:min-h-52 lg:px-8"
    >
      <Scale
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-8 end-8 size-40 text-white/5"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-medium text-white/60">ניתוח תיק</p>
          <h2 id="analysis-hero-title" className="mt-1.5 text-2xl font-bold lg:text-hero-title">
            התחילו ניתוח חדש של פסק דין
          </h2>
          <p className="mt-2 text-[0.9375rem] leading-6 text-white/75">
            העלו פסק דין, והמערכת תזהה את הטענות והראיות של הצדדים ותבנה מהן מפת טיעונים
            שבה ניתן לבחון את עוצמתה של כל טענה.
          </p>
        </div>

        <div className="shrink-0">
          <ButtonLink to={ROUTES.newAnalysis} variant="inverse" icon={ArrowLeft}>
            ניתוח תיק חדש
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}
