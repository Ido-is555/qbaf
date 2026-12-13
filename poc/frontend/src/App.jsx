import React, { useState } from "react";
import GraphView from "./GraphView";

function HighlightedSource({ text, quote }) {
  if (!text) return <p className="muted">אין טקסט מקור להצגה.</p>;
  if (!quote) return <pre className="source-text">{text}</pre>;

  const idx = text.indexOf(quote);
  if (idx === -1) {
    return (
      <div>
        <div className="quote-box">
          <strong>ציטוט משויך:</strong> {quote}
        </div>
        <pre className="source-text">{text}</pre>
      </div>
    );
  }

  const before = text.slice(Math.max(0, idx - 350), idx);
  const match = text.slice(idx, idx + quote.length);
  const after = text.slice(idx + quote.length, idx + quote.length + 350);

  return (
    <div className="source-excerpt">
      {idx > 350 && "..."}
      {before}
      <mark>{match}</mark>
      {after}
      {idx + quote.length + 350 < text.length && "..."}
    </div>
  );
}

export default function App() {
  const [fileMeta, setFileMeta] = useState(null);
  const [rawText, setRawText] = useState("");
  const [qbaf, setQbaf] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");
    setSelectedItem(null);
    setQbaf(null);
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "שגיאה בטעינת הקובץ.");
      }

      setFileMeta({ filename: data.filename, mode: data.mode });
      setRawText(data.raw_text || "");
      if (data.mode === "json" && data.qbaf) {
        setQbaf(data.qbaf);
      }
    } catch (err) {
      setError(err.message);
      setFileMeta(null);
      setRawText("");
    } finally {
      setLoading(false);
    }
  }

  async function handleAnalyze() {
    if (!rawText || !fileMeta) return;
    setError("");
    setLoading(true);
    setSelectedItem(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: fileMeta.filename, text: rawText }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "שגיאה בניתוח המסמך.");
      }
      setQbaf(data.qbaf);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const getNodeById = (id) => qbaf?.nodes?.find((n) => n.id === id);

  // שם המסמך שמוצג מעל הגרף: שם הקובץ, ואם אין - מספרי התיק
  const docTitle =
    fileMeta?.filename ||
    (qbaf?.case_numbers || []).join(", ") ||
    "מסמך ללא שם";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>מערכת QBAF לייצוג חזותי וניתוח דיונים משפטיים</h1>
          <p className="subtitle">
            אב-טיפוס (POC) · חילוץ טיעונים וחישוב עוצמה לפי סמנטיקת DF-QuAD
          </p>
        </div>
        <label className="upload-btn">
          העלאת מסמך (.txt / .json)
          <input
            type="file"
            accept=".txt,.json"
            onChange={handleFileUpload}
            hidden
          />
        </label>
      </header>

      {error && <div className="alert-error">{error}</div>}
      {loading && <div className="alert-loading">מעבד נתונים... אנא המתן</div>}

      {/* מצב פתיחה: עדיין לא הועלה מסמך */}
      {!fileMeta && !qbaf && !loading && (
        <section className="card welcome-card">
          <h2>מתחילים בהעלאת מסמך</h2>
          <p className="welcome-lead">
            המערכת מחלצת את הטיעונים מתוך פסק דין או פרוטוקול דיון, מציגה אותם
            כגרף של טענות וקשרי תמיכה ותקיפה, ומחשבת לכל טענה ציון עוצמה לפי
            סמנטיקת DF-QuAD.
          </p>
          <ul className="welcome-options">
            <li>
              <strong>קובץ טקסט (‎.txt)</strong>
              <span>
                טקסט המסמך המלא. לפני הניתוח אפשר לוודא שהטקסט נטען כראוי.
              </span>
            </li>
            <li>
              <strong>קובץ מתויג (‎.json)</strong>
              <span>גרף QBAF מוכן מראש, שמוצג מיד לאחר הטעינה.</span>
            </li>
          </ul>
          <label className="upload-btn welcome-upload">
            בחירת קובץ להעלאה
            <input
              type="file"
              accept=".txt,.json"
              onChange={handleFileUpload}
              hidden
            />
          </label>
          <p className="muted">
            אפשר גם להשתמש בכפתור ההעלאה שבראש העמוד.
          </p>
        </section>
      )}

      {/* שלב DA05: אימות טקסט לפני חילוץ LLM */}
      {fileMeta?.mode === "txt" && !qbaf && !loading && (
        <section className="card">
          <div className="card-header">
            <h2>אימות טקסט המסמך: {fileMeta.filename}</h2>
            <button className="primary-btn" onClick={handleAnalyze}>
              אשר טקסט והפעל ניתוח QBAF
            </button>
          </div>
          <p className="muted">
            בדוק שהטקסט נטען בצורה תקינה וקריאה לפני שליחתו למודל השפה:
          </p>
          <pre className="text-preview">{rawText}</pre>
        </section>
      )}

      {/* תצוגת הגרף ופאנל הפרטים */}
      {qbaf && (
        <main className="workspace">
          <div className="graph-panel card">
            <div className="doc-heading">
              <span className="doc-heading-label">מסמך פעיל</span>
              <h2 className="doc-heading-title" title={docTitle}>
                <bdi>{docTitle}</bdi>
              </h2>
            </div>
            <div className="case-banner">
              <strong>{(qbaf.case_numbers || []).join(", ")}</strong>
              {qbaf.scope_he && <span> · {qbaf.scope_he}</span>}
              {qbaf.outcome?.result_he && (
                <span className="outcome-badge">
                  הכרעה: {qbaf.outcome.result_he}
                </span>
              )}
            </div>
            <GraphView
              qbaf={qbaf}
              selectedNodeId={
                selectedItem?.kind === "node" ? selectedItem.data.id : null
              }
              onSelectNode={(node) =>
                setSelectedItem({ kind: "node", data: node })
              }
              onSelectEdge={(edge) =>
                setSelectedItem({ kind: "edge", data: edge })
              }
            />
          </div>

          <aside className="inspector-panel card">
            <h2>פרטי בחירה ומקור בטקסט</h2>
            {!selectedItem && (
              <p className="muted">
                לחץ על צומת (טענה) או על קשת (תמיכה/תקיפה) בגרף להצגת פרטים.
              </p>
            )}

            {selectedItem?.kind === "node" && (
              <div className="details-box">
                <div className="detail-row">
                  <span className="label">מזהה ודובר:</span>
                  <strong>
                    {selectedItem.data.id} · {selectedItem.data.speaker_he}
                  </strong>
                </div>
                <div className="detail-row">
                  <span className="label">טענה:</span>
                  <p>{selectedItem.data.claim_he}</p>
                </div>
                <div className="scores-grid">
                  <div className="metric">
                    <span>ציון בסיס</span>
                    <strong>{selectedItem.data.base_score}</strong>
                  </div>
                  <div className="metric">
                    <span>עוצמה סופית (DF-QuAD)</span>
                    <strong>{selectedItem.data.final_score}</strong>
                  </div>
                </div>
                <h3>קטע רלוונטי בטקסט המקור</h3>
                {selectedItem.data.evidence?.quote_he ? (
                  <HighlightedSource
                    text={rawText}
                    quote={selectedItem.data.evidence.quote_he}
                  />
                ) : (
                  <div className="quote-box">
                    הפניה בקובץ המתויג: פסקה{" "}
                    <code>
                      {selectedItem.data.evidence?.paragraph_id || "לא צוין"}
                    </code>{" "}
                    (תווים {selectedItem.data.evidence?.clean_start}–
                    {selectedItem.data.evidence?.clean_end})
                  </div>
                )}
              </div>
            )}

            {selectedItem?.kind === "edge" && (
              <div className="details-box">
                <div className="detail-row">
                  <span className="label">סוג קשר:</span>
                  <strong
                    className={
                      selectedItem.data.type === "support"
                        ? "txt-sup"
                        : "txt-att"
                    }
                  >
                    {selectedItem.data.type === "support"
                      ? "קשר תמיכה (Support)"
                      : "קשר תקיפה (Attack)"}
                  </strong>
                </div>
                <div className="detail-row">
                  <span className="label">
                    טענת מקור ({selectedItem.data.source}):
                  </span>
                  <p>{getNodeById(selectedItem.data.source)?.claim_he}</p>
                </div>
                <div className="detail-row">
                  <span className="label">
                    טענת יעד ({selectedItem.data.target}):
                  </span>
                  <p>{getNodeById(selectedItem.data.target)?.claim_he}</p>
                </div>
              </div>
            )}
          </aside>
        </main>
      )}
    </div>
  );
}
