// helpers.js

"use strict";

/**
 * Returns the ISO Week Number of the given date
 * @param {Date} dateObj
 * @returns {number} isoWeekNumber
 */
export function getIsoWeekNumber(dateObj) {
  const newDate = new Date(
    Date.UTC(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())
  );
  const dayNumber = newDate.getUTCDay() || 7;
  newDate.setUTCDate(newDate.getUTCDate() + 4 - dayNumber);
  const yearStart = new Date(Date.UTC(newDate.getUTCFullYear(), 0, 1));
  return Math.ceil(((newDate - yearStart) / 86400000 + 1) / 7);
}

/**
 * Returns the start date of an ISO week in the specified year
 * @param {number} year
 * @param {number} weekNum
 */
export function getWeekStartDate(year, weekNum) {
  const baseDate = new Date(year, 0, 1 + (weekNum - 1) * 7);
  const dayOfWeek = baseDate.getDay();
  const isoWeekStart = new Date(baseDate);
  if (dayOfWeek <= 4) {
    isoWeekStart.setDate(baseDate.getDate() - dayOfWeek + 1);
  } else {
    isoWeekStart.setDate(baseDate.getDate() + 8 - dayOfWeek);
  }
  return isoWeekStart;
}