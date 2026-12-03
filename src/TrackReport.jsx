import React, { useEffect, useState } from "react";
import { supabase } from "./supabase.js";
import VehicleTrackMap from "./VehicleTrackMap";
import { SEVERITY_COLOR, timeAgo, getMyReports, saveMyReport } from "./utils/incidents.js";
import "./map.css";

const STEPS = [
  { key: "submitted", label: "Report Received", icon: "📥", desc: "Your emergency report has been received by our system." },
  { key: "acknowledged", label: "Acknowledged", icon: "👁️", desc: "A dispatcher has reviewed your report." },
  { key: "dispatched", label: "Units Dispatched", icon: "🚒", desc: "Emergency units are on their way." },
  { key: "resolved", label: "Resolved", icon: "✅", desc: "The incident has been resolved. Thank you." }
];

function getStepIndex(status) {
  if (!status) return 0;
  const s = status.toLowerCase();
  if (s.includes("resolv")) return 3;
  if (s.includes("dispatch") || s.includes("en route") || s.includes("respond")) return 2;
  if (s.includes("acknowledg") || s.includes("review") || s.includes("medic") || s.includes("engine") || s.includes("unit")) return 1;
  return 0;
}

function getIdFromPath() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (parts[0] === "track" && parts[1]) {
    return decodeURIComponent(parts[1]).trim().toUpperCase();
  }
  return "";
}

export default function TrackReport() {
  const [reportId, setReportId] = useState(getIdFromPath);
  const [searchInput, setSearchInput] = useState(getIdFromPath);
  const [incident, setIncident] = useState(null);
  const [dispatch, setDispatch] = useState(null);
  const [loading, setLoading] = useState(Boolean(getIdFromPath()));
  const [error, setError] = useState("");
  const [myReports, setMyReports] = useState(getMyReports);
  const [recentPublic, setRecentPublic] = useState([]);
  const [notifGranted, setNotifGranted] = useState(
    typeof Notification !== "undefined" ? Notification.permission === "granted" : false
  );

  useEffect(() => {
    const onPopState = () => {
      const id = getIdFromPath();
      setReportId(id);
      setSearchInput(id);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!reportId) {
      setIncident(null);
      setDispatch(null);
      setError("");
      setLoading(false);
      setMyReports(getMyReports());
      supabase
        .from("incidents")
        .select("id, type, location, severity, status, created_at")
        .order("created_at", { ascending: false })
        .limit(5)
        .then(({ data }) => {
          if (data) setRecentPublic(data);
        });
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");

    async function load() {
      const { data: inc, error: e1 } = await supabase
        .from("incidents")
        .select("*")
        .eq("id", reportId)
        .single();

      if (cancelled) return;

      if (e1 || !inc) {
        setIncident(null);
        setDispatch(null);
        setError(`Report "${reportId}" not found. Please check the Report ID and try again.`);
        setLoading(false);
        return;
      }
      setIncident(inc);
      saveMyReport(inc);
      setMyReports(getMyReports());

      const { data: dq } = await supabase
        .from("dispatch_queue")
        .select("*")
        .eq("incident_id", reportId)
        .order("created_at", { ascending: false })
        .limit(1);

      if (!cancelled && dq && dq.length > 0) {
        setDispatch(dq[0]);
      } else if (!cancelled) {
        setDispatch(null);
      }

      if (!cancelled) setLoading(false);
    }

    load();

    // Realtime: watch for status & dispatch changes
    const sub = supabase
      .channel(`track-${reportId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "incidents", filter: `id=eq.${reportId}` },
        (payload) => {
          setIncident((prev) => {
            const updated = { ...prev, ...payload.new };
            if (
              prev &&
              notifGranted &&
              payload.new.status !== prev.status &&
              payload.new.status?.toLowerCase().includes("acknowledg")
            ) {
              new Notification("RescueGrid Update 🚨", {
                body: `Your report ${reportId} has been acknowledged by a dispatcher.`,
                icon: "/favicon.svg"
              });
            }
            return updated;
          });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "dispatch_queue", filter: `incident_id=eq.${reportId}` },
        (payload) => {
          if (payload.new) setDispatch(payload.new);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(sub);
    };
  }, [reportId, notifGranted]);

  function selectReport(id) {
    const cleaned = String(id || "").trim().toUpperCase();
    if (!cleaned) return;
    setSearchInput(cleaned);
    window.history.pushState({}, "", `/track/${encodeURIComponent(cleaned)}`);
    setReportId(cleaned);
  }

  function handleLookup(e) {
    e.preventDefault();
    selectReport(searchInput);
  }

  async function requestNotifications() {
    if (typeof Notification === "undefined") return;
    const perm = await Notification.requestPermission();
    setNotifGranted(perm === "granted");
  }

  const lookupForm = (
    <form className="track-lookup-form" onSubmit={handleLookup}>
      <input
        type="text"
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
        placeholder="Enter Report ID (e.g. RG-1048)"
        aria-label="Report ID"
      />
      <button type="submit" disabled={!searchInput.trim()}>
        Track Vehicle
      </button>
    </form>
  );

  if (loading) {
    return (
      <div className="track-root">
        <div className="track-loading">
          <div className="track-spinner" />
          <p>Looking up report {reportId}…</p>
        </div>
      </div>
    );
  }

  if (!reportId) {
    return (
      <div className="track-root">
        <header className="track-header">
          <div className="track-brand">
            <span className="track-logo">🆘</span>
            <span className="track-title">RescueGrid</span>
          </div>
          <a href="/map" className="track-map-link">View Live Map</a>
        </header>

        <div className="track-error-card">
          <div className="track-error-icon">🚑</div>
          <h2>Track Emergency &amp; Vehicle</h2>
          <p>Tap your recent report below—or enter a Report ID if you have one.</p>
          {lookupForm}

          {myReports.length > 0 && (
            <div className="track-recent-section">
              <div className="track-recent-title">Your Reports on This Device</div>
              <div className="track-recent-list">
                {myReports.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="track-recent-item"
                    onClick={() => selectReport(r.id)}
                  >
                    <div>
                      <strong>{r.type}</strong>
                      <span>📍 {r.location || "Location pending"}</span>
                    </div>
                    <div className="track-recent-right">
                      <span className="track-recent-id">{r.id}</span>
                      <span>{timeAgo(r.created_at)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {recentPublic.length > 0 && (
            <div className="track-recent-section">
              <div className="track-recent-title">Recent Active Incidents (Forgot ID?)</div>
              <div className="track-recent-list">
                {recentPublic.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className="track-recent-item"
                    onClick={() => selectReport(r.id)}
                  >
                    <div>
                      <strong>{r.type}</strong>
                      <span>📍 {r.location}</span>
                    </div>
                    <div className="track-recent-right">
                      <span className="track-recent-id">{r.status || r.id}</span>
                      <span>{timeAgo(r.created_at)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="track-links" style={{ marginTop: 18 }}>
            <a href="/report">Submit a new report</a>
            <a href="/">Dispatcher login</a>
          </div>
        </div>
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="track-root">
        <header className="track-header">
          <div className="track-brand">
            <span className="track-logo">🆘</span>
            <span className="track-title">RescueGrid</span>
          </div>
          <a href="/map" className="track-map-link">View Live Map</a>
        </header>

        <div className="track-error-card">
          <div className="track-error-icon">🔍</div>
          <h2>Report Not Found</h2>
          <p>{error}</p>
          {lookupForm}
          <div className="track-links" style={{ marginTop: 16 }}>
            <a href="/report" className="track-btn-primary">Submit a new report</a>
            <a href="/map" className="track-btn-secondary">View live map</a>
          </div>
        </div>
      </div>
    );
  }

  const stepIndex = getStepIndex(incident.status);
  const sevColor = SEVERITY_COLOR[incident.severity] || "#64748b";

  return (
    <div className="track-root">
      <header className="track-header">
        <div className="track-brand">
          <span className="track-logo">🆘</span>
          <span className="track-title">RescueGrid</span>
        </div>
        <a href="/map" className="track-map-link">View Live Map</a>
      </header>

      <div className="track-search-bar">{lookupForm}</div>

      <div className="track-card">
        {/* Report ID + severity */}
        <div className="track-top">
          <div>
            <div className="track-report-id">{incident.id}</div>
            <div className="track-type">{incident.type}</div>
          </div>
          <div className="track-severity-badge" style={{ background: sevColor }}>
            {incident.severity?.toUpperCase()}
          </div>
        </div>

        {/* Location + time */}
        <div className="track-meta">
          <span>📍 {incident.location}</span>
          <span>🕐 Submitted {timeAgo(incident.created_at)}</span>
        </div>

        {/* Live Vehicle Tracking Map */}
        <VehicleTrackMap incident={incident} dispatch={dispatch} />

        {/* AI verdict if present */}
        {incident.ai_verdict && (
          <div className={`track-ai-verdict ${incident.ai_verdict === "PRANK" ? "prank" : "real"}`}>
            <span className="track-ai-icon">{incident.ai_verdict === "PRANK" ? "⚠️" : "✅"}</span>
            <span>
              AI assessment: <b>{incident.ai_verdict}</b>
              {incident.ai_confidence ? ` (${incident.ai_confidence}% confidence)` : ""}
            </span>
          </div>
        )}

        {/* Progress stepper */}
        <div className="track-stepper">
          {STEPS.map((step, i) => {
            const done = i < stepIndex;
            const current = i === stepIndex;
            return (
              <div key={step.key} className="track-step-wrap">
                <div className={`track-step ${done ? "done" : current ? "current" : "pending"}`}>
                  <div className="track-step-circle">
                    {done ? "✓" : current ? <span className="track-step-pulse" /> : i + 1}
                  </div>
                  <div className="track-step-content">
                    <div className="track-step-label">{step.icon} {step.label}</div>
                    {current && <div className="track-step-desc">{step.desc}</div>}
                    {done && <div className="track-step-desc done-text">{step.desc}</div>}
                  </div>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={`track-step-line ${done ? "done" : ""}`} />
                )}
              </div>
            );
          })}
        </div>

        {/* Current status text */}
        <div className="track-status-box">
          <span className="track-status-label">Current status</span>
          <span className="track-status-value">{incident.status || "Received"}</span>
        </div>

        {/* Dispatch info */}
        {dispatch && (
          <div className="track-dispatch-box">
            <div className="track-dispatch-title">🚒 Dispatch Details</div>
            <div className="track-dispatch-rows">
              {dispatch.asset && <div><b>Unit:</b> {dispatch.asset}</div>}
              {dispatch.lead && <div><b>Lead:</b> {dispatch.lead}</div>}
              {dispatch.area && <div><b>Area:</b> {dispatch.area}</div>}
              {dispatch.time && <div><b>ETA:</b> {dispatch.time}</div>}
              {dispatch.priority && <div><b>Priority:</b> {dispatch.priority}</div>}
            </div>
          </div>
        )}

        {/* Push notification opt-in */}
        {!notifGranted && typeof Notification !== "undefined" && Notification.permission !== "denied" && (
          <button className="track-notif-btn" onClick={requestNotifications}>
            🔔 Get notified when status changes
          </button>
        )}
        {notifGranted && (
          <div className="track-notif-active">🔔 Push notifications enabled for this report</div>
        )}
      </div>

      {/* Photo if uploaded */}
      {incident.photo_url && (
        <div className="track-photo-card">
          <div className="track-photo-title">Submitted Photo</div>
          <img src={incident.photo_url} alt="Incident" className="track-photo-img" />
        </div>
      )}

      <div className="track-links">
        <a href="/map">← View all incidents</a>
        <a href="/report">Submit another report</a>
      </div>

      <footer className="track-footer">
        For life-threatening emergencies call <b>112</b> · Powered by RescueGrid
      </footer>
    </div>
  );
}
