/* Shared formatters. */

export const MONTH_INDEX = {
  January: 0,
  February: 1,
  March: 2,
  April: 3,
  May: 4,
  June: 5,
  July: 6,
  August: 7,
  September: 8,
  October: 9,
  November: 10,
  December: 11,
};

export const MONTH_NAMES = Object.keys(MONTH_INDEX);

export function parseBookingDate(text) {
  const match = /^(\d{1,2}) (\w+) (\d{4}) (\d{1,2}):(\d{2}) (AM|PM)$/.exec(text.trim());
  if (!match) return new Date();

  const [, day, monthName, year, hour12, minute, meridiem] = match;
  let hour = Number(hour12) % 12;
  if (meridiem === "PM") hour += 12;

  return new Date(Number(year), MONTH_INDEX[monthName] ?? 0, Number(day), hour, Number(minute));
}

export function formatBookingDate(date) {
  const day = date.getDate();
  const month = MONTH_NAMES[date.getMonth()];
  const year = date.getFullYear();
  let hour = date.getHours();
  const meridiem = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  const minute = String(date.getMinutes()).padStart(2, "0");

  return `${day} ${month} ${year} ${hour}:${minute} ${meridiem}`;
}

export const formatRs = (amount) => `Rs ${Number(amount || 0).toFixed(2)}`;
