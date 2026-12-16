export const DEFAULT_RENTAL_SETTINGS = {
  service_enabled: true,
  bidding_enabled: false,
  search_timer_seconds: 120,
  min_booked_hours: 1,
  max_booked_hours: 24,
  overtime_grace_minutes: 10,
  default_min_bid_below_percent: 10,
  allow_with_driver: true,
  allow_self_drive: false,
  require_destination_address: false,
  cancellation_free_window_mins: 60,
  advance_booking_min_minutes: 0,
  allowed_vehicle_codes: ["rikshaw", "car", "premium"],
};

function parseFiniteNumber(raw) {
  if (raw === "" || raw === null || raw === undefined || typeof raw === "boolean") {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function validateRentalPackageInput(form) {
  const title = String(form?.title || "").trim();
  if (title.length < 2 || title.length > 100) {
    return { ok: false, error: "Package title must be between 2 and 100 characters." };
  }

  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!vehicleCode) {
    return { ok: false, error: "Please select a vehicle category." };
  }

  const baseFare = parseFiniteNumber(form?.base_fare);
  const includedHours = parseFiniteNumber(form?.included_hours);
  const includedDistance = parseFiniteNumber(form?.included_distance_km);
  const extraKmFare = parseFiniteNumber(form?.extra_km_fare);
  const extraHourFare = parseFiniteNumber(form?.extra_hour_fare);

  if (baseFare === null || baseFare < 0) {
    return { ok: false, error: "Base fare must be 0 or greater." };
  }
  if (includedHours === null || !Number.isInteger(includedHours) || includedHours < 1 || includedHours > 168) {
    return { ok: false, error: "Included hours must be a whole number between 1 and 168." };
  }
  if (includedDistance === null || !Number.isInteger(includedDistance) || includedDistance < 0) {
    return { ok: false, error: "Included distance (km) must be a whole number 0 or greater." };
  }
  if (extraKmFare === null || extraKmFare < 0) {
    return { ok: false, error: "Extra km fare must be 0 or greater." };
  }
  if (extraHourFare === null || extraHourFare < 0) {
    return { ok: false, error: "Extra hour fare must be 0 or greater." };
  }

  const withDriverAvailable = form?.with_driver_available !== false;
  const selfDriveAvailable = Boolean(form?.self_drive_available);
  if (!withDriverAvailable && !selfDriveAvailable) {
    return { ok: false, error: "Enable at least one mode: With Driver or Self-Drive." };
  }

  return {
    ok: true,
    payload: {
      title,
      description: form?.description ? String(form.description).trim().slice(0, 500) : null,
      vehicle_type_code: vehicleCode,
      base_fare: Number(baseFare.toFixed(2)),
      included_hours: includedHours,
      included_distance_km: includedDistance,
      extra_km_fare: Number(extraKmFare.toFixed(2)),
      extra_hour_fare: Number(extraHourFare.toFixed(2)),
      with_driver_available: withDriverAvailable,
      self_drive_available: selfDriveAvailable,
      is_active: form?.is_active !== false,
    },
  };
}

export function validateRentalSettingsInput(form) {
  const searchTimer = parseFiniteNumber(form?.search_timer_seconds);
  const minHours = parseFiniteNumber(form?.min_booked_hours);
  const maxHours = parseFiniteNumber(form?.max_booked_hours);
  const graceMins = parseFiniteNumber(form?.overtime_grace_minutes);
  const bidPct = parseFiniteNumber(form?.default_min_bid_below_percent);
  const cancelWindow = parseFiniteNumber(form?.cancellation_free_window_mins);
  const advanceNotice = parseFiniteNumber(form?.advance_booking_min_minutes);

  if (searchTimer === null || !Number.isInteger(searchTimer) || searchTimer < 15 || searchTimer > 3600) {
    return { ok: false, error: "Search timer must be an integer between 15 and 3600 seconds." };
  }
  if (minHours === null || !Number.isInteger(minHours) || minHours < 1 || minHours > 168) {
    return { ok: false, error: "Minimum booked hours must be an integer between 1 and 168." };
  }
  if (maxHours === null || !Number.isInteger(maxHours) || maxHours < minHours || maxHours > 720) {
    return { ok: false, error: "Maximum booked hours must be >= minimum booked hours (up to 720)." };
  }
  if (graceMins === null || !Number.isInteger(graceMins) || graceMins < 0 || graceMins > 120) {
    return { ok: false, error: "Overtime grace minutes must be between 0 and 120." };
  }
  if (bidPct === null || bidPct < 0 || bidPct > 100) {
    return { ok: false, error: "Minimum bid below package fare (%) must be between 0 and 100." };
  }
  if (cancelWindow === null || !Number.isInteger(cancelWindow) || cancelWindow < 0 || cancelWindow > 10080) {
    return { ok: false, error: "Free cancellation window (minutes) must be between 0 and 10080." };
  }
  if (advanceNotice === null || !Number.isInteger(advanceNotice) || advanceNotice < 0 || advanceNotice > 10080) {
    return { ok: false, error: "Advance booking notice (minutes) must be between 0 and 10080." };
  }

  const allowWithDriver = form?.allow_with_driver !== false;
  const allowSelfDrive = Boolean(form?.allow_self_drive);
  if (!allowWithDriver && !allowSelfDrive) {
    return { ok: false, error: "Enable at least one Rental driver option (With Driver or Self-Drive)." };
  }

  const allowedVehicles = Array.isArray(form?.allowed_vehicle_codes)
    ? form.allowed_vehicle_codes.map((c) => String(c || "").trim().toLowerCase()).filter(Boolean)
    : [];
  if (allowedVehicles.length === 0) {
    return { ok: false, error: "Select at least one allowed vehicle category for Rental bookings." };
  }

  return {
    ok: true,
    payload: {
      service_enabled: Boolean(form?.service_enabled),
      bidding_enabled: Boolean(form?.bidding_enabled),
      search_timer_seconds: searchTimer,
      min_booked_hours: minHours,
      max_booked_hours: maxHours,
      overtime_grace_minutes: graceMins,
      default_min_bid_below_percent: Number(bidPct.toFixed(2)),
      allow_with_driver: allowWithDriver,
      allow_self_drive: allowSelfDrive,
      require_destination_address: Boolean(form?.require_destination_address),
      cancellation_free_window_mins: cancelWindow,
      advance_booking_min_minutes: advanceNotice,
      allowed_vehicle_codes: [...new Set(allowedVehicles)],
    },
  };
}
