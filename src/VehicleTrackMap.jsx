import React, { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { SEVERITY_COLOR } from "./utils/incidents.js";

const DEFAULT_CENTER = [12.9716, 77.5946];

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Deterministic offset (~2.2–3.2 km) seeded from report ID so a vehicle's
// origin station stays consistent across refreshes.
function getOriginCoords(incidentLat, incidentLng, seedId = "RG-0") {
  let hash = 0;
  for (let i = 0; i < seedId.length; i++) {
    hash = (hash * 31 + seedId.charCodeAt(i)) | 0;
  }
  const angle = ((Math.abs(hash) % 360) * Math.PI) / 180;
  const distDeg = 0.022 + (Math.abs(hash >> 4) % 10) * 0.001;
  return [
    incidentLat + Math.sin(angle) * distDeg,
    incidentLng + Math.cos(angle) * distDeg * 1.05
  ];
}

function getVehicleEmoji(category = "", asset = "") {
  const text = `${category} ${asset}`.toLowerCase();
  if (text.includes("fire") || text.includes("engine") || text.includes("truck")) return "🚒";
  if (text.includes("medic") || text.includes("ambulance") || text.includes("cardiac")) return "🚑";
  if (text.includes("patrol") || text.includes("security") || text.includes("police")) return "🚓";
  return "🚐";
}

function createIncidentIcon(severity) {
  const color = SEVERITY_COLOR[severity] || "#ef4444";
  return L.divIcon({
    className: "",
    html: `
      <div class="leaflet-incident-marker is-selected" style="--marker-color:${color}">
        <span class="marker-pulse"></span>
        <span class="marker-dot"></span>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
}

function createVehicleIcon(emoji) {
  return L.divIcon({
    className: "",
    html: `
      <div class="track-vehicle-marker">
        <span class="track-vehicle-pulse"></span>
        <span class="track-vehicle-badge">${emoji}</span>
      </div>
    `,
    iconSize: [38, 38],
    iconAnchor: [19, 19]
  });
}

function FitRouteBounds({ incidentPos, vehiclePos, recenterKey }) {
  const map = useMap();

  useEffect(() => {
    const bounds = L.latLngBounds([incidentPos, vehiclePos]);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
  }, [incidentPos[0], incidentPos[1], recenterKey, map]);

  return null;
}

export default function VehicleTrackMap({ incident, dispatch }) {
  const incidentLat = Number(incident?.lat) || DEFAULT_CENTER[0];
  const incidentLng = Number(incident?.lng) || DEFAULT_CENTER[1];
  const incidentPos = useMemo(() => [incidentLat, incidentLng], [incidentLat, incidentLng]);

  const originPos = useMemo(
    () => getOriginCoords(incidentLat, incidentLng, incident?.id || "RG"),
    [incidentLat, incidentLng, incident?.id]
  );

  // Determine target progress along route from status
  const statusText = `${incident?.status || ""} ${dispatch?.status || ""}`.toLowerCase();
  const isArrived = statusText.includes("resolv") || statusText.includes("on scene") || statusText.includes("secur");
  const isEnRoute = statusText.includes("dispatch") || statusText.includes("en route") || statusText.includes("respond");
  const isAck = statusText.includes("acknowledg") || statusText.includes("review") || statusText.includes("medic") || statusText.includes("engine");

  const minProgress = isArrived ? 1 : isEnRoute ? 0.45 : isAck ? 0.2 : 0.05;
  const maxProgress = isArrived ? 1 : isEnRoute ? 0.92 : isAck ? 0.4 : 0.12;

  const [progress, setProgress] = useState(minProgress);
  const [recenterKey, setRecenterKey] = useState(0);

  useEffect(() => {
    setProgress((p) => Math.max(p, minProgress));
  }, [minProgress]);

  // Smoothly advance the simulated vehicle position when en route
  useEffect(() => {
    if (isArrived) {
      setProgress(1);
      return;
    }
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= maxProgress) return prev;
        return Math.min(maxProgress, prev + 0.015);
      });
    }, 1500);
    return () => clearInterval(timer);
  }, [isArrived, maxProgress]);

  const hasLiveGps = Number.isFinite(dispatch?.vehicle_lat) && Number.isFinite(dispatch?.vehicle_lng);
  const vehiclePos = hasLiveGps
    ? [dispatch.vehicle_lat, dispatch.vehicle_lng]
    : [
        originPos[0] + (incidentPos[0] - originPos[0]) * progress,
        originPos[1] + (incidentPos[1] - originPos[1]) * progress
      ];

  const distanceKm = haversineKm(vehiclePos[0], vehiclePos[1], incidentPos[0], incidentPos[1]);
  const etaMins = isArrived ? 0 : Math.max(1, Math.round((distanceKm / 40) * 60));
  const emoji = getVehicleEmoji(incident?.category, dispatch?.asset || incident?.units);
  const unitName = dispatch?.asset || (incident?.units && incident.units !== "Unassigned" ? incident.units : "Nearest Response Unit");

  const incidentIcon = useMemo(() => createIncidentIcon(incident?.severity), [incident?.severity]);
  const vehicleIcon = useMemo(() => createVehicleIcon(emoji), [emoji]);

  return (
    <div className="track-map-section">
      <div className="track-map-bar">
        <div className="track-map-bar-left">
          <span className="track-live-dot" />
          <strong>{emoji} {unitName}</strong>
          <span
            style={{
              fontSize: 10,
              fontWeight: 800,
              padding: "2px 6px",
              borderRadius: 999,
              background: hasLiveGps ? "rgba(34,197,94,0.18)" : "rgba(255,255,255,0.08)",
              color: hasLiveGps ? "#4ade80" : "#9fb4b8"
            }}
          >
            {hasLiveGps ? "LIVE GPS" : "ESTIMATED"}
          </span>
          {dispatch?.lead && dispatch.lead !== "Unassigned" && (
            <span className="track-map-lead">· Lead: {dispatch.lead}</span>
          )}
        </div>
        <div className="track-map-bar-right">
          <span className="track-map-eta">
            {isArrived ? "Arrived on scene" : `${distanceKm.toFixed(2)} km away · ~${etaMins} min ETA`}
          </span>
          <button
            type="button"
            className="track-recenter-btn"
            onClick={() => setRecenterKey((k) => k + 1)}
          >
            Recenter
          </button>
        </div>
      </div>

      <div className="track-map-container">
        <MapContainer
          center={incidentPos}
          zoom={14}
          scrollWheelZoom={true}
          style={{ width: "100%", height: "100%" }}
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitRouteBounds incidentPos={incidentPos} vehiclePos={vehiclePos} recenterKey={recenterKey} />

          <Polyline
            positions={[vehiclePos, incidentPos]}
            pathOptions={{ color: "#3fc6c1", weight: 4, dashArray: "8 8", opacity: 0.85 }}
          />

          <Marker position={incidentPos} icon={incidentIcon}>
            <Popup>
              <strong>{incident?.type || "Incident"}</strong>
              <br />
              {incident?.location}
            </Popup>
          </Marker>

          <Marker position={vehiclePos} icon={vehicleIcon}>
            <Popup>
              <strong>{emoji} {unitName}</strong>
              <br />
              {isArrived ? "On scene" : `${distanceKm.toFixed(2)} km from incident`}
            </Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  );
}
