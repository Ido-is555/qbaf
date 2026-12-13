import { useState } from "react";
import { FolderOpen, Plus, Search } from "lucide-react";
import { useApp } from "../state/AppContext";
import { Button, Card, Chip, Modal, PageHeader, Segmented, cx } from "../components/ui";
import { CASES, CASE_STATUS, type CaseRow } from "../data/case";

export default function Cases() {
  const { go, status } = useApp();
  const [q, setQ] = useState("");
  const [f, setF] = useState<"all" | CaseRow["status"]>("all");
  const [preview, setPreview] = useState<CaseRow | null>(null);
  const rows = CASES.map((c) => (c.demo && status === "running" ? { ...c, status: "running" as const } : c))
    .filter((c) => (f === "all" || c.status === f) && (c.name + c.number).includes(q));
  return (
    <div>
      <PageHeader title="התיקים שלי" sub="כל התיקים במערכת — בגרסת ההדגמה כל התיקים בדיוניים" actions={<Button variant="primary" icon={<Plus size={16} />} onClick={() => go("new")}>ניתוח תיק חדש</Button>} />
      <Card pad={false}>
        <div className="flex items-center gap-3 p-3 border-b border-line">
          <div className="relative w-72">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש לפי שם או מספר תיק" className="w-full h-9 rounded-lg border border-line bg-surface-2 pr-9 pl-3 text-[13px] outline-none focus:border-brand" />
          </div>
          <Segmented value={f} onChange={setF} size="sm" options={[{ value: "all", label: "הכל" }, { value: "done", label: "הושלם" }, { value: "review", label: "לבדיקה" }, { value: "running", label: "בניתוח" }, { value: "queued", label: "בתור" }]} />
          <span className="flex-1" /><span className="text-[12.5px] text-muted mono">{rows.length} תיקים</span>
        </div>
        <table className="w-full text-[13px]">
          <thead><tr className="text-[11.5px] text-muted border-b border-line">
            {["שם התיק", "מס' תיק", "ערכאה", "אורך מסמך", "טיעונים", "ממצאים קריטיים", "סטטוס", "עדכון אחרון", ""].map((h) => <th key={h} className="text-right font-medium px-4 py-2.5">{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-line/60 last:border-0 hover:bg-surface-2/60">
                <td className="px-4 py-3 font-medium">{c.name}{c.demo && <Chip className="mr-2 text-brand border-brand/30 bg-brand/5">תיק הדגמה</Chip>}</td>
                <td className="px-4 mono text-[12px] text-muted">{c.number}</td>
                <td className="px-4 text-muted">{c.court}</td>
                <td className="px-4 mono">{c.pages} עמ'</td>
                <td className="px-4 mono">{c.args ?? "—"}</td>
                <td className="px-4 mono">{c.critical ?? "—"}</td>
                <td className="px-4"><span className={cx("inline-flex items-center h-6 px-2 rounded-md border text-[11.5px] font-medium", CASE_STATUS[c.status].cls)}>{CASE_STATUS[c.status].label}</span></td>
                <td className="px-4 text-muted text-[12.5px]">{c.updated}</td>
                <td className="px-4 text-left"><Button size="sm" onClick={() => (c.demo ? go("map") : setPreview(c))}>פתח תיק</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name}
        footer={<><Button variant="primary" onClick={() => { setPreview(null); go("map"); }}>פתח את תיק ההדגמה</Button><Button onClick={() => setPreview(null)}>סגור</Button></>}>
        {preview && (
          <div className="space-y-3 text-[13.5px]">
            <div className="grid grid-cols-3 gap-3">
              {[["מס' תיק", preview.number], ["אורך", `${preview.pages} עמ'`], ["טיעונים", preview.args ?? "—"]].map(([k, v]) => (
                <div key={k as string} className="rounded-lg bg-surface-2 p-2.5"><div className="text-[11.5px] text-muted">{k}</div><div className="mono font-semibold mt-0.5">{v}</div></div>
              ))}
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-line p-3 text-muted"><FolderOpen size={16} className="mt-0.5 shrink-0" />בגרסת ההדגמה זמין ניתוח מלא ואינטראקטיבי לתיק DEMO-2026-001 בלבד. שאר התיקים מוצגים כדי להמחיש את ניהול התיקים במערכת.</div>
          </div>
        )}
      </Modal>
    </div>
  );
}
