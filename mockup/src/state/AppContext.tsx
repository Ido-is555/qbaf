import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { ARGS, type Argument } from "../data/case";
import { RUN_TOTAL } from "../data/sim";
import type { Route } from "../data/features";
import { EMPTY, PRESETS, run, type Scenario } from "../engine/model";
import { TOOL_STEPS, type QId } from "../data/strategy";

export type ToastKind = "info" | "success" | "warn" | "error";
export interface Toast { id: number; text: string; kind: ToastKind }
export interface SavedScenario { id: string; name: string; sc: Scenario; root: number; at: string }
export interface StrategyMsg { id: number; qid: QId; step: number; done: boolean }
export type Priority = "must" | "nice" | "no";
export interface FeedbackEntry { priority?: Priority; note?: string }
export type DocMode = "existing" | "new";

interface Ctx {
  route: Route; go: (r: Route) => void;
  dark: boolean; toggleDark: () => void;
  collapsed: boolean; setCollapsed: (v: boolean) => void;
  // case loading
  sampleLoaded: boolean; loadSample: () => void; userFile: string | null; setUserFile: (f: string | null) => void;
  docMode: DocMode; setDocMode: (m: DocMode) => void;
  analysisMode: "quick" | "full" | "deep"; setAnalysisMode: (m: "quick" | "full" | "deep") => void;
  enabledAgents: Record<string, boolean>; toggleAgent: (id: string) => void;
  // analysis runtime
  status: "idle" | "running" | "paused" | "done"; elapsed: number; startClock: number;
  start: () => void; pause: () => void; resume: () => void; skip: () => void; restart: () => void;
  speed: number; setSpeed: (s: number) => void;
  // arguments
  args: Argument[]; argById: (id: string) => Argument | undefined;
  editArg: (id: string, patch: Partial<Pick<Argument, "title" | "text">>) => void;
  approved: Record<string, boolean>; approve: (id: string) => void;
  selected: string | null; select: (id: string | null) => void;
  // scenario
  scenario: Scenario; setScenario: (sc: Scenario, label?: string) => void; undo: () => void; canUndo: boolean;
  resetScenario: () => void; applyPreset: (id: string) => void; activePreset: string | null;
  modified: Record<string, number>; pulseKey: number; pulse: () => void;
  saved: SavedScenario[]; saveScenario: (name: string) => void; deleteSaved: (id: string) => void;
  // evidence & report
  evDecision: Record<string, "approved" | "rejected">; setEvDecision: (id: string, d: "approved" | "rejected") => void;
  depStatus: "pending" | "confirmed" | "rejected"; setDepStatus: (s: "pending" | "confirmed" | "rejected") => void;
  reportItems: string[]; addToReport: (id: string) => void;
  // strategy
  thread: StrategyMsg[]; ask: (q: QId) => void; clearThread: () => void;
  // ui
  toasts: Toast[]; toast: (text: string, kind?: ToastKind) => void;
  tourActive: boolean; tourStep: number; setTourStep: (n: number) => void; startTour: () => void; endTour: () => void;
  feedback: Record<string, FeedbackEntry>; setFeedback: (id: string, e: FeedbackEntry) => void;
  feedbackOpen: boolean; setFeedbackOpen: (v: boolean) => void;
  resetDemo: () => void;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
};

const LS = { saved: "argulens.saved", feedback: "argulens.feedback", dark: "argulens.dark" };
const readLS = <T,>(k: string, fb: T): T => {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fb; } catch { return fb; }
};
function store(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable (sandboxed viewer) */ }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<Route>("dashboard");
  const [dark, setDark] = useState<boolean>(() => readLS(LS.dark, false));
  const [collapsed, setCollapsed] = useState(false);
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const [userFile, setUserFile] = useState<string | null>(null);
  const [docMode, setDocMode] = useState<DocMode>("existing");
  const [analysisMode, setAnalysisMode] = useState<"quick" | "full" | "deep">("full");
  const [enabledAgents, setEnabled] = useState<Record<string, boolean>>({ prosecution: true, defense: true, evidence: true, legal: true, critic: true, strategy: true });

  const [status, setStatus] = useState<Ctx["status"]>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [startClock, setStartClock] = useState(() => Date.now());
  const [speed, setSpeed] = useState(1);

  const [edits, setEdits] = useState<Record<string, Partial<Argument>>>({});
  const [approved, setApproved] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string | null>(null);

  const [scenario, setScenarioRaw] = useState<Scenario>(EMPTY);
  const [history, setHistory] = useState<Scenario[]>([]);
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [saved, setSaved] = useState<SavedScenario[]>(() => readLS<(SavedScenario & { sc: { hypos?: unknown[] } })[]>(LS.saved, []).filter((s) => !s.sc.hypos?.length));

  const [evDecision, setEvDec] = useState<Record<string, "approved" | "rejected">>({});
  const [depStatus, setDepStatus] = useState<Ctx["depStatus"]>("pending");
  const [reportItems, setReportItems] = useState<string[]>([]);
  const [thread, setThread] = useState<StrategyMsg[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [feedback, setFb] = useState<Record<string, FeedbackEntry>>(() => readLS(LS.feedback, {}));
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => { document.documentElement.classList.toggle("dark", dark); store(LS.dark, dark); }, [dark]);
  useEffect(() => { store(LS.saved, saved); }, [saved]);
  useEffect(() => { store(LS.feedback, feedback); }, [feedback]);

  const toastId = useRef(1);
  const toast = useCallback((text: string, kind: ToastKind = "info") => {
    const id = toastId.current++;
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  // analysis timer
  useEffect(() => {
    if (status !== "running") return;
    const h = setInterval(() => {
      setElapsed((e) => {
        const n = e + 100 * speed;
        if (n >= RUN_TOTAL) { setStatus("done"); return RUN_TOTAL; }
        return n;
      });
    }, 100);
    return () => clearInterval(h);
  }, [status, speed]);
  const prevStatus = useRef(status);
  useEffect(() => {
    if (prevStatus.current !== "done" && status === "done") toast("הניתוח הושלם — הגרף והממצאים זמינים", "success");
    prevStatus.current = status;
  }, [status, toast]);

  const start = useCallback(() => { setElapsed(0); setStartClock(Date.now()); setStatus("running"); }, []);
  const pause = useCallback(() => setStatus((s) => (s === "running" ? "paused" : s)), []);
  const resume = useCallback(() => setStatus((s) => (s === "paused" ? "running" : s)), []);
  const skip = useCallback(() => { setElapsed(RUN_TOTAL); setStatus("done"); }, []);
  const restart = useCallback(() => { setElapsed(0); setStartClock(Date.now()); setStatus("running"); }, []);

  const args = useMemo(() => ARGS.map((a) => ({ ...a, ...edits[a.id] })), [edits]);
  const argById = useCallback((id: string) => args.find((a) => a.id === id), [args]);
  const editArg = useCallback((id: string, patch: Partial<Argument>) => setEdits((e) => ({ ...e, [id]: { ...e[id], ...patch } })), []);
  const approve = useCallback((id: string) => setApproved((a) => ({ ...a, [id]: true })), []);

  const setScenario = useCallback((sc: Scenario) => {
    setHistory((h) => [...h.slice(-30), scenario]);
    setScenarioRaw(sc);
    setActivePreset(null);
  }, [scenario]);
  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h;
      setScenarioRaw(h[h.length - 1]);
      setActivePreset(null);
      return h.slice(0, -1);
    });
  }, []);
  const resetScenario = useCallback(() => { setHistory((h) => [...h, scenario]); setScenarioRaw(EMPTY); setActivePreset(null); }, [scenario]);
  const pulse = useCallback(() => setPulseKey((k) => k + 1), []);
  const applyPreset = useCallback((id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setHistory((h) => [...h, scenario]);
    setScenarioRaw({ removed: [...p.removed], overrides: { ...p.overrides } });
    setActivePreset(id);
    setPulseKey((k) => k + 1);
  }, [scenario]);
  const modified = useMemo(() => run(scenario), [scenario]);
  const saveScenario = useCallback((name: string) => {
    const root = modified["C0"] ?? 0;
    setSaved((s) => [...s, { id: `s${Date.now()}`, name, sc: scenario, root, at: new Date().toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" }) }]);
  }, [scenario, modified]);
  const deleteSaved = useCallback((id: string) => setSaved((s) => s.filter((x) => x.id !== id)), []);

  const setEvDecision = useCallback((id: string, d: "approved" | "rejected") => setEvDec((x) => ({ ...x, [id]: d })), []);
  const addToReport = useCallback((id: string) => setReportItems((r) => (r.includes(id) ? r : [...r, id])), []);

  const msgId = useRef(1);
  const ask = useCallback((qid: QId) => {
    const id = msgId.current++;
    setThread((t) => [...t, { id, qid, step: 0, done: false }]);
    TOOL_STEPS.forEach((_, i) => {
      setTimeout(() => setThread((t) => t.map((m) => (m.id === id ? { ...m, step: i + 1, done: i + 1 === TOOL_STEPS.length } : m))), 420 * (i + 1));
    });
  }, []);
  const clearThread = useCallback(() => setThread([]), []);

  const setFeedback = useCallback((id: string, e: FeedbackEntry) => setFb((f) => ({ ...f, [id]: { ...f[id], ...e } })), []);

  const resetDemo = useCallback(() => {
    setStatus("idle"); setElapsed(0); setEdits({}); setApproved({}); setSelected(null);
    setScenarioRaw(EMPTY); setHistory([]); setActivePreset(null); setEvDec({}); setDepStatus("pending");
    setReportItems([]); setThread([]); setSampleLoaded(false); setUserFile(null);
    setSaved([]);
  }, []);

  const value: Ctx = {
    route, go: (r) => { setRoute(r); document.querySelector("main")?.scrollTo({ top: 0 }); },
    dark, toggleDark: () => setDark((d) => !d), collapsed, setCollapsed,
    sampleLoaded, loadSample: () => { setSampleLoaded(true); setUserFile(null); }, userFile, setUserFile,
    docMode, setDocMode, analysisMode, setAnalysisMode,
    enabledAgents, toggleAgent: (id) => setEnabled((e) => ({ ...e, [id]: !e[id] })),
    status, elapsed, startClock, start, pause, resume, skip, restart, speed, setSpeed,
    args, argById, editArg, approved, approve, selected, select: setSelected,
    scenario, setScenario, undo, canUndo: history.length > 0, resetScenario, applyPreset, activePreset,
    modified, pulseKey, pulse, saved, saveScenario, deleteSaved,
    evDecision, setEvDecision, depStatus, setDepStatus, reportItems, addToReport,
    thread, ask, clearThread, toasts, toast,
    tourActive, tourStep, setTourStep, startTour: () => { setTourStep(0); setTourActive(true); }, endTour: () => setTourActive(false),
    feedback, setFeedback, feedbackOpen, setFeedbackOpen, resetDemo,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
