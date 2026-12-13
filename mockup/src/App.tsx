import { useEffect } from "react";
import { useApp } from "./state/AppContext";
import Sidebar from "./layout/Sidebar";
import Topbar from "./layout/Topbar";
import { Toasts } from "./components/ui";
import Dashboard from "./pages/Dashboard";
import Cases from "./pages/Cases";
import NewAnalysis from "./pages/NewAnalysis";
import Agents from "./pages/Agents";
import ArgumentMap from "./pages/ArgumentMap";
import Evidence from "./pages/Evidence";
import Knowledge from "./pages/Knowledge";
import Strategy from "./pages/Strategy";
import WhatIf from "./pages/WhatIf";
import Sensitivity from "./pages/Sensitivity";
import Report from "./pages/Report";
import Settings from "./pages/Settings";
import Tour from "./components/Tour";
import FeedbackPanel from "./components/FeedbackPanel";

const PAGES = { dashboard: Dashboard, cases: Cases, new: NewAnalysis, agents: Agents, map: ArgumentMap, evidence: Evidence, knowledge: Knowledge, strategy: Strategy, whatif: WhatIf, sensitivity: Sensitivity, report: Report, settings: Settings };
const FULL_BLEED = new Set(["map"]);

export default function App() {
  const { route, setCollapsed } = useApp();
  const Page = PAGES[route];
  // graph-heavy screens get the full width: collapse the side menu there automatically
  useEffect(() => { setCollapsed(route === "map" || route === "whatif"); }, [route]); // eslint-disable-line
  return (
    <div className="app-shell h-full flex overflow-hidden" dir="rtl">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar />
        <main className={FULL_BLEED.has(route) ? "flex-1 min-h-0 overflow-hidden" : "flex-1 min-h-0 overflow-y-auto"}>
          <div key={route} className={FULL_BLEED.has(route) ? "h-full fade-up" : "max-w-[1560px] mx-auto px-7 py-6 fade-up"}>
            <Page />
          </div>
        </main>
      </div>
      <Toasts />
      <FeedbackPanel />
      <Tour />
    </div>
  );
}
