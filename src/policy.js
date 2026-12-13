export const MS_PER_HOUR = 3600000;

export const OVERDUE_HOURS = 24;
export const HIGH_PRIORITY_AGE_HOURS = 72;
export const MEDIUM_PRIORITY_AGE_HOURS = 24;

export const PRIORITY_LABELS = {
  high: "HIGH",
  medium: "MEDIUM",
  low: "LOW",
};

export const PRIORITY_RANK = {
  [PRIORITY_LABELS.high]: 3,
  [PRIORITY_LABELS.medium]: 2,
  [PRIORITY_LABELS.low]: 1,
};

export const STATUS_RANK = {
  open: 1,
  "in-progress": 2,
  blocked: 3,
  review: 4,
  done: 5,
};

export const STATUS_LABELS = {
  open: "Open",
  "in-progress": "In progress",
  blocked: "Blocked",
  review: "Review",
  done: "Done",
};

export const IMPACT_LEVELS = {
  high: "high",
  medium: "medium",
  low: "low",
};
