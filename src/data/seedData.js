export const navItems = [
  { key: "navCommandCenter", icon: "grid" },
  { key: "navLiveMap", icon: "map" },
  { key: "navDispatchQueue", icon: "radio" },
  { key: "navResources", icon: "users" },
  { key: "navReports", icon: "archive" }
];

// Placeholder city center — swap for wherever RescueGrid is actually
// deployed. All incident lat/lng below are jittered around this point.
export const MAP_CENTER = [12.9716, 77.5946];

export const initialIncidents = [
  {
    id: "RG-1048",
    type: "Structure fire",
    category: "Fire",
    location: "MG Road, Bengaluru",
    detail: "South entrance, smoke visible from roofline",
    distance: "0.8 km",
    severity: "critical",
    status: "Awaiting engine",
    eta: "04:12",
    units: "E-14, T-06",
    lat: 12.9756,
    lng: 77.6097,
    icon: "fire"
  },
  {
    id: "RG-1051",
    type: "Cardiac response",
    category: "Medical",
    location: "Indiranagar, Bengaluru",
    detail: "Adult patient, third-floor unit",
    distance: "1.4 km",
    severity: "urgent",
    status: "Medic en route",
    eta: "02:18",
    units: "M-07",
    lat: 12.9784,
    lng: 77.6408,
    icon: "medical"
  },
  {
    id: "RG-1043",
    type: "Vehicle collision",
    category: "Traffic",
    location: "Silk Board Junction, Bengaluru",
    detail: "Two vehicles, possible entrapment",
    distance: "2.1 km",
    severity: "urgent",
    status: "Scene secured",
    eta: "07:46",
    units: "P-22, M-03",
    lat: 12.9176,
    lng: 77.6233,
    icon: "car"
  },
  {
    id: "RG-1038",
    type: "Gas odor",
    category: "Hazmat",
    location: "Whitefield, Bengaluru",
    detail: "Commercial block evacuation in progress",
    distance: "3.0 km",
    severity: "watch",
    status: "Utility notified",
    eta: "11:30",
    units: "H-02",
    lat: 12.9698,
    lng: 77.7499,
    icon: "alert"
  }
];

export const initialDispatchQueue = [
  {
    id: "D-204",
    call: "Cardiac response",
    area: "Northpoint",
    asset: "Medic 07",
    lead: "A. Monroe",
    priority: "Priority 1",
    status: "En route",
    time: "02:18"
  },
  {
    id: "D-203",
    call: "Structure fire",
    area: "Westhaven",
    asset: "Engine 14",
    lead: "S. Patel",
    priority: "Priority 1",
    status: "Dispatching",
    time: "04:12"
  },
  {
    id: "D-201",
    call: "Vehicle collision",
    area: "Cedar District",
    asset: "Patrol 22",
    lead: "J. Ellis",
    priority: "Priority 2",
    status: "On scene",
    time: "07:46"
  },
  {
    id: "D-199",
    call: "Gas odor",
    area: "Edison Row",
    asset: "Hazmat 02",
    lead: "K. Reyes",
    priority: "Priority 2",
    status: "Monitoring",
    time: "11:30"
  }
];

export const resources = [
  {
    label: "Engine companies",
    value: "14 / 16",
    percent: 88,
    detail: "2 units offline",
    tone: "orange"
  },
  {
    label: "Medic units",
    value: "9 / 10",
    percent: 90,
    detail: "1 unit restocking",
    tone: "green"
  },
  {
    label: "Patrol vehicles",
    value: "22 / 24",
    percent: 92,
    detail: "Coverage nominal",
    tone: "blue"
  },
  {
    label: "Special operations",
    value: "5 / 6",
    percent: 83,
    detail: "1 hazmat unit active",
    tone: "red"
  }
];

export const initialActivity = [
  {
    time: "10:42:18",
    title: "Medic 07 accepted dispatch",
    detail: "Northpoint Apartments",
    icon: "medical",
    tone: "green"
  },
  {
    time: "10:41:56",
    title: "Traffic control requested",
    detail: "Cedar & 8th Avenue",
    icon: "car",
    tone: "blue"
  },
  {
    time: "10:40:13",
    title: "Engine 14 assigned",
    detail: "Westhaven Market",
    icon: "fire",
    tone: "orange"
  },
  {
    time: "10:36:02",
    title: "Weather advisory updated",
    detail: "Visibility reduced in east sector",
    icon: "cloud",
    tone: "slate"
  }
];
