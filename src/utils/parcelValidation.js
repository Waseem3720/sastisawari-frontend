export const DEFAULT_PARCEL_WEIGHT_TIERS = [
  { code: "small_5kg", label: "Small (Up to 5 kg)", max_kg: 5, surcharge: 0, is_active: true },
  { code: "medium_15kg", label: "Medium (5–15 kg)", max_kg: 15, surcharge: 60, is_active: true },
  { code: "large_20kg", label: "Large (15–20 kg)", max_kg: 20, surcharge: 120, is_active: true },
  { code: "heavy_30kg", label: "Heavy (20–30 kg)", max_kg: 30, surcharge: 220, is_active: true },
];

export const DEFAULT_PARCEL_SETTINGS = {
  service_enabled: true,
  bidding_enabled: true,
  search_timer_seconds: 120,
  pickup_otp_required: false,
  delivery_otp_required: true,
  pod_photo_required: false,
  otp_max_attempts: 5,
  otp_lockout_minutes: 15,
  to_door_fee: 30,
  to_building_fee: 0,
  fragile_surcharge: 50,
  insurance_percent: 1,
  max_declared_value: 100000,
  receiver_pays_enabled: true,
  cod_fee: 0,
  max_delivery_attempts: 2,
  retry_fee: 0,
  return_to_sender_fee_percent: 50,
  return_to_sender_min_fee: 50,
  default_min_bid_below_percent: 10,
  night_surcharge_enabled: false,
  night_start_hour: 22,
  night_end_hour: 5,
  allowed_vehicle_codes: ["bike", "rikshaw", "car"],
  weight_tiers: DEFAULT_PARCEL_WEIGHT_TIERS,
};

function parseFiniteNumber(raw) {
  if (raw === "" || raw === null || raw === undefined || typeof raw === "boolean") {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function validateCommonParcelFareFields(form) {
  const baseFare = parseFiniteNumber(form?.base_fare);
  const minDistance = parseFiniteNumber(form?.min_distance_km);
  const minFare = parseFiniteNumber(form?.min_fare);
  const perKmRate = parseFiniteNumber(form?.per_km_rate);
  const perMinRate = parseFiniteNumber(form?.per_minute_rate ?? 0);
  const nightFlat = parseFiniteNumber(form?.night_surcharge_flat ?? 0);

  if (baseFare === null || baseFare < 0) {
    return { ok: false, error: "Base fare must be 0 or greater." };
  }
  if (minDistance === null || minDistance < 0) {
    return { ok: false, error: "Minimum included distance (km) must be 0 or greater." };
  }
  if (minFare === null || minFare < 0) {
    return { ok: false, error: "Minimum fare must be 0 or greater." };
  }
  if (perKmRate === null || perKmRate < 0) {
    return { ok: false, error: "Per-kilometre rate must be 0 or greater." };
  }
  if (perMinRate === null || perMinRate < 0) {
    return { ok: false, error: "Per-minute rate must be 0 or greater." };
  }
  if (nightFlat === null || nightFlat < 0) {
    return { ok: false, error: "Night flat surcharge must be 0 or greater." };
  }

  return {
    ok: true,
    fields: {
      base_fare: Number(baseFare.toFixed(2)),
      min_distance_km: Number(minDistance.toFixed(2)),
      min_fare: Number(minFare.toFixed(2)),
      per_km_rate: Number(perKmRate.toFixed(2)),
      per_minute_rate: Number(perMinRate.toFixed(2)),
      night_surcharge_flat: Number(nightFlat.toFixed(2)),
    },
  };
}

export function validateParcelVehicleFareInput(form) {
  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!vehicleCode) {
    return { ok: false, error: "Please select a vehicle category." };
  }

  const common = validateCommonParcelFareFields(form);
  if (!common.ok) return common;

  let maxWeightOverride = null;
  if (
    form?.max_weight_kg_override !== undefined &&
    form?.max_weight_kg_override !== null &&
    String(form.max_weight_kg_override).trim() !== ""
  ) {
    const parsedWeight = parseFiniteNumber(form.max_weight_kg_override);
    if (parsedWeight === null || parsedWeight <= 0) {
      return { ok: false, error: "Max weight override (kg) must be greater than 0." };
    }
    maxWeightOverride = Number(parsedWeight.toFixed(2));
  }

  return {
    ok: true,
    value: {
      vehicle_type_code: vehicleCode,
      ...common.fields,
      max_weight_kg_override: maxWeightOverride,
      is_active: form?.is_active !== false,
    },
  };
}

export function validateParcelZoneFareInput(form) {
  const zoneId = String(form?.zone_id || "").trim();
  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!zoneId) {
    return { ok: false, error: "Please select an operational zone." };
  }
  if (!vehicleCode) {
    return { ok: false, error: "Please select a vehicle category." };
  }

  const common = validateCommonParcelFareFields(form);
  if (!common.ok) return common;

  return {
    ok: true,
    value: {
      zone_id: zoneId,
      vehicle_type_code: vehicleCode,
      ...common.fields,
      is_active: form?.is_active !== false,
    },
  };
}

export function validateParcelSettingsInput(settings) {
  const searchTimer = parseFiniteNumber(settings?.search_timer_seconds ?? 120);
  const otpMaxAttempts = parseFiniteNumber(settings?.otp_max_attempts);
  const otpLockoutMinutes = parseFiniteNumber(settings?.otp_lockout_minutes);
  const toDoorFee = parseFiniteNumber(settings?.to_door_fee);
  const toBuildingFee = parseFiniteNumber(settings?.to_building_fee);
  const fragileSurcharge = parseFiniteNumber(settings?.fragile_surcharge);
  const insurancePct = parseFiniteNumber(settings?.insurance_percent);
  const maxDeclaredValue = parseFiniteNumber(settings?.max_declared_value);
  const codFee = parseFiniteNumber(settings?.cod_fee);
  const maxAttempts = parseFiniteNumber(settings?.max_delivery_attempts);
  const retryFee = parseFiniteNumber(settings?.retry_fee);
  const rtsPct = parseFiniteNumber(settings?.return_to_sender_fee_percent);
  const rtsMinFee = parseFiniteNumber(settings?.return_to_sender_min_fee);
  const bidDiscountPct = parseFiniteNumber(settings?.default_min_bid_below_percent);

  if (searchTimer === null || !Number.isInteger(searchTimer) || searchTimer < 15) {
    return { ok: false, error: "Parcel search timer must be an integer of at least 15 seconds." };
  }
  if (otpMaxAttempts === null || !Number.isInteger(otpMaxAttempts) || otpMaxAttempts < 1 || otpMaxAttempts > 20) {
    return { ok: false, error: "OTP max attempts must be an integer between 1 and 20." };
  }
  if (otpLockoutMinutes === null || !Number.isInteger(otpLockoutMinutes) || otpLockoutMinutes < 1 || otpLockoutMinutes > 1440) {
    return { ok: false, error: "OTP lockout duration must be between 1 and 1440 minutes." };
  }
  if (toDoorFee === null || toDoorFee < 0 || toBuildingFee === null || toBuildingFee < 0) {
    return { ok: false, error: "Delivery mode fees must be 0 or greater." };
  }
  if (fragileSurcharge === null || fragileSurcharge < 0) {
    return { ok: false, error: "Fragile handling surcharge must be 0 or greater." };
  }
  if (insurancePct === null || insurancePct < 0 || insurancePct > 50) {
    return { ok: false, error: "Insurance percentage must be between 0% and 50%." };
  }
  if (maxDeclaredValue === null || maxDeclaredValue < 0) {
    return { ok: false, error: "Max declared parcel value must be 0 or greater." };
  }
  if (codFee === null || codFee < 0) {
    return { ok: false, error: "Cash-on-delivery fee must be 0 or greater." };
  }
  if (maxAttempts === null || !Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10) {
    return { ok: false, error: "Max delivery attempts must be an integer between 1 and 10." };
  }
  if (retryFee === null || retryFee < 0) {
    return { ok: false, error: "Retry fee must be 0 or greater." };
  }
  if (rtsPct === null || rtsPct < 0 || rtsPct > 200 || rtsMinFee === null || rtsMinFee < 0) {
    return { ok: false, error: "Return-to-sender fee percentage (0–200%) and min fee (>= 0) must be valid." };
  }
  if (bidDiscountPct === null || bidDiscountPct < 0 || bidDiscountPct > 100) {
    return { ok: false, error: "Allowed bid discount below floor must be between 0% and 100%." };
  }

  const nightStart = parseFiniteNumber(settings?.night_start_hour ?? 22);
  const nightEnd = parseFiniteNumber(settings?.night_end_hour ?? 5);
  if (settings?.night_surcharge_enabled) {
    if (
      nightStart === null ||
      !Number.isInteger(nightStart) ||
      nightStart < 0 ||
      nightStart > 23 ||
      nightEnd === null ||
      !Number.isInteger(nightEnd) ||
      nightEnd < 0 ||
      nightEnd > 23 ||
      nightStart === nightEnd
    ) {
      return { ok: false, error: "Night start and end hours must be different integers between 0 and 23." };
    }
  }

  const tiers = Array.isArray(settings?.weight_tiers) ? settings.weight_tiers : [];
  if (tiers.length === 0) {
    return { ok: false, error: "At least one Parcel weight tier is required." };
  }
  const normalizedTiers = [];
  for (const tier of tiers) {
    const code = String(tier?.code || "").trim().toLowerCase();
    const label = String(tier?.label || "").trim();
    const maxKg = parseFiniteNumber(tier?.max_kg);
    const surcharge = parseFiniteNumber(tier?.surcharge ?? 0);
    if (!code || !label) {
      return { ok: false, error: "Every weight tier must include a code and label." };
    }
    if (maxKg === null || maxKg <= 0) {
      return { ok: false, error: `Weight tier "${label}" requires a positive max_kg.` };
    }
    if (surcharge === null || surcharge < 0) {
      return { ok: false, error: `Weight tier "${label}" surcharge must be 0 or greater.` };
    }
    normalizedTiers.push({
      code,
      label,
      max_kg: Number(maxKg.toFixed(2)),
      surcharge: Number(surcharge.toFixed(2)),
      is_active: tier?.is_active !== false,
    });
  }
  if (!normalizedTiers.some((t) => t.is_active)) {
    return { ok: false, error: "At least one Parcel weight tier must remain active." };
  }

  const allowedVehicleCodes = Array.isArray(settings?.allowed_vehicle_codes)
    ? [...new Set(settings.allowed_vehicle_codes.map((c) => String(c || "").trim().toLowerCase()).filter(Boolean))]
    : [];

  return {
    ok: true,
    value: {
      service_enabled: settings?.service_enabled !== false,
      bidding_enabled: settings?.bidding_enabled !== false,
      search_timer_seconds: Math.round(searchTimer),
      pickup_otp_required: Boolean(settings?.pickup_otp_required),
      delivery_otp_required: settings?.delivery_otp_required !== false,
      pod_photo_required: Boolean(settings?.pod_photo_required),
      otp_max_attempts: Math.round(otpMaxAttempts),
      otp_lockout_minutes: Math.round(otpLockoutMinutes),
      to_door_fee: Number(toDoorFee.toFixed(2)),
      to_building_fee: Number(toBuildingFee.toFixed(2)),
      fragile_surcharge: Number(fragileSurcharge.toFixed(2)),
      insurance_percent: Number(insurancePct.toFixed(2)),
      max_declared_value: Number(maxDeclaredValue.toFixed(2)),
      receiver_pays_enabled: settings?.receiver_pays_enabled !== false,
      cod_fee: Number(codFee.toFixed(2)),
      max_delivery_attempts: Math.round(maxAttempts),
      retry_fee: Number(retryFee.toFixed(2)),
      return_to_sender_fee_percent: Number(rtsPct.toFixed(2)),
      return_to_sender_min_fee: Number(rtsMinFee.toFixed(2)),
      default_min_bid_below_percent: Number(bidDiscountPct.toFixed(2)),
      night_surcharge_enabled: Boolean(settings?.night_surcharge_enabled),
      night_start_hour: Math.round(nightStart ?? 22),
      night_end_hour: Math.round(nightEnd ?? 5),
      allowed_vehicle_codes: allowedVehicleCodes,
      weight_tiers: normalizedTiers,
    },
  };
}
