export const FREIGHT_VEHICLE_CATEGORIES = [
  { code: "rickshaw_xs", label: "Freight Rickshaw (XS)", defaultMaxKg: 300 },
  { code: "small_truck_s", label: "Small Pickup / Suzuki (S)", defaultMaxKg: 1000 },
  { code: "medium_truck_m", label: "Medium Truck / Mazda (M)", defaultMaxKg: 3000 },
  { code: "large_truck_l", label: "Large Truck (L)", defaultMaxKg: 7000 },
  { code: "closed_truck", label: "Closed Body Truck", defaultMaxKg: 5000 },
];

export const DEFAULT_FREIGHT_SETTINGS = {
  service_enabled: true,
  bidding_enabled: true,
  fixed_price_auto_accept: false,
  search_timer_seconds: 120,
  advance_booking_min_minutes: 0,
  pickup_otp_required: false,
  pickup_photo_required: false,
  delivery_otp_required: true,
  pod_photo_required: false,
  otp_max_attempts: 5,
  otp_lockout_minutes: 15,
  max_loaders: 4,
  loader_rate_per_person: 500,
  closed_body_surcharge: 400,
  passenger_assist_fee: 300,
  extra_stop_fee: 250,
  waiting_free_minutes: 15,
  waiting_charge_per_min: 15,
  fragile_surcharge: 200,
  insurance_percent: 1,
  max_declared_value: 500000,
  max_weight_kg: 10000,
  receiver_pays_enabled: true,
  cod_fee: 0,
  max_delivery_attempts: 2,
  retry_fee: 300,
  return_to_origin_fee_percent: 50,
  return_to_origin_min_fee: 300,
  default_min_bid_below_percent: 10,
  night_surcharge_enabled: false,
  night_start_hour: 22,
  night_end_hour: 5,
  allowed_vehicle_codes: [
    "rickshaw_xs",
    "small_truck_s",
    "medium_truck_m",
    "large_truck_l",
    "closed_truck",
  ],
};

function parseFiniteNumber(raw) {
  if (raw === "" || raw === null || raw === undefined || typeof raw === "boolean") {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

function validateCommonFreightFareFields(form) {
  const baseFare = parseFiniteNumber(form?.base_fare);
  const minDistance = parseFiniteNumber(form?.min_distance_km);
  const minFare = parseFiniteNumber(form?.min_fare);
  const perKmRate = parseFiniteNumber(form?.per_km_rate);
  const perMinRate = parseFiniteNumber(form?.per_minute_rate ?? 0);
  const loaderRate = parseFiniteNumber(form?.loader_rate_per_person ?? 500);
  const closedBodySurcharge = parseFiniteNumber(form?.closed_body_surcharge ?? 0);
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
  if (loaderRate === null || loaderRate < 0) {
    return { ok: false, error: "Loader rate per person must be 0 or greater." };
  }
  if (closedBodySurcharge === null || closedBodySurcharge < 0) {
    return { ok: false, error: "Closed body surcharge must be 0 or greater." };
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
      loader_rate_per_person: Number(loaderRate.toFixed(2)),
      closed_body_surcharge: Number(closedBodySurcharge.toFixed(2)),
      night_surcharge_flat: Number(nightFlat.toFixed(2)),
    },
  };
}

export function validateFreightVehicleFareInput(form) {
  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!vehicleCode) {
    return { ok: false, error: "Please select a Freight vehicle category." };
  }

  const common = validateCommonFreightFareFields(form);
  if (!common.ok) return common;

  let maxWeightOverride = null;
  if (
    form?.max_weight_kg_override !== undefined &&
    form?.max_weight_kg_override !== null &&
    String(form.max_weight_kg_override).trim() !== ""
  ) {
    const parsedWeight = parseFiniteNumber(form.max_weight_kg_override);
    if (parsedWeight === null || parsedWeight <= 0) {
      return { ok: false, error: "Max cargo weight override (kg) must be greater than 0." };
    }
    maxWeightOverride = Number(parsedWeight.toFixed(2));
  }

  let maxVolumeCbm = null;
  if (
    form?.max_volume_cbm !== undefined &&
    form?.max_volume_cbm !== null &&
    String(form.max_volume_cbm).trim() !== ""
  ) {
    const parsedVol = parseFiniteNumber(form.max_volume_cbm);
    if (parsedVol === null || parsedVol <= 0) {
      return { ok: false, error: "Max cargo volume (CBM) must be greater than 0." };
    }
    maxVolumeCbm = Number(parsedVol.toFixed(2));
  }

  return {
    ok: true,
    value: {
      vehicle_type_code: vehicleCode,
      ...common.fields,
      max_weight_kg_override: maxWeightOverride,
      max_volume_cbm: maxVolumeCbm,
      is_active: form?.is_active !== false,
    },
  };
}

export function validateFreightZoneFareInput(form) {
  const zoneId = String(form?.zone_id || "").trim();
  if (!zoneId) {
    return { ok: false, error: "Please select an operational zone." };
  }
  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!vehicleCode) {
    return { ok: false, error: "Please select a Freight vehicle category." };
  }

  const common = validateCommonFreightFareFields(form);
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

export function validateFreightSettingsInput(settings) {
  const searchTimer = parseFiniteNumber(settings?.search_timer_seconds);
  const advanceMins = parseFiniteNumber(settings?.advance_booking_min_minutes ?? 0);
  const otpMaxAttempts = parseFiniteNumber(settings?.otp_max_attempts ?? 5);
  const otpLockoutMinutes = parseFiniteNumber(settings?.otp_lockout_minutes ?? 15);
  const maxLoaders = parseFiniteNumber(settings?.max_loaders ?? 4);
  const loaderRate = parseFiniteNumber(settings?.loader_rate_per_person ?? 500);
  const closedBodySurcharge = parseFiniteNumber(settings?.closed_body_surcharge ?? 400);
  const passengerAssistFee = parseFiniteNumber(settings?.passenger_assist_fee ?? 300);
  const extraStopFee = parseFiniteNumber(settings?.extra_stop_fee ?? 250);
  const waitingFreeMins = parseFiniteNumber(settings?.waiting_free_minutes ?? 15);
  const waitingPerMin = parseFiniteNumber(settings?.waiting_charge_per_min ?? 15);
  const fragileSurcharge = parseFiniteNumber(settings?.fragile_surcharge ?? 200);
  const insurancePct = parseFiniteNumber(settings?.insurance_percent ?? 1);
  const maxDeclaredValue = parseFiniteNumber(settings?.max_declared_value ?? 500000);
  const maxWeightKg = parseFiniteNumber(settings?.max_weight_kg ?? 10000);
  const codFee = parseFiniteNumber(settings?.cod_fee ?? 0);
  const maxAttempts = parseFiniteNumber(settings?.max_delivery_attempts ?? 2);
  const retryFee = parseFiniteNumber(settings?.retry_fee ?? 300);
  const rtoPct = parseFiniteNumber(settings?.return_to_origin_fee_percent ?? 50);
  const rtoMinFee = parseFiniteNumber(settings?.return_to_origin_min_fee ?? 300);
  const bidDiscountPct = parseFiniteNumber(settings?.default_min_bid_below_percent ?? 10);

  if (searchTimer === null || searchTimer < 15 || searchTimer > 3600) {
    return { ok: false, error: "Search timer must be between 15 and 3600 seconds." };
  }
  if (advanceMins === null || !Number.isInteger(advanceMins) || advanceMins < 0 || advanceMins > 43200) {
    return { ok: false, error: "Advance booking minimum notice must be between 0 and 43200 minutes." };
  }
  if (otpMaxAttempts === null || !Number.isInteger(otpMaxAttempts) || otpMaxAttempts < 1 || otpMaxAttempts > 20) {
    return { ok: false, error: "OTP max attempts must be an integer between 1 and 20." };
  }
  if (otpLockoutMinutes === null || !Number.isInteger(otpLockoutMinutes) || otpLockoutMinutes < 1 || otpLockoutMinutes > 1440) {
    return { ok: false, error: "OTP lockout duration must be between 1 and 1440 minutes." };
  }
  if (maxLoaders === null || !Number.isInteger(maxLoaders) || maxLoaders < 0 || maxLoaders > 10) {
    return { ok: false, error: "Max loaders must be an integer between 0 and 10." };
  }
  if (loaderRate === null || loaderRate < 0 || closedBodySurcharge === null || closedBodySurcharge < 0 || passengerAssistFee === null || passengerAssistFee < 0) {
    return { ok: false, error: "Loader, closed-body, and helper assist fees must be 0 or greater." };
  }
  if (extraStopFee === null || extraStopFee < 0 || waitingFreeMins === null || !Number.isInteger(waitingFreeMins) || waitingFreeMins < 0 || waitingPerMin === null || waitingPerMin < 0) {
    return { ok: false, error: "Extra stop fee and waiting charges must be valid non-negative numbers." };
  }
  if (fragileSurcharge === null || fragileSurcharge < 0) {
    return { ok: false, error: "Fragile handling surcharge must be 0 or greater." };
  }
  if (insurancePct === null || insurancePct < 0 || insurancePct > 50) {
    return { ok: false, error: "Insurance percentage must be between 0% and 50%." };
  }
  if (maxDeclaredValue === null || maxDeclaredValue < 0 || maxWeightKg === null || maxWeightKg <= 0) {
    return { ok: false, error: "Max declared cargo value (>= 0) and max cargo weight (> 0 kg) must be valid." };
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
  if (rtoPct === null || rtoPct < 0 || rtoPct > 200 || rtoMinFee === null || rtoMinFee < 0) {
    return { ok: false, error: "Return-to-origin fee percentage (0–200%) and min fee (>= 0) must be valid." };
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

  const allowedVehicleCodes = Array.isArray(settings?.allowed_vehicle_codes)
    ? [...new Set(settings.allowed_vehicle_codes.map((c) => String(c || "").trim().toLowerCase()).filter(Boolean))]
    : [];
  if (allowedVehicleCodes.length === 0) {
    return { ok: false, error: "At least one Freight vehicle category must remain enabled." };
  }

  return {
    ok: true,
    value: {
      service_enabled: settings?.service_enabled !== false,
      bidding_enabled: settings?.bidding_enabled !== false,
      fixed_price_auto_accept: Boolean(settings?.fixed_price_auto_accept),
      search_timer_seconds: Math.round(searchTimer),
      advance_booking_min_minutes: Math.round(advanceMins),
      pickup_otp_required: Boolean(settings?.pickup_otp_required),
      pickup_photo_required: Boolean(settings?.pickup_photo_required),
      delivery_otp_required: settings?.delivery_otp_required !== false,
      pod_photo_required: Boolean(settings?.pod_photo_required),
      otp_max_attempts: Math.round(otpMaxAttempts),
      otp_lockout_minutes: Math.round(otpLockoutMinutes),
      max_loaders: Math.round(maxLoaders),
      loader_rate_per_person: Number(loaderRate.toFixed(2)),
      closed_body_surcharge: Number(closedBodySurcharge.toFixed(2)),
      passenger_assist_fee: Number(passengerAssistFee.toFixed(2)),
      extra_stop_fee: Number(extraStopFee.toFixed(2)),
      waiting_free_minutes: Math.round(waitingFreeMins),
      waiting_charge_per_min: Number(waitingPerMin.toFixed(2)),
      fragile_surcharge: Number(fragileSurcharge.toFixed(2)),
      insurance_percent: Number(insurancePct.toFixed(2)),
      max_declared_value: Number(maxDeclaredValue.toFixed(2)),
      max_weight_kg: Number(maxWeightKg.toFixed(2)),
      receiver_pays_enabled: settings?.receiver_pays_enabled !== false,
      cod_fee: Number(codFee.toFixed(2)),
      max_delivery_attempts: Math.round(maxAttempts),
      retry_fee: Number(retryFee.toFixed(2)),
      return_to_origin_fee_percent: Number(rtoPct.toFixed(2)),
      return_to_origin_min_fee: Number(rtoMinFee.toFixed(2)),
      default_min_bid_below_percent: Number(bidDiscountPct.toFixed(2)),
      night_surcharge_enabled: Boolean(settings?.night_surcharge_enabled),
      night_start_hour: Math.round(nightStart ?? 22),
      night_end_hour: Math.round(nightEnd ?? 5),
      allowed_vehicle_codes: allowedVehicleCodes,
    },
  };
}
