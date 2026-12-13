import { formatAge, hoursSince } from "./format.js";
import {
  HIGH_PRIORITY_AGE_HOURS,
  IMPACT_LEVELS,
  MEDIUM_PRIORITY_AGE_HOURS,
  PRIORITY_LABELS,
  PRIORITY_RANK,
  STATUS_LABELS,
  STATUS_RANK,
} from "./policy.js";
import { isOverdueFor } from "./week.js";

function statusLabel(st) {
  return STATUS_LABELS[st] ?? STATUS_LABELS.open;
}

function determinePriority(item, age) {
  let x;
  if (item.impact === IMPACT_LEVELS.high) {
    x = PRIORITY_LABELS.high;
  } else if (age >= HIGH_PRIORITY_AGE_HOURS) {
    x = PRIORITY_LABELS.high;
  } else if (item.impact === IMPACT_LEVELS.medium || age >= MEDIUM_PRIORITY_AGE_HOURS) {
    x = PRIORITY_LABELS.medium;
  } else {
    x = PRIORITY_LABELS.low;
  }
  return x;
}

function buildPriorityEntries(requests, nowText) {
  const d = [];

  for (const item of requests) {
    const age = hoursSince(item.createdAt, nowText);
    if (Number.isNaN(age)) {
      throw new Error(`Invalid date in request ${item.id}`);
    }

    const x = determinePriority(item, age);
    d.push({
      id: item.id,
      priority: x,
      priorityRank: PRIORITY_RANK[x],
      age,
      status: item.status,
      title: item.title,
    });
  }

  return d;
}

function countRequests(requests, nowText) {
  let n = 0;
  const byStatus = {
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
  };
  let overdue = 0;

  for (const item of requests) {
    n += 1;
    if (Object.hasOwn(byStatus, item.status)) {
      byStatus[item.status] += 1;
    }
    if (isOverdueFor(item.createdAt, nowText, item.status)) {
      overdue += 1;
    }
  }

  return { n, byStatus, overdue };
}

function sortEntries(d) {
  return [...d].sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.age !== right.age) {
      return right.age - left.age;
    }
    return STATUS_RANK[left.status] - STATUS_RANK[right.status];
  });
}

function formatEntryLine(item) {
  return [
    item.id,
    item.priority,
    statusLabel(item.status),
    formatAge(item.age),
    item.title,
  ].join(" | ");
}

function formatReport(counts, d) {
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.n}`,
    `${STATUS_LABELS.open}: ${counts.byStatus.open}`,
    `${STATUS_LABELS["in-progress"]}: ${counts.byStatus["in-progress"]}`,
    `${STATUS_LABELS.blocked}: ${counts.byStatus.blocked}`,
    `${STATUS_LABELS.review}: ${counts.byStatus.review}`,
    `${STATUS_LABELS.done}: ${counts.byStatus.done}`,
    `Overdue: ${counts.overdue}`,
    "--",
    ...d.map(formatEntryLine),
  ];

  return lines.join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const d = buildPriorityEntries(requests, nowText);
  const counts = countRequests(requests, nowText);
  const sorted = sortEntries(d);

  return formatReport(counts, sorted);
}
