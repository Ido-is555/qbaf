import React from "react";
import ReactDOM from "react-dom/client";
// only the Hebrew and Latin subsets are needed
import "@fontsource/heebo/hebrew-400.css";
import "@fontsource/heebo/latin-400.css";
import "@fontsource/heebo/hebrew-500.css";
import "@fontsource/heebo/latin-500.css";
import "@fontsource/heebo/hebrew-600.css";
import "@fontsource/heebo/latin-600.css";
import "@fontsource/heebo/hebrew-700.css";
import "@fontsource/heebo/latin-700.css";
import "@fontsource/heebo/hebrew-800.css";
import "@fontsource/heebo/latin-800.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "@fontsource/jetbrains-mono/latin-600.css";
import "@xyflow/react/dist/style.css";
import "./index.css";
import App from "./App";
import { AppProvider } from "./state/AppContext";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>
);
