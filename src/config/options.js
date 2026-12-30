/* UI option lists aur column definitions (static config, mock data nahi). */

export const languages = [
  { value: "en", label: "English" },
  { value: "ur", label: "اردو (Urdu)" },
];

export const rideStatusOptions = [
  "All",
  "Placed",
  "Completed",
  "Rejected",
  "Cancelled",
  "Accepted",
  "Ongoing",
  "On Hold",
];

export const dateFilterOptions = ["All", "Last Month", "Last 6 Months", "Last Year", "Custom"];

export const perPageOptions = [10, 20, 50, 100];

export const defaultPerPage = 20;

export const bookingColumns = [
  { key: "orderId", label: "Order Id", type: "id" },
  { key: "customer", label: "Customer Name" },
  { key: "vehicle", label: "Vehicle Type", type: "chip" },
  { key: "driver", label: "Driver" },
  { key: "date", label: "Booking Date", type: "date" },
  { key: "rideStatus", label: "Ride Status", type: "status" },
  { key: "paymentStatus", label: "Payment Status", type: "payment" },
  { key: "total", label: "Total", type: "total" },
];

export const cityToCityRideTypes = [
  "City to City Sharing",
  "City to City Personal",
  "City to City Parcel",
];

export const cabVehicleTypes = ["Car", "Bike"];

export const cityToCityVehicleTypes = ["Car", "Premium"];

export const courierVehicleTypes = ["Bike", "Car"];

export const freightVehicleTypes = [
  "Freight Rickshaw (XS)",
  "Small Pickup (S)",
  "Medium Truck (M)",
  "Large Truck (L)",
  "Closed Body Truck",
];

export const freightLoaders = [
  { name: "0 Loaders", persons: 0 },
  { name: "1 Loader", persons: 1 },
  { name: "2 Loaders", persons: 2 },
  { name: "3 Loaders", persons: 3 },
  { name: "4 Loaders", persons: 4 },
];

export const rentalBookingVehicleTypes = ["Rikshaw", "Car", "Premium"];

export const cabColumns = [
  { key: "orderId", label: "Order Id", type: "id" },
  { key: "customer", label: "Customer Name" },
  { key: "vehicle", label: "Vehicle Type", type: "chip" },
  { key: "capacity", label: "Capacity", type: "chip" },
  { key: "driver", label: "Driver" },
  { key: "date", label: "Booking Date", type: "date" },
  { key: "rideStatus", label: "Ride Status", type: "status" },
  { key: "paymentStatus", label: "Payment Status", type: "payment" },
  { key: "total", label: "Total", type: "total" },
];

export const cityColumns = [
  { key: "orderId", label: "Order Id", type: "id" },
  { key: "customer", label: "Customer Name" },
  { key: "vehicle", label: "Vehicle Type", type: "chip" },
  { key: "capacity", label: "Capacity", type: "chip" },
  { key: "rideType", label: "Ride Type", type: "chip" },
  { key: "driver", label: "Driver" },
  { key: "date", label: "Booking Date", type: "date" },
  { key: "rideStatus", label: "Ride Status", type: "status" },
  { key: "paymentStatus", label: "Payment Status", type: "payment" },
  { key: "total", label: "Total", type: "total" },
];

export const parcelColumns = [
  { key: "orderId", label: "Order Id", type: "id" },
  { key: "customer", label: "Sender / Customer" },
  { key: "receiverName", label: "Receiver" },
  { key: "vehicle", label: "Vehicle Type", type: "chip" },
  { key: "weightTier", label: "Weight Tier", type: "chip" },
  { key: "deliveryStatus", label: "Delivery Status", type: "chip" },
  { key: "payerLabel", label: "Payer", type: "chip" },
  { key: "driver", label: "Driver" },
  { key: "date", label: "Booking Date", type: "date" },
  { key: "rideStatus", label: "Ride Status", type: "status" },
  { key: "paymentStatus", label: "Payment Status", type: "payment" },
  { key: "total", label: "Total", type: "total" },
];

export const freightColumns = [
  { key: "orderId", label: "Order Id", type: "id" },
  { key: "customer", label: "Customer / Sender" },
  { key: "vehicle", label: "Vehicle Category", type: "chip" },
  { key: "weightKg", label: "Weight (kg)", type: "chip" },
  { key: "loaders", label: "Loaders", type: "chip" },
  { key: "freightStatus", label: "Freight Status", type: "chip" },
  { key: "payerLabel", label: "Payer", type: "chip" },
  { key: "driver", label: "Driver" },
  { key: "date", label: "Booking Date", type: "date" },
  { key: "rideStatus", label: "Ride Status", type: "status" },
  { key: "paymentStatus", label: "Payment Status", type: "payment" },
  { key: "total", label: "Total", type: "total" },
];

export const bookingDetailConfig = {
  cab: {
    label: "Cab Detail",
    infoTitle: "Ride Information",
    infoRows: [
      { key: "vehicle", label: "Vehicle Type", field: "vehicle" },
      { key: "capacity", label: "Capacity", field: "capacity" },
      { key: "paytype", label: "Payment Method", field: "paymentMethod" },
      { key: "paystatus", label: "Payment Status", status: true },
      { key: "scheduledPickup", label: "Scheduled Pickup", field: "scheduledPickup" },
      { key: "zone", label: "Operational Zone", field: "zoneName" },
      { key: "pricingSource", label: "Pricing Source", field: "pricingSource" },
      { key: "surgeInfo", label: "Surge Multiplier", field: "surgeInfo" },
      { key: "recommendedFare", label: "Recommended Fare", field: "recommendedFare" },
    ],
  },
  "city-to-city": {
    label: "City to City Detail",
    infoTitle: "Ride Information",
    infoRows: [
      { key: "vehicle", label: "Vehicle Type", field: "vehicle" },
      { key: "capacity", label: "Capacity", field: "capacity" },
      { key: "paytype", label: "Payment Type", field: "paymentMethod" },
      { key: "paystatus", label: "Payment Status", status: true },
      { key: "ridetype", label: "Ride Type", field: "rideType" },
      { key: "routeCities", label: "Corridor / Cities", field: "routeCities" },
      { key: "travelSlot", label: "Departure Window", field: "travelSlot" },
      { key: "scheduledPickup", label: "Scheduled Pickup", field: "scheduledPickup" },
      { key: "seatsInfo", label: "Seat Reservation", field: "seatsInfo" },
      { key: "pricingSource", label: "Pricing Source", field: "pricingSource" },
      { key: "tollInfo", label: "Toll / Motorway", field: "tollInfo" },
      { key: "zone", label: "Booking Zone", zone: true },
    ],
  },
  freight: {
    label: "Freight Detail",
    infoTitle: "Freight & Cargo Information",
    infoRows: [
      { key: "vehicle", label: "Vehicle Category", field: "vehicle" },
      { key: "vehicleCharge", label: "Vehicle Base Charge", field: "vehicleCharge" },
      { key: "loaders", label: "Loaders (Persons)", field: "loaders" },
      { key: "loaderCharge", label: "Loader Charges", field: "loaderCharge" },
      { key: "weightKg", label: "Cargo Weight", field: "weightKg" },
      { key: "dimension", label: "Dimensions (cm)", field: "dimension" },
      { key: "cargo", label: "Cargo Description", field: "cargo" },
      { key: "cargoType", label: "Cargo Type / Body", field: "cargoTypeLabel" },
      { key: "pickupUrgency", label: "Pickup Urgency / Schedule", field: "pickupUrgency" },
      { key: "deliveryStatus", label: "Freight Status", field: "freightStatus" },
      { key: "payer", label: "Payment Responsibility", field: "payerLabel" },
      { key: "paytype", label: "Payment Method", field: "paymentMethod" },
      { key: "paystatus", label: "Payment Status", status: true },
      { key: "zone", label: "Pickup Zone", field: "zoneName" },
      { key: "pricingSource", label: "Pricing Source", field: "pricingSource" },
    ],
  },
  parcel: {
    label: "Courier Detail",
    infoTitle: "Courier & Parcel Information",
    infoRows: [
      { key: "vehicle", label: "Vehicle Type", field: "vehicle" },
      { key: "paytype", label: "Payment Method", field: "paymentMethod" },
      { key: "payer", label: "Payment Responsibility", field: "payerLabel" },
      { key: "paystatus", label: "Payment Status", status: true },
      { key: "deliveryMode", label: "Delivery Mode", field: "deliveryMode" },
      { key: "weight", label: "Weight Tier", field: "weight" },
      { key: "weightKg", label: "Actual Weight", field: "weightKg" },
      { key: "dimension", label: "Dimensions (cm)", field: "dimension" },
      { key: "itemCategory", label: "Item Category", field: "itemCategory" },
      { key: "fragileInfo", label: "Fragile / Insurance", field: "fragileInfo" },
      { key: "deliveryStatus", label: "Delivery Status", field: "deliveryStatus" },
      { key: "attempts", label: "Delivery Attempts", field: "deliveryAttempts" },
      { key: "zone", label: "Pickup Zone", field: "zoneName" },
      { key: "pricingSource", label: "Pricing Source", field: "pricingSource" },
    ],
  },
  rental: {
    label: "Rental Ride Details",
    infoTitle: "Rental Package & Schedule",
    showDrop: false,
    heroTile: { label: "Booked Hours", field: "includedHours", icon: "clock" },
    infoRows: [
      { key: "vehicle", label: "Vehicle Type", field: "vehicle" },
      { key: "paytype", label: "Payment Method", field: "paymentMethod" },
      { key: "paystatus", label: "Payment Status", status: true },
      { key: "package", label: "Package", field: "package" },
      { key: "driverMode", label: "Driver Option", field: "rentalDriverMode" },
      { key: "scheduledPickup", label: "Scheduled Pickup", field: "scheduledPickup" },
      { key: "hours", label: "Booked / Included Hours", field: "includedHours" },
      { key: "distance2", label: "Included Distance", field: "includedDistance" },
      { key: "extraHourFare", label: "Extra Hour Rate", field: "extraHourFare" },
      { key: "extraKmFare", label: "Extra Km Rate", field: "extraKmFare" },
      { key: "overtimeInfo", label: "Overtime & Extra KM", field: "overtimeInfo" },
    ],
  },
};

export const customerSearchBy = ["Name", "Email", "Phone"];

export const customerColumns = [
  { key: "avatar", label: "Profile Image", type: "avatar" },
  { key: "name", label: "Full Name", type: "name" },
  { key: "email", label: "Email" },
  { key: "gender", label: "Gender" },
  { key: "createdAt", label: "Created At", type: "date" },
  { key: "wallet", label: "Wallet Amount", type: "total" },
  { key: "loyalty", label: "Loyalty Points" },
  { key: "active", label: "Status", type: "toggle" },
];

export const sosStatusOptions = ["Pending", "In Progress", "Resolved", "Cancelled"];

export const supportStatusOptions = ["Pending", "Active", "Approved", "Rejected", "Completed"];

export const driverSearchBy = ["Name", "Email", "Phone"];

export const dispatchTimeFilters = ["Today", "This Week", "All Time"];

export const dispatchTypeFilters = ["All Types", "Cab", "Parcel", "Freight", "City to City", "Rental"];

export const dispatchStatusFilters = [
  "All Status",
  "Placed",
  "Accepted",
  "Ongoing",
  "Completed",
  "Cancelled",
];

export const dispatchSearchBy = ["Name", "Email", "Phone"];

export const roleModules = [
  "Dashboard",
  "Customer",
  "Driver",
  "Approval Pending Driver",
  "Online Drivers",
  "Roles",
  "Employees",
  "SOS Alerts",
  "Services",
  "Cab Booking History",
  "Inter City Ride History",
  "Parcel Ride History",
  "Freight Ride History",
  "Rental Ride History",
  "Rental Packages",
  "Zone",
  "Onboarding Screens",
  "Push Notification",
  "Vehicle Types",
  "Vehicle Brands",
  "Subscription Plans",
  "Help and Support",
  "Payout Requests",
  "Banners",
  "Offers",
  "Documents",
  "Email Templates",
  "Settings",
  "Dispatcher Panel",
];

export const permissionActions = ["view", "create", "update", "delete"];

export const subscriptionStatusOptions = ["All", "Active", "Expired"];

export const subscriptionPaymentTypes = ["Wallet", "Cash", "Card"];

export const employeeRoleOptions = [
  "Admin",
  "Manager",
  "Support",
  "Dispatcher",
  "Accountant",
];

export const onboardingTypeOptions = ["Driver", "Customer"];

export const pushUserTypes = ["Customer", "Driver"];

export const payoutStatusOptions = ["All", "Pending", "Approved", "Rejected"];

export const payoutMethodOptions = ["All", "Wallet", "Bank Transfer"];

/* Rental booking columns (static UI config). */
export const rentalColumns = [
  { key: "orderId", label: "Booking Id", type: "id" },
  { key: "customer", label: "Customer Name" },
  { key: "vehicle", label: "Vehicle Type", type: "chip" },
  { key: "capacity", label: "Capacity", type: "chip" },
  { key: "package", label: "Rental Package" },
  { key: "driverMode", label: "Driver Option", type: "chip" },
  { key: "driver", label: "Driver" },
  { key: "date", label: "Booking Date", type: "date" },
  { key: "rideStatus", label: "Ride Status", type: "status" },
  { key: "paymentStatus", label: "Payment Status", type: "payment" },
  { key: "total", label: "Total", type: "total" },
];

/**
 * Booking history ka static config (title + columns). Rows API se aayengi,
 * isliye yahan khali hain.
 */
export const bookingHistoryConfig = {
  cab: { title: "Cab Bookings", columns: cabColumns, rows: [] },
  "city-to-city": { title: "City to City History", columns: cityColumns, rows: [] },
  parcel: { title: "Courier History", columns: parcelColumns, rows: [] },
  freight: { title: "Freight History", columns: freightColumns, rows: [] },
  rental: { title: "Rental Rides", columns: rentalColumns, rows: [] },
};

/** Vehicle type ki capacity (persons) — static config. */
export const vehicleCapacityByType = { Rikshaw: 3, Car: 4, Premium: 4, Bike: 1 };

/** Har booking type ke liye vehicle options (static config). */
export const bookingVehicleOptionsByType = {
  cab: ["Rikshaw", "Car", "Premium", "Bike"],
  "city-to-city": cityToCityVehicleTypes,
  parcel: courierVehicleTypes,
  freight: freightVehicleTypes,
  rental: rentalBookingVehicleTypes,
};

/** Rental vehicle types (static config). */
export const rentalVehicleTypes = ["Rikshaw", "Car", "Premium", "Bike"];
