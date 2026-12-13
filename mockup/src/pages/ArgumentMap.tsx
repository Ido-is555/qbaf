import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Crosshair, Edit3, Expand, FileText, FlaskConical, Maximize2, Minus, Plus, RotateCcw, Route as RouteIcon, Scale, Search, SlidersHorizontal, Swords, Target, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { useApp } from "../state/AppContext";
import ArgGraph, { type GraphApi } from "../components/ArgGraph";
import { Button, Chip, Modal, Segmented, SideChip, SimTag, StrengthBar, Toggle, VerBadge, cx } from "../components/ui";
import { CASE, DOC, EDGES, KIND_LABEL, ROOT, type Argument } from "../data/case";
import { AGENTS } from "../data/sim";
import { CONTRIB, CRITICAL, ORIGINAL, ROOT_ORIG, pathToRoot } from "../engine/model";
import { fmt, fmtDelta } from "../engine/dfquad";
import { kbFor, K_TYPE_LABEL } from "../data/knowledge";
import { verdictOf } from "../components/Verdict";

/* ---------------- Document viewer ---------------- */
function DocViewer({ args, selected, onPick }: { args: Argument[]; selected: string | null; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [zoom, setZoom] = useState(1);
  const pages = useMemo(() => [...new Set(DOC.map((p) => p.page))], []);
  const [page, setPage] = useState(pages[0]);
  const body = useRef<HTMLDivElement>(null);
  const sel = args.find((a) => a.id === selected);
  const selPara = sel ? DOC.find((p) => p.id === sel.paraId) : null;

  useEffect(() => {
    if (!selected) return;
    const el = body.current?.querySelector(`[data-arg="${selected}"]`) as HTMLElement | null;
    if (el) { el.scrollIntoView({ block: "center", behavior: "smooth" }); const p = DOC.find((d) => d.id === sel?.paraId); if (p) setPage(p.page); }
  }, [selected]); // eslint-disable-line

  const goPage = (p: number) => { setPage(p); body.current?.querySelector(`[data-page="${p}"]`)?.scrollIntoView({ block: "start", behavior: "smooth" }); };
  const hits = q.trim() ? DOC.filter((p) => p.text.includes(q.trim())).length : 0;

  const renderText = (pid: string, text: string) => {
    const marks = args.filter((a) => a.paraId === pid && a.quote && text.includes(a.quote)).map((a) => ({ a, i: text.indexOf(a.quote) })).sort((x, y) => x.i - y.i);
    const out: React.ReactNode[] = [];
    let cur = 0;
    const plain = (s: string, k: string) => {
      if (!q.trim() || !s.includes(q.trim())) return <span key={k}>{s}</span>;
      const parts = s.split(q.trim());
      return <span key={k}>{parts.map((p, i) => <React.Fragment key={i}>{p}{i < parts.length - 1 && <span className="bg-yellow-200 dark:bg-yellow-700 rounded-sm">{q.trim()}</span>}</React.Fragment>)}</span>;
    };
    marks.forEach(({ a, i }, k) => {
      if (i < cur) return;
      out.push(plain(text.slice(cur, i), `t${k}`));
      out.push(
        <mark key={a.id} data-arg={a.id} onClick={() => onPick(a.id)} title={`${a.id} · ${a.title}`}
          className={cx("src", a.side === "defense" && "att", selected === a.id && "active")}>
          {a.quote}<sup className="mono text-[9px] text-muted mr-0.5">{a.id}</sup>
        </mark>
      );
      cur = i + a.quote.length;
    });
    out.push(plain(text.slice(cur), "end"));
    return out;
  };

  return (
    <div className="h-full flex flex-col bg-surface border-l border-line" data-tour="doc-panel">
      <div className="px-3.5 pt-3 pb-2.5 border-b border-line space-y-2">
        <div className="flex items-center gap-2">
          <FileText size={15} className="text-muted" />
          <div className="text-[13.5px] font-semibold flex-1">מסמך המקור</div>
          <button onClick={() => setZoom((z) => Math.max(0.85, z - 0.1))} className="w-6 h-6 rounded hover:bg-surface-2 flex items-center justify-center text-muted cursor-pointer" title="הקטן"><Minus size={13} /></button>
          <span className="mono text-[11px] text-muted w-8 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))} className="w-6 h-6 rounded hover:bg-surface-2 flex items-center justify-center text-muted cursor-pointer" title="הגדל"><Plus size={13} /></button>
        </div>
        <div className="relative">
          <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש במסמך" className="w-full h-8 rounded-md border border-line bg-surface-2 pr-8 pl-14 text-[12.5px] outline-none focus:border-brand" />
          {q && <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted mono">{hits} פס'</span>}
        </div>
        <div className="flex items-center justify-between text-[12px]">
          <button onClick={() => goPage(pages[Math.max(0, pages.indexOf(page) - 1)])} className="flex items-center gap-0.5 text-muted hover:text-ink cursor-pointer"><ChevronRight size={14} />הקודם</button>
          <span className="text-muted">עמוד <b className="mono text-ink">{page}</b> מתוך <span className="mono">{CASE.pages}</span></span>
          <button onClick={() => goPage(pages[Math.min(pages.length - 1, pages.indexOf(page) + 1)])} className="flex items-center gap-0.5 text-muted hover:text-ink cursor-pointer">הבא<ChevronLeft size={14} /></button>
        </div>
      </div>
      <div ref={body} className="flex-1 overflow-y-auto px-4 py-3" style={{ fontFamily: "var(--font-he)", fontSize: 13.5 * zoom }}>
        <div className="text-center text-muted text-[0.8em]">בית משפט השלום (בדיוני) · <span className="mono">{CASE.number}</span></div>
        <div className="text-center font-bold mt-1">{CASE.short} — הכרעת דין</div>
        {pages.map((pg) => (
          <div key={pg} data-page={pg}>
            <div className="flex items-center gap-2 my-3 text-[11px] text-faint"><span className="flex-1 h-px bg-line" />עמוד {pg}<span className="flex-1 h-px bg-line" /></div>
            {DOC.filter((p) => p.page === pg).map((p) => (
              <div key={p.id} className={cx("mb-2.5 rounded-md transition-colors", selPara?.id === p.id && "bg-warn/5 -mx-2 px-2 py-1")}>
                {p.heading && <div className="font-bold text-[0.95em] mb-1">{p.heading}</div>}
                <p className="leading-[1.85] text-ink/90"><span className="mono text-[0.78em] text-muted ml-1.5">{p.num}.</span>{renderText(p.id, p.text)}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="px-3.5 py-2 border-t border-line text-[11.5px] text-muted flex items-center gap-1.5">
        {sel && selPara ? <><Target size={12} className="text-warn" />מקור: עמ' <b className="mono text-ink">{selPara.page}</b>, פס' <b className="mono text-ink">{selPara.num}</b> · {sel.id}</> : "לחצו על קטע מודגש כדי לבחור את הטיעון בגרף"}
      </div>
    </div>
  );
}

/* ---------------- Inspector ---------------- */
function Inspector({ edgeId, setEdge }: { edgeId: string | null; setEdge: (id: string | null) => void }) {
  const app = useApp();
  const { selected, select, argById, approved, approve, editArg, go, setScenario, scenario, toast } = app;
  const [modal, setModal] = useState<"edit" | "weight" | "counter" | null>(null);
  const a = selected ? argById(selected) : undefined;
  const [title, setTitle] = useState(""); const [text, setText] = useState(""); const [w, setW] = useState(0.5); const [ct, setCt] = useState("");
  const edge = edgeId ? EDGES.find((e) => e.id === edgeId) : null;

  if (edge) {
    const s = argById(edge.source)!, t = argById(edge.target)!;
    return (
      <div className="p-4 space-y-3 fade-up">
        <div className="text-[11.5px] text-muted">קשר נבחר · <span className="mono">{edge.id}</span></div>
        <Chip color={edge.type === "support" ? "#16A34A" : "#DC2626"}>{edge.type === "support" ? "תמיכה (Support)" : "תקיפה (Attack)"}</Chip>
        {[s, t].map((x, i) => (
          <button key={x.id} onClick={() => { setEdge(null); select(x.id); }} className="w-full text-right rounded-lg border border-line p-2.5 hover:bg-surface-2 cursor-pointer">
            <div className="text-[11px] text-muted">{i === 0 ? "מקור הקשר" : "יעד הקשר"} · <span className="mono">{x.id}</span></div>
            <div className="text-[13px] font-semibold mt-0.5">{x.title}</div>
            <div className="mono text-[12px] mt-1">{fmt(ORIGINAL[x.id])}</div>
          </button>
        ))}
        {edge.note && <div className="rounded-lg border border-warn/30 bg-warn/5 p-2.5 text-[12.5px]"><b className="text-warn">ממצא Critic Agent: </b>{edge.note.replace("Critic Agent: ", "")}</div>}
        <div className="text-[12px] text-muted leading-relaxed">ב-DF-QuAD, עוצמת {s.id} ({fmt(ORIGINAL[s.id])}) נכנסת לפונקציית האגרגציה של {edge.type === "support" ? "התומכים" : "התוקפים"} של {t.id}.</div>
      </div>
    );
  }

  if (!a) {
    const v = verdictOf(ROOT_ORIG);
    return (
      <div className="p-4 space-y-4">
        <div className="text-[13.5px] font-semibold">מפקח הטיעונים</div>
        <div className="rounded-lg border border-dashed border-line p-4 text-center text-[12.5px] text-muted">בחרו טיעון בגרף, קשר בין טיעונים, או קטע מודגש במסמך המקור</div>
        <div className="rounded-lg border border-line p-3">
          <div className="text-[12px] text-muted">הטענה המרכזית</div>
          <div className="text-[13.5px] font-semibold mt-0.5">הנאשם ביצע את העבירה המיוחסת לו</div>
          <div className="flex items-center gap-2 mt-2"><StrengthBar value={ROOT_ORIG} /><span className="mono font-semibold">{fmt(ROOT_ORIG)}</span></div>
          <div className="text-[12px] mt-2 flex items-center gap-1.5" style={{ color: v.color }}><Scale size={13} />{v.label}</div>
        </div>
        <div>
          <div className="text-[12px] text-muted mb-1.5">טיעונים קריטיים</div>
          {CRITICAL.map((id) => (
            <button key={id} onClick={() => select(id)} className="w-full flex items-center gap-2 py-1.5 text-right hover:bg-surface-2 rounded px-1.5 cursor-pointer">
              <span className="mono text-[11px] text-muted w-7">{id}</span><span className="flex-1 text-[12.5px] truncate">{argById(id)!.title}</span>
              <span className={cx("mono text-[11.5px] font-semibold", CONTRIB[id] > 0 ? "text-support" : "text-attack")}>{fmtDelta(CONTRIB[id])}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const sup = EDGES.filter((e) => e.target === a.id && e.type === "support").map((e) => argById(e.source)!);
  const att = EDGES.filter((e) => e.target === a.id && e.type === "attack").map((e) => argById(e.source)!);
  const para = DOC.find((p) => p.id === a.paraId);
  const ag = AGENTS.find((x) => x.id === a.agent)!;
  const contrib = a.id === ROOT ? 0 : CONTRIB[a.id];
  const kb = kbFor(a.id);
  const isApproved = approved[a.id];
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex items-center justify-between py-1.5 border-b border-line/60 last:border-0 text-[12.5px]"><span className="text-muted">{k}</span><span>{v}</span></div>;

  return (
    <div className="p-4 space-y-3.5 fade-up" key={a.id} data-tour="inspector">
      <div className="flex items-center gap-2">
        <span className="mono text-[11.5px] px-1.5 py-0.5 rounded bg-surface-2 font-semibold">ARG-{a.id}</span>
        <SideChip side={a.side} />
        <Chip className="text-muted border-line">{a.id === ROOT ? "מסקנה מרכזית" : KIND_LABEL[a.kind]}</Chip>
        {CRITICAL.includes(a.id) && <Chip color="#DC2626">קריטי</Chip>}
      </div>
      <div>
        <div className="text-[15.5px] font-bold leading-snug" style={{ fontFamily: "var(--font-he)" }}>{a.title}</div>
        <p className="text-[13px] text-ink/80 mt-1.5 leading-relaxed">{a.text}</p>
        <div className="text-[12px] text-muted mt-1">דובר: {a.speaker}</div>
      </div>
      {a.review && !isApproved && <div className="rounded-lg border border-warn/35 bg-warn/5 px-3 py-2 text-[12.5px] text-warn font-medium">הטיעון סומן לבדיקה אנושית על ידי הסוכנים</div>}
      {isApproved && <div className="rounded-lg border border-verified/35 bg-verified/5 px-3 py-2 text-[12.5px] text-verified font-medium flex items-center gap-1.5"><Check size={14} />אושר על ידי המשתמש</div>}

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-surface-2 p-2.5"><div className="text-[11px] text-muted">עוצמה התחלתית τ</div><div className="mono text-[18px] font-semibold">{fmt(a.base)}</div></div>
        <div className="rounded-lg bg-surface-2 p-2.5"><div className="text-[11px] text-muted">עוצמה מחושבת σ</div><div className="mono text-[18px] font-semibold">{fmt(ORIGINAL[a.id])}</div></div>
      </div>
      <div>
        <Row k="Extraction Confidence" v={<span className="mono">{fmt(a.confidence)}</span>} />
        <Row k="סטטוס אימות" v={<VerBadge v={a.verification} />} />
        <Row k="מקור במסמך" v={para ? <span>עמ' <b className="mono">{para.page}</b> · פס' <b className="mono">{para.num}</b></span> : "—"} />
        <Row k="סוכן מקור" v={<span className="ltr font-medium" style={{ color: ag.color }}>{ag.name}</span>} />
        {a.id !== ROOT && <Row k="השפעה על המסקנה" v={<span className={cx("mono font-semibold", contrib > 0 ? "text-support" : "text-attack")}>{fmtDelta(contrib)}</span>} />}
      </div>
      {a.id !== ROOT && <div className="text-[11px] text-muted -mt-2">השפעה = עוצמת הטענה המרכזית עם הטיעון פחות עוצמתה בלעדיו (חישוב מקומי).</div>}

      {[{ l: "טיעונים תומכים", list: sup, c: "#16A34A" }, { l: "טיעונים תוקפים", list: att, c: "#DC2626" }].map((g) => (
        <div key={g.l}>
          <div className="text-[12px] font-semibold mb-1 flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: g.c }} />{g.l} <span className="mono text-muted">({g.list.length})</span></div>
          {g.list.length === 0 && <div className="text-[12px] text-faint pr-3.5">אין</div>}
          {g.list.map((x) => (
            <button key={x.id} onClick={() => select(x.id)} className="w-full flex items-center gap-2 py-1 pr-3.5 text-right hover:bg-surface-2 rounded cursor-pointer">
              <span className="mono text-[11px] text-muted w-7">{x.id}</span><span className="flex-1 text-[12.5px] truncate">{x.title}</span><span className="mono text-[11.5px]">{fmt(ORIGINAL[x.id])}</span>
            </button>
          ))}
        </div>
      ))}

      {kb.length > 0 && (
        <div>
          <div className="text-[12px] font-semibold mb-1 flex items-center gap-1.5 text-[#0891B2]"><Scale size={12} />בסיס נורמטיבי <span className="mono text-muted">({kb.length})</span></div>
          {kb.map((k) => (
            <button key={k.id} onClick={() => go("knowledge")} className="w-full text-right rounded-md border border-line px-2.5 py-1.5 mb-1 hover:bg-surface-2 cursor-pointer">
              <div className="text-[12.5px] font-medium">{k.title}</div><div className="text-[11px] text-muted">{K_TYPE_LABEL[k.type]} · {k.cite}</div>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-1.5 pt-1">
        <Button size="sm" icon={<Edit3 size={13} />} onClick={() => { setTitle(a.title); setText(a.text); setModal("edit"); }}>עריכת טיעון</Button>
        <Button size="sm" icon={<FileText size={13} />} onClick={() => { const el = document.querySelector(`[data-arg="${a.id}"]`); el?.scrollIntoView({ block: "center", behavior: "smooth" }); toast(para ? `מקור: עמ' ${para.page}, פס' ${para.num}` : "אין מקור במסמך"); }}>הצג מקור</Button>
        <Button size="sm" icon={<Trash2 size={13} />} disabled={a.id === ROOT} onClick={() => { setScenario({ ...scenario, removed: [...new Set([...scenario.removed, a.id])] }); toast(`${a.id} הוסר בסימולציה — עוברים ל-What-If`, "info"); go("whatif"); }}>הסר בסימולציה</Button>
        <Button size="sm" icon={<SlidersHorizontal size={13} />} onClick={() => { setW(scenario.overrides[a.id] ?? a.base); setModal("weight"); }}>שנה משקל</Button>
        <Button size="sm" icon={<Swords size={13} />} onClick={() => { setCt(""); setModal("counter"); }}>הוסף טיעון נגד</Button>
        <Button size="sm" variant={isApproved ? "subtle" : "primary"} icon={<Check size={13} />} disabled={isApproved} onClick={() => { approve(a.id); toast(`הטיעון ${a.id} אושר`, "success"); }}>{isApproved ? "אושר" : "אשר טיעון"}</Button>
      </div>

      <Modal open={modal === "edit"} onClose={() => setModal(null)} title={`עריכת טיעון ${a.id}`}
        footer={<><Button variant="primary" onClick={() => { editArg(a.id, { title, text }); setModal(null); toast("הטיעון עודכן בכל המסכים", "success"); }}>שמור</Button><Button onClick={() => setModal(null)}>ביטול</Button></>}>
        <label className="block text-[12.5px] text-muted">כותרת<input value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1 w-full h-9 rounded-lg border border-line bg-surface px-3 text-[13.5px] text-ink outline-none focus:border-brand" /></label>
        <label className="block text-[12.5px] text-muted mt-3">טקסט מלא<textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} className="mt-1 w-full rounded-lg border border-line bg-surface p-3 text-[13.5px] text-ink outline-none focus:border-brand" /></label>
        <div className="text-[12px] text-muted mt-2">עריכת הנוסח אינה משנה את המבנה המתמטי. לשינוי משקל השתמשו ב"שנה משקל".</div>
      </Modal>
      <Modal open={modal === "weight"} onClose={() => setModal(null)} title={`שינוי משקל בסיס — ${a.id}`}
        footer={<><Button variant="agent" onClick={() => { setScenario({ ...scenario, overrides: { ...scenario.overrides, [a.id]: w } }); setModal(null); go("whatif"); }}>החל בסימולציה</Button><Button onClick={() => setModal(null)}>ביטול</Button></>}>
        <div className="flex items-center gap-3"><input type="range" min={0} max={1} step={0.01} value={w} onChange={(e) => setW(Number(e.target.value))} className="flex-1" /><span className="mono text-[18px] font-semibold w-12">{fmt(w)}</span></div>
        <div className="text-[12.5px] text-muted mt-2">המקור: <span className="mono">{fmt(a.base)}</span>. השינוי יחול על גרף הסימולציה בלבד — הגרף המקורי נשאר ללא שינוי.</div>
      </Modal>
      <Modal open={modal === "counter"} onClose={() => setModal(null)} title={`הוספת טיעון נגד ל-${a.id}`}
        footer={<><Button variant="agent" disabled={!ct.trim()} onClick={() => { const id = `H${scenario.hypos.length + 1}`; setScenario({ ...scenario, hypos: [...scenario.hypos, { id, title: ct.trim(), target: a.id, type: "attack", base: 0.5 }] }); setModal(null); toast(`נוסף טיעון היפותטי ${id}`, "info"); go("whatif"); }}>הוסף לסימולציה</Button><Button onClick={() => setModal(null)}>ביטול</Button></>}>
        <input value={ct} onChange={(e) => setCt(e.target.value)} placeholder="לדוגמה: עד נוסף מסר כי ראה אדם אחר" className="w-full h-9 rounded-lg border border-line bg-surface px-3 text-[13.5px] text-ink outline-none focus:border-brand" />
        <div className="text-[12.5px] text-muted mt-2">הטיעון יסומן כהיפותטי (קו סגול מקווקו) וייכנס לסימולציה עם משקל בסיס 0.50.</div>
      </Modal>
    </div>
  );
}

/* ---------------- Page ---------------- */
export default function ArgumentMap() {
  const { args, selected, select, approved, go } = useApp();
  const [edge, setEdge] = useState<string | null>(null);
  const [side, setSide] = useState<"all" | "prosecution" | "defense">("all");
  const [edgeFilter, setEdgeFilter] = useState<"all" | "support" | "attack">("all");
  const [critical, setCritical] = useState(false);
  const [scores, setScores] = useState(true);
  const [connected, setConnected] = useState(true);
  const [trace, setTrace] = useState(false);
  const [q, setQ] = useState("");
  const [layoutKey, setLayoutKey] = useState(0);
  const api = useRef<GraphApi | null>(null);
  const wrap = useRef<HTMLDivElement>(null);

  const dim = useMemo(() => {
    const s = new Set<string>();
    args.forEach((a) => {
      if (a.id === ROOT) return;
      if (side !== "all" && a.side !== side) s.add(a.id);
      if (critical && !CRITICAL.includes(a.id)) s.add(a.id);
      if (q.trim() && !(a.title + a.text + a.id).includes(q.trim())) s.add(a.id);
    });
    return s;
  }, [args, side, critical, q]);

  const { hlNodes, hlEdges } = useMemo(() => {
    if (!selected) return { hlNodes: undefined, hlEdges: undefined };
    if (trace) { const p = pathToRoot(selected); return { hlNodes: p.nodes, hlEdges: p.edges }; }
    if (!connected) return { hlNodes: undefined, hlEdges: undefined };
    const n = new Set([selected]); const e = new Set<string>();
    EDGES.forEach((x) => { if (x.source === selected || x.target === selected) { n.add(x.source); n.add(x.target); e.add(x.id); } });
    return { hlNodes: n, hlEdges: e };
  }, [selected, trace, connected]);

  const v = verdictOf(ROOT_ORIG);
  const toolBtn = "w-8 h-8 rounded-md flex items-center justify-center text-muted hover:bg-surface-2 hover:text-ink cursor-pointer";

  return (
    <div className="h-full grid grid-cols-[clamp(230px,21vw,300px)_minmax(0,1fr)_clamp(250px,22vw,320px)] grid-rows-[minmax(0,1fr)] overflow-hidden">
      <DocViewer args={args} selected={selected} onPick={(id) => { setEdge(null); select(id); api.current?.focus([id]); }} />

      <div ref={wrap} className="relative min-w-0 flex flex-col bg-bg">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-line bg-surface flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש טיעון" className="w-40 h-8 rounded-md border border-line bg-surface-2 pr-8 pl-2 text-[12.5px] outline-none focus:border-brand" />
          </div>
          <Segmented size="sm" value={side} onChange={setSide} options={[{ value: "all", label: "הכל" }, { value: "prosecution", label: "תביעה" }, { value: "defense", label: "הגנה" }]} />
          <Segmented size="sm" value={edgeFilter} onChange={setEdgeFilter} options={[{ value: "all", label: "כל הקשרים" }, { value: "support", label: "תמיכה" }, { value: "attack", label: "תקיפה" }]} />
          <Toggle on={critical} onChange={setCritical} label="קריטיים" />
          <Toggle on={scores} onChange={setScores} label="ציונים" />
          <span className="flex-1" />
          <div className="flex items-center rounded-lg border border-line bg-surface">
            <button className={toolBtn} title="הגדל" onClick={() => api.current?.zoomIn()}><ZoomIn size={15} /></button>
            <button className={toolBtn} title="הקטן" onClick={() => api.current?.zoomOut()}><ZoomOut size={15} /></button>
            <button className={toolBtn} title="התאם למסך" onClick={() => api.current?.fit()}><Maximize2 size={15} /></button>
            <button className={toolBtn} title="מסך מלא" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())}><Expand size={15} /></button>
            <button className={toolBtn} title="איפוס פריסה" onClick={() => setLayoutKey((k) => k + 1)}><RotateCcw size={15} /></button>
            <button className={cx(toolBtn, !selected && "opacity-40")} title="מיקוד בטיעון הנבחר" onClick={() => selected && api.current?.focus([...(hlNodes ?? new Set([selected]))])}><Crosshair size={15} /></button>
            <button className={cx(toolBtn, trace && "bg-brand/10 text-brand")} title="מעקב נתיב השפעה לטענה המרכזית" onClick={() => setTrace((t) => !t)}><RouteIcon size={15} /></button>
          </div>
        </div>

        <div className="flex-1 min-h-0 relative" data-tour="graph">
          <ArgGraph fitMinZoom={0.62} args={args} edges={EDGES} strengths={ORIGINAL} selected={selected} onSelect={(id) => select(id)} selectedEdge={edge} onEdgeSelect={setEdge}
            dim={dim} highlightNodes={hlNodes} highlightEdges={hlEdges} showScores={scores} collapsible layoutKey={layoutKey} apiRef={api}
            approved={approved} critical={CRITICAL} edgeFilter={edgeFilter} />

          <div className="absolute top-3 right-3 card px-3 py-2 flex items-center gap-3 no-print">
            <div><div className="text-[11px] text-muted">עוצמת הטענה המרכזית</div><div className="mono text-[18px] font-semibold leading-tight">{fmt(ROOT_ORIG)}</div></div>
            <div className="w-px h-8 bg-line" />
            <div className="text-[12px] font-semibold flex items-center gap-1.5" style={{ color: v.color }}><Scale size={14} />{v.short}</div>
            <SimTag kind="math" />
          </div>
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <Toggle on={connected} onChange={setConnected} label={<span className="text-[12px] text-muted">הדגש קשורים</span>} />
            <Button size="sm" variant="secondary" icon={<FlaskConical size={13} />} onClick={() => go("whatif")}>פתח בסימולטור</Button>
          </div>

          <div className="absolute bottom-3 right-3 card px-3 py-2.5 text-[11.5px] space-y-1.5 no-print">
            <div className="font-semibold text-[12px] mb-0.5">מקרא</div>
            <div className="flex items-center gap-2"><svg width="26" height="8"><line x1="0" y1="4" x2="26" y2="4" stroke="#16A34A" strokeWidth="2.2" /></svg>תמיכה</div>
            <div className="flex items-center gap-2"><svg width="26" height="8"><line x1="0" y1="4" x2="26" y2="4" stroke="#DC2626" strokeWidth="2.2" strokeDasharray="5 3" /></svg>תקיפה</div>
            <div className="flex items-center gap-2"><span className="w-[26px] h-3 rounded border-2 border-dashed border-hypo" />היפותטי</div>
            <div className="flex items-center gap-2"><span className="w-[26px] h-3 rounded border-[1.5px] border-warn" />דורש בדיקה אנושית</div>
            <div className="flex items-center gap-2"><span className="w-[26px] h-3 rounded ring-2 ring-brand" />טיעון נבחר</div>
            <div className="flex items-center gap-2"><span className="w-1 h-3 rounded bg-attack" /><span className="w-1 h-3 rounded bg-brand -mr-1" />צד: תביעה / הגנה</div>
          </div>
        </div>
      </div>

      <div className="bg-surface border-r border-line overflow-y-auto">
        <Inspector edgeId={edge} setEdge={setEdge} />
      </div>
    </div>
  );
}
