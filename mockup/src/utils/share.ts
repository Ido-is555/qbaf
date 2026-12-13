// The mock runs both locally and embedded in a sandboxed viewer (hosted link).
// Inside the sandbox, file downloads and window.print are blocked, so fall back to the clipboard.
export const HOSTED = (() => { try { return window.self !== window.top; } catch { return true; } })();

type Toast = (msg: string, kind?: "success" | "info" | "warn") => void;

// Hosted viewer: files are saved through the viewer's "downloads" capability (when granted).
type Downloads = { save: (r: { filename: string; data: string }) => Promise<unknown> };
let downloads: Downloads | null = null;
if (HOSTED) {
  const c = (window as unknown as { claude?: { use?: (n: string) => Promise<Downloads | null> } }).claude;
  c?.use?.("downloads").then((d) => { downloads = d; }, () => {});
}

export async function saveText(name: string, text: string, mime: string, toast?: Toast, what = "הקובץ") {
  if (!HOSTED) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement("a"); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
    toast?.(`${what} ירד למחשב`, "success");
    return;
  }
  if (downloads) {
    try { await downloads.save({ filename: name, data: text }); toast?.(`${what} נשמר`, "success"); return; }
    catch (e) { if ((e as { code?: string })?.code === "declined") { toast?.("השמירה בוטלה", "info"); return; } }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast?.(`${what} הועתק ללוח (בגרסה המקוונת אין הורדת קבצים)`, "success");
  } catch {
    toast?.("בגרסה המקוונת אין הורדת קבצים. הריצו את ה-Mock מקומית כדי לייצא", "warn");
  }
}

export function printPage(toast?: Toast) {
  if (HOSTED) { toast?.("בגרסה המקוונת ההדפסה חסומה. הריצו את ה-Mock מקומית כדי להדפיס או לשמור PDF", "warn"); return; }
  window.print();
}
