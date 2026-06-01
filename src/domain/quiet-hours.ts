import { DateTime } from "luxon";
import { DeliveryCategory, QuietHours } from "./types";

const QUIET_HOURS_BLOCKED_CATEGORIES: DeliveryCategory[] = ["marketing"];

export function appliesQuietHours(category: DeliveryCategory) {
  return QUIET_HOURS_BLOCKED_CATEGORIES.includes(category);
}

export function isWithinQuietHours(
  quietHours: QuietHours | null,
  isoDatetime: string
) {
  if (!quietHours) {
    return false;
  }

  const zonedDateTime = DateTime.fromISO(isoDatetime, { zone: "utc" }).setZone(
    quietHours.timezone
  );

  if (!zonedDateTime.isValid) {
    throw new Error(`Invalid evaluation datetime: ${isoDatetime}`);
  }

  const [startHour, startMinute] = quietHours.startLocalTime
    .split(":")
    .map(Number);
  const [endHour, endMinute] = quietHours.endLocalTime.split(":").map(Number);

  const currentMinutes = zonedDateTime.hour * 60 + zonedDateTime.minute;
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;

  if (startMinutes === endMinutes) {
    return true;
  }

  if (startMinutes < endMinutes) {
    return currentMinutes >= startMinutes && currentMinutes < endMinutes;
  }

  return currentMinutes >= startMinutes || currentMinutes < endMinutes;
}
