// Shared incident constants and helper functions used across
// Dashboard, PublicReport, PublicMap, MapView, and TrackReport.

export const SEVERITY_COLOR = {
  critical: "#ef4444",
  urgent: "#f97316",
  watch: "#3b82f6",
  info: "#22c55e"
};

export const SEVERITY_RANK = { critical: 0, urgent: 1, watch: 2, info: 3 };

export const CATEGORY_ICONS = {
  Fire: "fire",
  Medical: "medical",
  Traffic: "car",
  Hazmat: "alert",
  Natural: "cloud",
  Security: "alert",
  General: "alert"
};

export function moreUrgent(a, b) {
  return (SEVERITY_RANK[a] ?? 9) <= (SEVERITY_RANK[b] ?? 9) ? a : b;
}

export function classifyReport(description = "") {
  const t = description.toLowerCase();
  if (t.includes("fire") || t.includes("smoke") || t.includes("burn")) {
    return { type: "Structure fire", category: "Fire", icon: "fire" };
  }
  if (t.includes("heart") || t.includes("breath") || t.includes("chest") || t.includes("unconscious") || t.includes("medical")) {
    return { type: "Medical emergency", category: "Medical", icon: "medical" };
  }
  if (t.includes("crash") || t.includes("collision") || t.includes("accident") || t.includes("vehicle")) {
    return { type: "Vehicle collision", category: "Traffic", icon: "car" };
  }
  if (t.includes("flood") || t.includes("water")) {
    return { type: "Flooding", category: "Natural", icon: "cloud" };
  }
  if (t.includes("gas") || t.includes("chemical") || t.includes("hazmat")) {
    return { type: "Hazmat / Gas", category: "Hazmat", icon: "alert" };
  }
  if (t.includes("shoot") || t.includes("gun") || t.includes("weapon")) {
    return { type: "Armed threat", category: "Security", icon: "alert" };
  }
  return { type: "General emergency", category: "General", icon: "alert" };
}

export function timeAgo(ts) {
  if (!ts) return "";
  const diff = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

const MY_REPORTS_KEY = "rescuegrid-my-reports";

export function getMyReports() {
  try {
    const raw = window.localStorage.getItem(MY_REPORTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMyReport(report) {
  if (!report?.id) return;
  try {
    const existing = getMyReports().filter((r) => r.id !== report.id);
    const entry = {
      id: report.id,
      type: report.type || "Emergency",
      location: report.location || "",
      severity: report.severity || "urgent",
      created_at: report.created_at || new Date().toISOString()
    };
    window.localStorage.setItem(MY_REPORTS_KEY, JSON.stringify([entry, ...existing].slice(0, 5)));
  } catch {
    // Ignore storage errors in private browsing
  }
}
