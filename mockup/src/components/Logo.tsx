export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-label="ArguLens AI">
      <rect width="32" height="32" rx="8" fill="#0F172A" />
      <circle cx="15" cy="15" r="9.2" fill="none" stroke="#334155" strokeWidth="1.4" />
      <line x1="21.6" y1="21.6" x2="26" y2="26" stroke="#60A5FA" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="15" y1="9.5" x2="10.5" y2="18" stroke="#4ADE80" strokeWidth="1.6" />
      <line x1="15" y1="9.5" x2="19.5" y2="18" stroke="#F87171" strokeWidth="1.6" strokeDasharray="1.8 1.6" />
      <line x1="10.5" y1="18" x2="19.5" y2="18" stroke="#475569" strokeWidth="1.2" />
      <circle cx="15" cy="9.5" r="2.6" fill="#FFFFFF" />
      <circle cx="10.5" cy="18" r="2.1" fill="#4ADE80" />
      <circle cx="19.5" cy="18" r="2.1" fill="#F87171" />
    </svg>
  );
}
export function LogoWord() {
  return (
    <div className="leading-none">
      <div className="text-[15.5px] font-bold tracking-tight text-ink ltr" style={{ fontFamily: "Inter" }}>ArguLens<span className="text-brand"> AI</span></div>
      <div className="text-[10.5px] text-muted mt-1">ניתוח וסימולציה של טיעונים משפטיים</div>
    </div>
  );
}
