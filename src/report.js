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

function statusLabel(status) {
  return STATUS_LABELS[status] ?? STATUS_LABELS.open;
}

function isHighPriority(request, ageHours) {
  return (
    request.impact === IMPACT_LEVELS.high ||
    ageHours >= HIGH_PRIORITY_AGE_HOURS
  );
}

function isMediumPriority(request, ageHours) {
  return (
    request.impact === IMPACT_LEVELS.medium ||
    ageHours >= MEDIUM_PRIORITY_AGE_HOURS
  );
}

function determinePriority(request, ageHours) {
  if (isHighPriority(request, ageHours)) {
    return PRIORITY_LABELS.high;
  }
  if (isMediumPriority(request, ageHours)) {
    return PRIORITY_LABELS.medium;
  }
  return PRIORITY_LABELS.low;
}

function buildPriorityEntries(requests, nowText) {
  const reportEntries = [];

  for (const request of requests) {
    const ageHours = hoursSince(request.createdAt, nowText);
    if (Number.isNaN(ageHours)) {
      throw new Error(`Invalid date in request ${request.id}`);
    }

    const priority = determinePriority(request, ageHours);
    reportEntries.push({
      id: request.id,
      priority,
      priorityRank: PRIORITY_RANK[priority],
      ageHours,
      status: request.status,
      title: request.title,
    });
  }

  return reportEntries;
}

function countRequests(requests, nowText) {
  let totalCount = 0;
  const byStatus = {
    open: 0,
    "in-progress": 0,
    blocked: 0,
    review: 0,
    done: 0,
  };
  let overdueCount = 0;

  for (const request of requests) {
    totalCount += 1;
    if (Object.hasOwn(byStatus, request.status)) {
      byStatus[request.status] += 1;
    }
    if (isOverdueFor(request.createdAt, nowText, request.status)) {
      overdueCount += 1;
    }
  }

  return { totalCount, byStatus, overdueCount };
}

function sortEntries(reportEntries) {
  return [...reportEntries].sort((left, right) => {
    if (left.priorityRank !== right.priorityRank) {
      return right.priorityRank - left.priorityRank;
    }
    if (left.ageHours !== right.ageHours) {
      return right.ageHours - left.ageHours;
    }
    return STATUS_RANK[left.status] - STATUS_RANK[right.status];
  });
}

function formatEntryLine(entry) {
  return [
    entry.id,
    entry.priority,
    statusLabel(entry.status),
    formatAge(entry.ageHours),
    entry.title,
  ].join(" | ");
}

function formatReport(counts, sortedEntries) {
  const lines = [
    "MAINTENANCE REPORT",
    `Total: ${counts.totalCount}`,
    `${STATUS_LABELS.open}: ${counts.byStatus.open}`,
    `${STATUS_LABELS["in-progress"]}: ${counts.byStatus["in-progress"]}`,
    `${STATUS_LABELS.blocked}: ${counts.byStatus.blocked}`,
    `${STATUS_LABELS.review}: ${counts.byStatus.review}`,
    `${STATUS_LABELS.done}: ${counts.byStatus.done}`,
    `Overdue: ${counts.overdueCount}`,
    "--",
    ...sortedEntries.map(formatEntryLine),
  ];

  return lines.join("\n");
}

export function buildMaintenanceReport(requests, nowText) {
  if (!Array.isArray(requests)) {
    throw new TypeError("requests must be an array");
  }

  const reportEntries = buildPriorityEntries(requests, nowText);
  const counts = countRequests(requests, nowText);
  const sortedEntries = sortEntries(reportEntries);

  return formatReport(counts, sortedEntries);
}
