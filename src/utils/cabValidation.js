export const DEFAULT_CAB_SETTINGS = {
  is_enabled: false,
  min_rides_threshold: 2,
  demand_driver_ratio: 1.5,
  min_multiplier: 1.2,
  max_multiplier: 2.0,
  driver_bonus_share_percent: 80,
  cooldown_seconds: 100,
  night_surcharge_enabled: false,
  night_start_hour: 22,
  night_end_hour: 5,
  service_enabled: true,
  bidding_enabled: true,
};

export const DEFAULT_CAB_DISPATCH_SETTINGS = {
  search_timer_seconds: 120,
  driver_search_radius_km: 15,
  min_accept_amount: 0,
  min_bid_below_zone_percent: 0,
};

function parseFiniteNumber(raw) {
  if (raw === "" || raw === null || raw === undefined || typeof raw === "boolean") {
    return null;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

export function validateZoneInput(form, existingZones = [], editingId = null) {
  const name = String(form?.name || "").trim().replace(/\s+/g, " ");
  const city = String(form?.city || "").trim().replace(/\s+/g, " ");

  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Zone name must be between 2 and 100 characters." };
  }
  if (city.length < 2 || city.length > 50) {
    return { ok: false, error: "City name must be between 2 and 50 characters." };
  }

  const duplicate = (existingZones || []).find(
    (z) =>
      String(z.id) !== String(editingId || "") &&
      String(z.name || "").trim().toLowerCase() === name.toLowerCase()
  );
  if (duplicate) {
    return { ok: false, error: `Operational zone "${name}" already exists.` };
  }

  const centerLat = parseFiniteNumber(form?.center_lat);
  const centerLng = parseFiniteNumber(form?.center_lng);
  const radiusKm = parseFiniteNumber(form?.radius_km);

  if (centerLat === null || centerLat < -90 || centerLat > 90) {
    return { ok: false, error: "Center latitude must be a number between -90 and 90." };
  }
  if (centerLng === null || centerLng < -180 || centerLng > 180) {
    return { ok: false, error: "Center longitude must be a number between -180 and 180." };
  }
  if (radiusKm === null || radiusKm <= 0 || radiusKm > 500) {
    return { ok: false, error: "Coverage radius must be greater than 0 and up to 500 km." };
  }

  return {
    ok: true,
    value: {
      name,
      city,
      center_lat: Number(centerLat.toFixed(6)),
      center_lng: Number(centerLng.toFixed(6)),
      radius_km: Number(radiusKm.toFixed(2)),
      is_active: form?.is_active !== false,
    },
  };
}

function validateCommonFareFields(form) {
  const baseFare = parseFiniteNumber(form?.base_fare);
  const minDistance = parseFiniteNumber(form?.min_distance_km);
  const minFare = parseFiniteNumber(form?.min_fare);
  const perKmRate = parseFiniteNumber(form?.per_km_rate);
  const perMinRate = parseFiniteNumber(form?.per_minute_rate ?? 0);
  const waitCharge = parseFiniteNumber(form?.waiting_charge_per_min ?? 0);
  const nightFlat = parseFiniteNumber(form?.night_surcharge_flat ?? 0);

  if (baseFare === null || baseFare < 0) {
    return { ok: false, error: "Base fare must be a non-negative number." };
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
  if (waitCharge === null || waitCharge < 0) {
    return { ok: false, error: "Waiting charge per minute must be 0 or greater." };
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
      waiting_charge_per_min: Number(waitCharge.toFixed(2)),
      night_surcharge_flat: Number(nightFlat.toFixed(2)),
    },
  };
}

export function validateVehicleFareInput(form) {
  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!vehicleCode) {
    return { ok: false, error: "Please select a vehicle category." };
  }

  const common = validateCommonFareFields(form);
  if (!common.ok) return common;

  return {
    ok: true,
    value: {
      vehicle_type_code: vehicleCode,
      ...common.fields,
      is_active: form?.is_active !== false,
    },
  };
}

export function validateZoneFareInput(form) {
  const zoneId = String(form?.zone_id || "").trim();
  const vehicleCode = String(form?.vehicle_type_code || "").trim().toLowerCase();
  if (!zoneId) {
    return { ok: false, error: "Please select an operational zone." };
  }
  if (!vehicleCode) {
    return { ok: false, error: "Please select a vehicle category." };
  }

  const common = validateCommonFareFields(form);
  if (!common.ok) return common;

  return {
    ok: true,
    value: {
      zone_id: zoneId,
      vehicle_type_code: vehicleCode,
      ...common.fields,
    },
  };
}

export function validateCabSettingsInput(settings, dispatchSettings) {
  const minRides = parseFiniteNumber(settings?.min_rides_threshold);
  const ratio = parseFiniteNumber(settings?.demand_driver_ratio);
  const minMult = parseFiniteNumber(settings?.min_multiplier);
  const maxMult = parseFiniteNumber(settings?.max_multiplier);
  const bonusShare = parseFiniteNumber(settings?.driver_bonus_share_percent);
  const cooldown = parseFiniteNumber(settings?.cooldown_seconds);

  if (settings?.is_enabled) {
    if (minRides === null || !Number.isInteger(minRides) || minRides < 1) {
      return { ok: false, error: "Minimum active ride threshold must be an integer of at least 1." };
    }
    if (ratio === null || ratio <= 0) {
      return { ok: false, error: "Demand-to-driver ratio must be greater than 0." };
    }
    if (minMult === null || minMult < 1 || maxMult === null || maxMult < minMult) {
      return { ok: false, error: "Surge multipliers must satisfy 1.0 <= min multiplier <= max multiplier." };
    }
    if (bonusShare === null || bonusShare < 0 || bonusShare > 100) {
      return { ok: false, error: "Driver bonus share percentage must be between 0 and 100." };
    }
    if (cooldown === null || !Number.isInteger(cooldown) || cooldown < 0) {
      return { ok: false, error: "Demand measurement window must be a non-negative integer in seconds." };
    }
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
      return {
        ok: false,
        error: "Night start and end hours must be different integers between 0 and 23.",
      };
    }
  }

  const searchTimer = parseFiniteNumber(dispatchSettings?.search_timer_seconds);
  const searchRadius = parseFiniteNumber(dispatchSettings?.driver_search_radius_km);
  const minAccept = parseFiniteNumber(dispatchSettings?.min_accept_amount);
  const bidDiscount = parseFiniteNumber(dispatchSettings?.min_bid_below_zone_percent);

  if (searchTimer === null || !Number.isInteger(searchTimer) || searchTimer < 15) {
    return { ok: false, error: "Ride search timer must be at least 15 seconds." };
  }
  if (searchRadius === null || searchRadius <= 0 || searchRadius > 200) {
    return { ok: false, error: "Driver search radius must be between 1 and 200 km." };
  }
  if (minAccept === null || minAccept < 0) {
    return { ok: false, error: "Global minimum fare floor must be 0 or greater." };
  }
  if (bidDiscount === null || bidDiscount < 0 || bidDiscount > 100) {
    return { ok: false, error: "Allowed bid discount below floor must be between 0% and 100%." };
  }

  return {
    ok: true,
    cabSettings: {
      is_enabled: Boolean(settings?.is_enabled),
      min_rides_threshold: Math.max(1, Math.round(minRides ?? 2)),
      demand_driver_ratio: Number((ratio ?? 1.5).toFixed(2)),
      min_multiplier: Number((minMult ?? 1.2).toFixed(2)),
      max_multiplier: Number((maxMult ?? 2.0).toFixed(2)),
      driver_bonus_share_percent: Number((bonusShare ?? 80).toFixed(2)),
      cooldown_seconds: Math.max(0, Math.round(cooldown ?? 100)),
      night_surcharge_enabled: Boolean(settings?.night_surcharge_enabled),
      night_start_hour: Math.round(nightStart ?? 22),
      night_end_hour: Math.round(nightEnd ?? 5),
      service_enabled: settings?.service_enabled !== false,
      bidding_enabled: settings?.bidding_enabled !== false,
    },
    dispatchSettings: {
      search_timer_seconds: Math.round(searchTimer),
      driver_search_radius_km: Number(searchRadius.toFixed(2)),
      min_accept_amount: Number(minAccept.toFixed(2)),
      min_bid_below_zone_percent: Number(bidDiscount.toFixed(2)),
    },
  };
}
