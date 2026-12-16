export const TOLL_MODES = [
  {
    value: "included_in_fare",
    label: "Included in Fare",
    description: "Toll charges are bundled into the calculated Intercity fare.",
  },
  {
    value: "charged_separately",
    label: "Charged Separately",
    description: "Passenger pays motorway/toll charges separately from the trip fare.",
  },
  {
    value: "corridor_calculated",
    label: "Corridor-Calculated Tolls",
    description: "Apply the toll configured on the active corridor (or default corridor toll).",
  },
];

export const CORRIDOR_TOLL_MODES = [
  { value: "use_global", label: "Use Global Toll Policy" },
  ...TOLL_MODES.map(({ value, label }) => ({ value, label })),
];

export const SHARED_PRICING_MODES = [
  {
    value: "split_total_by_capacity",
    label: "Split Ride Fare by Vehicle Seats",
    description: "Divide the calculated personal fare evenly across vehicle seating capacity.",
  },
  {
    value: "fixed_per_seat",
    label: "Fixed Per-Seat Base Rate",
    description: "Charge a fixed per-seat base rate multiplied by booked seats.",
  },
  {
    value: "percentage_of_personal",
    label: "Percentage of Personal Fare (Per Seat)",
    description: "Charge each seat as a percentage of the full personal ride fare.",
  },
];

export const DEFAULT_INTERCITY_SETTINGS = {
  personal_enabled: true,
  personal_multiplier: 1,
  shared_enabled: true,
  shared_pricing_mode: "split_total_by_capacity",
  shared_per_seat_rate: 0,
  shared_seat_percentage: 30,
  shared_min_seats_per_booking: 1,
  shared_max_seats_per_booking: 4,
  shared_use_vehicle_seating_capacity: true,
  motorway_toll_enabled: true,
  default_toll_mode: "included_in_fare",
  separate_toll_amount: 0,
  corridor_default_toll_amount: 0,
};

function parseFiniteNumber(raw) {
  if (raw === "" || raw === null || raw === undefined || typeof raw === "boolean") {
    return NaN;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? num : NaN;
}

export function normalizeCityName(name) {
  return String(name || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function normalizeVehicleCode(code) {
  return String(code || "").trim().toLowerCase();
}

export function validateCityInput(input, existingCities = [], editingCityId = null) {
  const name = String(input?.name || "")
    .trim()
    .replace(/\s+/g, " ");
  if (!name) {
    return { ok: false, error: "City name is required." };
  }
  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "City name must be between 2 and 100 characters." };
  }

  const normalizedName = normalizeCityName(name);
  const duplicate = existingCities.find(
    (city) => city.id !== editingCityId && normalizeCityName(city.name) === normalizedName
  );
  if (duplicate) {
    return { ok: false, error: `A supported city named "${duplicate.name}" already exists.` };
  }

  const latitude = parseFiniteNumber(input?.latitude);
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
    return { ok: false, error: "Latitude must be a valid number between -90 and 90." };
  }

  const longitude = parseFiniteNumber(input?.longitude);
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    return { ok: false, error: "Longitude must be a valid number between -180 and 180." };
  }

  return {
    ok: true,
    value: {
      name,
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
      is_active: input?.is_active !== false,
    },
  };
}

export function hasDuplicateActiveCorridor(
  candidate,
  existingCorridors = [],
  editingCorridorId = null
) {
  if (!candidate?.is_active) return false;
  const originId = String(candidate.origin_city_id || "");
  const destId = String(candidate.destination_city_id || "");
  const vehicleCode = normalizeVehicleCode(candidate.vehicle_type_code);

  return existingCorridors.some((item) => {
    if (item.id === editingCorridorId || !item.is_active) return false;
    return (
      String(item.origin_city_id || "") === originId &&
      String(item.destination_city_id || "") === destId &&
      normalizeVehicleCode(item.vehicle_type_code) === vehicleCode
    );
  });
}

export function validateCorridorInput(
  input,
  existingCorridors = [],
  cities = [],
  vehicleTypes = [],
  editingCorridorId = null
) {
  const originId = String(input?.origin_city_id || "").trim();
  const destId = String(input?.destination_city_id || "").trim();
  if (!originId) {
    return { ok: false, error: "Origin city is required." };
  }
  if (!destId) {
    return { ok: false, error: "Destination city is required." };
  }
  if (originId === destId) {
    return { ok: false, error: "Origin and destination cities must be different." };
  }

  if (cities.length > 0) {
    const originExists = cities.some((c) => String(c.id) === originId);
    const destExists = cities.some((c) => String(c.id) === destId);
    if (!originExists || !destExists) {
      return { ok: false, error: "Selected origin or destination city was not found." };
    }
  }

  const vehicleCode = normalizeVehicleCode(input?.vehicle_type_code);
  if (vehicleCode && vehicleTypes.length > 0) {
    const validVehicle = vehicleTypes.some(
      (vt) => normalizeVehicleCode(vt.code) === vehicleCode
    );
    if (!validVehicle) {
      return { ok: false, error: `Unknown vehicle category "${vehicleCode}".` };
    }
  }

  const baseFare = parseFiniteNumber(input?.base_fare);
  if (!Number.isFinite(baseFare) || baseFare < 0) {
    return { ok: false, error: "Base fare must be a non-negative number." };
  }

  const includedDistance = parseFiniteNumber(input?.included_distance_km);
  if (!Number.isFinite(includedDistance) || includedDistance < 0) {
    return { ok: false, error: "Included distance (km) must be a non-negative number." };
  }

  const extraPerKm = parseFiniteNumber(input?.extra_per_km_rate);
  if (!Number.isFinite(extraPerKm) || extraPerKm < 0) {
    return { ok: false, error: "Additional per-km rate must be a non-negative number." };
  }

  const tollMode = String(input?.toll_mode || "use_global").trim();
  const allowedCorridorModes = new Set(CORRIDOR_TOLL_MODES.map((m) => m.value));
  if (!allowedCorridorModes.has(tollMode)) {
    return { ok: false, error: "Invalid corridor toll configuration." };
  }

  const requiresTollAmount =
    tollMode === "charged_separately" || tollMode === "corridor_calculated";
  const tollAmount = requiresTollAmount
    ? parseFiniteNumber(input?.toll_amount ?? 0)
    : 0;
  if (!Number.isFinite(tollAmount) || tollAmount < 0) {
    return { ok: false, error: "Corridor toll amount must be a non-negative number." };
  }

  const normalized = {
    origin_city_id: originId,
    destination_city_id: destId,
    vehicle_type_code: vehicleCode || null,
    base_fare: Number(baseFare.toFixed(2)),
    included_distance_km: Number(includedDistance.toFixed(2)),
    extra_per_km_rate: Number(extraPerKm.toFixed(2)),
    toll_mode: tollMode,
    toll_amount: Number(tollAmount.toFixed(2)),
    is_active: input?.is_active !== false,
  };

  if (hasDuplicateActiveCorridor(normalized, existingCorridors, editingCorridorId)) {
    return {
      ok: false,
      error:
        "An active corridor with the same origin city, destination city, and vehicle category already exists.",
    };
  }

  return { ok: true, value: normalized };
}

export function validateRideModeSettings(input) {
  const personalEnabled = input?.personal_enabled !== false;
  const sharedEnabled = input?.shared_enabled !== false;
  if (!personalEnabled && !sharedEnabled) {
    return {
      ok: false,
      error: "At least one Intercity booking mode (Personal or Shared) must remain enabled.",
    };
  }

  const personalMultiplier = personalEnabled
    ? parseFiniteNumber(input?.personal_multiplier)
    : parseFiniteNumber(input?.personal_multiplier ?? 1) || 1;
  if (!Number.isFinite(personalMultiplier) || personalMultiplier <= 0) {
    return { ok: false, error: "Personal ride fare multiplier must be greater than 0." };
  }

  const pricingMode = String(input?.shared_pricing_mode || "split_total_by_capacity").trim();
  const allowedSharedModes = new Set(SHARED_PRICING_MODES.map((m) => m.value));
  if (!allowedSharedModes.has(pricingMode)) {
    return { ok: false, error: "Invalid shared pricing mode." };
  }

  const perSeatRate =
    sharedEnabled && pricingMode === "fixed_per_seat"
      ? parseFiniteNumber(input?.shared_per_seat_rate)
      : Math.max(0, parseFiniteNumber(input?.shared_per_seat_rate ?? 0) || 0);
  if (!Number.isFinite(perSeatRate) || perSeatRate < 0) {
    return { ok: false, error: "Fixed per-seat rate must be a non-negative number." };
  }

  const rawSeatPct = parseFiniteNumber(input?.shared_seat_percentage ?? 30);
  const seatPercentage =
    sharedEnabled && pricingMode === "percentage_of_personal"
      ? parseFiniteNumber(input?.shared_seat_percentage)
      : Number.isFinite(rawSeatPct) && rawSeatPct > 0 && rawSeatPct <= 100
        ? rawSeatPct
        : 30;
  if (!Number.isFinite(seatPercentage) || seatPercentage <= 0 || seatPercentage > 100) {
    return { ok: false, error: "Shared seat percentage must be greater than 0 and up to 100." };
  }

  const minSeats = sharedEnabled
    ? parseFiniteNumber(input?.shared_min_seats_per_booking)
    : Math.max(1, parseInt(input?.shared_min_seats_per_booking, 10) || 1);
  const maxSeats = sharedEnabled
    ? parseFiniteNumber(input?.shared_max_seats_per_booking)
    : Math.max(minSeats, parseInt(input?.shared_max_seats_per_booking, 10) || 4);
  if (!Number.isInteger(minSeats) || minSeats < 1) {
    return { ok: false, error: "Minimum seats per booking must be a whole number >= 1." };
  }
  if (!Number.isInteger(maxSeats) || maxSeats < minSeats) {
    return {
      ok: false,
      error: "Maximum seats per booking must be a whole number >= minimum seats.",
    };
  }

  return {
    ok: true,
    value: {
      personal_enabled: personalEnabled,
      personal_multiplier: Number(personalMultiplier.toFixed(2)),
      shared_enabled: sharedEnabled,
      shared_pricing_mode: pricingMode,
      shared_per_seat_rate: Number(perSeatRate.toFixed(2)),
      shared_seat_percentage: Number(seatPercentage.toFixed(2)),
      shared_min_seats_per_booking: minSeats,
      shared_max_seats_per_booking: maxSeats,
      shared_use_vehicle_seating_capacity: input?.shared_use_vehicle_seating_capacity !== false,
    },
  };
}

export function validateTollSettings(input) {
  const motorwayEnabled = input?.motorway_toll_enabled !== false;
  const defaultTollMode = String(input?.default_toll_mode || "included_in_fare").trim();
  const allowedModes = new Set(TOLL_MODES.map((m) => m.value));
  if (!allowedModes.has(defaultTollMode)) {
    return { ok: false, error: "Invalid default toll configuration mode." };
  }

  const separateToll =
    motorwayEnabled && defaultTollMode === "charged_separately"
      ? parseFiniteNumber(input?.separate_toll_amount)
      : Math.max(0, parseFiniteNumber(input?.separate_toll_amount ?? 0) || 0);
  if (!Number.isFinite(separateToll) || separateToll < 0) {
    return { ok: false, error: "Separate toll amount must be a non-negative number." };
  }

  const corridorDefaultToll =
    motorwayEnabled && defaultTollMode === "corridor_calculated"
      ? parseFiniteNumber(input?.corridor_default_toll_amount)
      : Math.max(0, parseFiniteNumber(input?.corridor_default_toll_amount ?? 0) || 0);
  if (!Number.isFinite(corridorDefaultToll) || corridorDefaultToll < 0) {
    return { ok: false, error: "Default corridor toll amount must be a non-negative number." };
  }

  return {
    ok: true,
    value: {
      motorway_toll_enabled: motorwayEnabled,
      default_toll_mode: defaultTollMode,
      separate_toll_amount: Number(separateToll.toFixed(2)),
      corridor_default_toll_amount: Number(corridorDefaultToll.toFixed(2)),
    },
  };
}
