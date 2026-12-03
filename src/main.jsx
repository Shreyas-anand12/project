import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";

const App = lazy(() => import("./App"));
const PublicReport = lazy(() => import("./PublicReport"));
const PublicMap = lazy(() => import("./PublicMap"));
const TrackReport = lazy(() => import("./TrackReport"));

const path = window.location.pathname;

let Page;
if (path === "/report") {
  Page = <PublicReport />;
} else if (path === "/map") {
  Page = <PublicMap />;
} else if (path === "/track" || path.startsWith("/track/")) {
  Page = <TrackReport />;
} else {
  Page = <App />;
}

const fallback = (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0d1f21", color: "#3fc6c1", fontSize: 16 }}>
    Loading RescueGrid…
  </div>
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Suspense fallback={fallback}>{Page}</Suspense>
  </React.StrictMode>
);
