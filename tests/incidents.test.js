import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyReport,
  moreUrgent,
  timeAgo,
  SEVERITY_COLOR,
  CATEGORY_ICONS
} from "../src/utils/incidents.js";

test("classifyReport identifies emergency categories from description", () => {
  assert.deepEqual(classifyReport("Heavy smoke from building"), {
    type: "Structure fire",
    category: "Fire",
    icon: "fire"
  });
  assert.deepEqual(classifyReport("Patient having chest pain"), {
    type: "Medical emergency",
    category: "Medical",
    icon: "medical"
  });
  assert.deepEqual(classifyReport("Two-car collision on highway"), {
    type: "Vehicle collision",
    category: "Traffic",
    icon: "car"
  });
  assert.deepEqual(classifyReport("Unknown situation"), {
    type: "General emergency",
    category: "General",
    icon: "alert"
  });
});

test("moreUrgent always picks the higher urgency severity", () => {
  assert.equal(moreUrgent("critical", "watch"), "critical");
  assert.equal(moreUrgent("watch", "urgent"), "urgent");
  assert.equal(moreUrgent("urgent", "critical"), "critical");
  assert.equal(moreUrgent("watch", "unknown"), "watch");
});

test("timeAgo formats elapsed seconds, minutes, and hours", () => {
  const now = Date.now();
  assert.equal(timeAgo(""), "");
  assert.match(timeAgo(new Date(now - 25_000).toISOString()), /^\d+s ago$/);
  assert.match(timeAgo(new Date(now - 5 * 60_000).toISOString()), /^5m ago$/);
  assert.match(timeAgo(new Date(now - 2 * 3600_000).toISOString()), /^2h ago$/);
});

test("SEVERITY_COLOR and CATEGORY_ICONS expose expected keys", () => {
  assert.ok(SEVERITY_COLOR.critical);
  assert.ok(SEVERITY_COLOR.urgent);
  assert.ok(SEVERITY_COLOR.watch);
  assert.equal(CATEGORY_ICONS.Fire, "fire");
  assert.equal(CATEGORY_ICONS.Medical, "medical");
});
