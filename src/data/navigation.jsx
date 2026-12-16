import {
  AlertTriangle,
  Bell,
  Car,
  CarFront,
  CircleUser,
  ClipboardList,
  CreditCard,
  FileText,
  History,
  Image,
  LayoutDashboard,
  Mail,
  MapPin,
  MessagesSquare,
  Navigation,
  Settings,
  Tag,
  Ticket,
  Timer,
  User,
  UserCheck,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";

/**
 * Sidebar + routing config. Naya page add karna ho to yahan item daal do,
 * route aur sidebar entry khud ban jayegi.
 */
export const navigation = [
  {
    section: "Main",
    items: [{ label: "Dashboard", path: "/", icon: LayoutDashboard }],
  },
  {
    section: "Booking Management",
    items: [
      {
        label: "Booking History",
        icon: History,
        children: [
          { label: "Cab History", path: "/booking-history/cab" },
          { label: "City to City History", path: "/booking-history/city-to-city" },
          { label: "Courier History", path: "/booking-history/parcel" },
          { label: "Freight History", path: "/booking-history/freight" },
          { label: "Rental History", path: "/booking-history/rental" },
        ],
      },
      { label: "Ride Settlements", path: "/settlements", icon: ClipboardList },
    ],
  },
  {
    section: "Customer Management",
    items: [{ label: "Customers", path: "/customers", icon: CircleUser }],
  },
  {
    section: "Driver Management",
    items: [
      {
        label: "Driver",
        icon: UserRound,
        children: [
          { label: "All Drivers", path: "/drivers/all" },
          { label: "Approved Drivers", path: "/drivers/approved" },
          { label: "Approval Pending Driver", path: "/drivers/pending" },
        ],
      },
      { label: "Online Drivers", path: "/drivers/online", icon: UserCheck },
    ],
  },
  {
    section: "Dispatch Management",
    items: [
      { label: "Dispatch Monitor", path: "/dispatch/monitor", icon: Timer },
      { label: "Dispatch Users", path: "/dispatch/users", icon: User },
    ],
  },
  {
    section: "Rewards Management",
    items: [
      { label: "Achievement Badges", path: "/rewards/achievement-badges", icon: UserRound },
    ],
  },
  {
    section: "Support Management",
    items: [
      { label: "Support Dashboard", path: "/support/dashboard", icon: MessagesSquare },
      { label: "Support Ticket", path: "/support/tickets", icon: Ticket },
    ],
  },
  {
    section: "Role Management",
    items: [
      {
        label: "Roles",
        icon: UsersRound,
        children: [
          { label: "All Role", path: "/roles/all" },
          { label: "Employees", path: "/roles/employees" },
        ],
      },
    ],
  },
  {
    section: "SOS Management",
    items: [{ label: "SOS Alerts", path: "/sos/alerts", icon: AlertTriangle }],
  },
  {
    section: "Rental Service",
    items: [
      { label: "Rental Package", path: "/rental/package", icon: Navigation },
      { label: "Rental Settings", path: "/services/rental", icon: ClipboardList },
    ],
  },
  {
    section: "Zone Management",
    items: [
      { label: "Zone", path: "/zones/zone", icon: MapPin },
      { label: "Surge Zones", path: "/zones/surge", icon: MapPin },
    ],
  },
  {
    section: "Onboarding Management",
    items: [{ label: "On Boarding", path: "/onboarding", icon: Image }],
  },
  {
    section: "Notification Management",
    items: [{ label: "Push Notification", path: "/notifications/push", icon: Bell }],
  },
  {
    section: "Vehicle Management",
    items: [
      { label: "Vehicle Type", path: "/vehicles/types", icon: CarFront },
      {
        label: "Vehicle Details",
        icon: Car,
        children: [
          { label: "Vehicle Brand", path: "/vehicles/brands" },
          { label: "Vehicle Model", path: "/vehicles/models" },
        ],
      },
    ],
  },
  {
    section: "Subscription Management",
    items: [
      {
        label: "Subscriptions",
        icon: ClipboardList,
        children: [
          { label: "Subscription Plans", path: "/subscriptions/plans" },
          { label: "Subscription History", path: "/subscriptions/history" },
        ],
      },
    ],
  },
  {
    section: "Service Management",
    items: [
      { label: "Services", path: "/services", icon: Car },
      { label: "Cab Settings", path: "/services/cab", icon: Car },
      { label: "Intercity Settings", path: "/services/intercity", icon: Navigation },
      { label: "Parcel Settings", path: "/services/parcel", icon: ClipboardList },
      { label: "Freight Settings", path: "/services/freight", icon: Car },
      { label: "Payout Request", path: "/services/payout-requests", icon: CreditCard },
      { label: "Banner", path: "/services/banners", icon: Image },
      { label: "Offers", path: "/services/offers", icon: Tag },
      { label: "Documents", path: "/services/documents", icon: FileText },
      { label: "Email Templates", path: "/services/email-templates", icon: Mail },
    ],
  },
  {
    section: "System Management",
    items: [
      {
        label: "Settings",
        icon: Settings,
        children: [
          { label: "Push & Sign-In", path: "/settings/general" },
          { label: "App Settings", path: "/settings/app" },
          { label: "App Theme", path: "/settings/app-theme" },
          { label: "Subscription Business Model", path: "/settings/subscription-business" },
          { label: "Driver & Ride Settings", path: "/settings/driver-ride" },
          { label: "Driver Incentive", path: "/settings/driver-incentive" },
          { label: "Referral Chain", path: "/settings/driver-incentive/referral-chain" },
          { label: "Hierarchy Check", path: "/settings/driver-incentive/hierarchy" },
          { label: "Surge Pricing", path: "/settings/surge-pricing" },
          { label: "Map Settings", path: "/settings/map" },
          { label: "SOS & Masked Calling", path: "/settings/sos-telephony" },
          { label: "WhatsApp OTP Settings", path: "/settings/whatsapp-otp" },
          { label: "SMTP Settings", path: "/settings/smtp" },
          { label: "Payment", path: "/settings/payment" },
          { label: "Taxes", path: "/settings/taxes" },
          { label: "Currency", path: "/settings/currency" },
          { label: "Languages", path: "/settings/languages" },
          { label: "Landing Page", path: "/settings/landing-page" },
          { label: "Canceling Reason", path: "/settings/canceling-reason" },
          { label: "Help Reason", path: "/settings/help-reason" },
          { label: "About App", path: "/settings/about-app" },
          { label: "Privacy Policy", path: "/settings/privacy-policy" },
          { label: "Terms & Condition", path: "/settings/terms" },
          { label: "Contact us", path: "/settings/contact" },
        ],
      },
    ],
  },
];

/** Flat list of every page (children + leaves) — used to build routes. */
export const allPages = navigation.flatMap((group) =>
  group.items.flatMap((item) =>
    item.children
      ? item.children.map((child) => ({
          ...child,
          title: child.label,
          section: group.section,
        }))
      : [{ ...item, title: item.label, section: group.section }]
  )
);
