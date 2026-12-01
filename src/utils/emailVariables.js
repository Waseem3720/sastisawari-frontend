/** Email templates ke {{variables}} ke liye dummy sample values (preview ke liye). */
export const emailVariableSamples = {
  name: "John Doe",
  booking_id: "BK7423",
  pickup_location: "221B Baker Street, London",
  drop_location: "Heathrow Terminal 5",
  booking_time: "2025-04-29 14:30",
  driver_name: "Alex Driver",
  vehicle_number: "KA-01-AB-1234",
  total_fare: "$32.40",
  amount: "$25.00",
  referral_name: "Zainab",
  balance: "$145.00",
  transaction_id: "TXN-8842",
  city: "London",
  support_email: "info@sastisawari.pk",
};

/** "{{amount}} added" -> "$25.00 added". Unknown placeholder waisa hi rehta hai. */
export function fillEmailVariables(text, samples = emailVariableSamples) {
  return String(text ?? "").replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, key) => {
    const value = samples[key.toLowerCase()];
    return value === undefined ? match : value;
  });
}
