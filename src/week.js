import { hoursSince } from "./format.js";

export function isOverdueFor(createdAt, nowText, status) {
  if (status === "done") {
    return false;
  }

  const ageHours = hoursSince(createdAt, nowText);
  if (Number.isNaN(ageHours)) {
    return false;
  }

  return ageHours >= 24;
}
