import React, { useEffect, useRef, useState } from "react";

export const DISPATCH_STATUSES = [
  "Reported",
  "Dispatching",
  "En route",
  "On scene",
  "Monitoring",
  "Acknowledged",
  "Resolved",
  "Flagged"
];

export const STATUS_COLORS = {
  Reported: { bg: "#e8f5f2", color: "#0a7c62" },
  Dispatching: { bg: "#fff4e0", color: "#b56a00" },
  "En route": { bg: "#e8f0ff", color: "#3a5fd9" },
  "On scene": { bg: "#f3e8ff", color: "#7c3aed" },
  Monitoring: { bg: "#f0f4f8", color: "#475569" },
  Acknowledged: { bg: "#e8f5f2", color: "#0a7c62" },
  Resolved: { bg: "#f0fdf4", color: "#15803d" },
  Flagged: { bg: "#fff0f0", color: "#c0392b" }
};

export default function StatusDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  const colors = STATUS_COLORS[value] || { bg: "#f0f4f8", color: "#475569" };

  return (
    <div ref={ref} className="custom-status-wrap">
      <button
        className="custom-status-btn"
        style={{ background: colors.bg, color: colors.color, borderColor: colors.color + "40" }}
        onClick={() => setOpen((o) => !o)}
        type="button"
      >
        {value}
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" style={{ marginLeft: 5, opacity: 0.6 }}>
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div className="custom-status-menu">
          {DISPATCH_STATUSES.map((s) => {
            const c = STATUS_COLORS[s] || { bg: "#f0f4f8", color: "#475569" };
            return (
              <button
                key={s}
                className={`custom-status-option ${s === value ? "is-selected" : ""}`}
                type="button"
                onClick={() => {
                  onChange(s);
                  setOpen(false);
                }}
              >
                <span className="custom-status-dot" style={{ background: c.color }} />
                {s}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
