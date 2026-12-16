import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AutoTranslate from "./components/AutoTranslate.jsx";
import ConfirmHost from "./components/ConfirmHost.jsx";
import DashboardLayout from "./components/DashboardLayout.jsx";
import ToastHost from "./components/ToastHost.jsx";
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const EmptyPage = lazy(() => import("./pages/EmptyPage.jsx"));
const BookingHistory = lazy(() => import("./pages/BookingHistory.jsx"));
const BookingDetail = lazy(() => import("./pages/BookingDetail.jsx"));
const RideSettlements = lazy(() => import("./pages/RideSettlements.jsx"));
const Customers = lazy(() => import("./pages/Customers.jsx"));
const CustomerDetail = lazy(() => import("./pages/CustomerDetail.jsx"));
const CustomerEdit = lazy(() => import("./pages/CustomerEdit.jsx"));
const Drivers = lazy(() => import("./pages/Drivers.jsx"));
const DriverDetail = lazy(() => import("./pages/DriverDetail.jsx"));
const DriverApprovalList = lazy(() => import("./pages/DriverApprovalList.jsx"));
const OnlineDrivers = lazy(() => import("./pages/OnlineDrivers.jsx"));
const AchievementBadges = lazy(() => import("./pages/AchievementBadges.jsx"));
const SupportTicket = lazy(() => import("./pages/SupportTicket.jsx"));
const SupportDashboard = lazy(() => import("./pages/SupportDashboard.jsx"));
const SosAlerts = lazy(() => import("./pages/SosAlerts.jsx"));
const RentalPackage = lazy(() => import("./pages/RentalPackage.jsx"));
import Login from "./pages/Login.jsx";
const AdminProfile = lazy(() => import("./pages/AdminProfile.jsx"));
const DispatchMonitor = lazy(() => import("./pages/DispatchMonitor.jsx"));
const DispatchUsers = lazy(() => import("./pages/DispatchUsers.jsx"));
const Roles = lazy(() => import("./pages/Roles.jsx"));
const Employees = lazy(() => import("./pages/Employees.jsx"));
const Services = lazy(() => import("./pages/Services.jsx"));
const CabSettings = lazy(() => import("./pages/CabSettings.jsx"));
const IntercitySettings = lazy(() => import("./pages/IntercitySettings.jsx"));
const ParcelSettings = lazy(() => import("./pages/ParcelSettings.jsx"));
const RentalSettings = lazy(() => import("./pages/RentalSettings.jsx"));
const FreightSettings = lazy(() => import("./pages/FreightSettings.jsx"));
const Zone = lazy(() => import("./pages/Zone.jsx"));
const SurgeZones = lazy(() => import("./pages/SurgeZones.jsx"));
const Onboarding = lazy(() => import("./pages/Onboarding.jsx"));
const PushNotification = lazy(() => import("./pages/PushNotification.jsx"));
const VehicleType = lazy(() => import("./pages/VehicleType.jsx"));
const VehicleBrand = lazy(() => import("./pages/VehicleBrand.jsx"));
const VehicleModel = lazy(() => import("./pages/VehicleModel.jsx"));
const IncentiveSettings = lazy(() => import("./pages/IncentiveSettings.jsx"));
const ReferralChainLink = lazy(() => import("./pages/ReferralChainLink.jsx"));
const HierarchyCheck = lazy(() => import("./pages/HierarchyCheck.jsx"));
const PayoutRequest = lazy(() => import("./pages/PayoutRequest.jsx"));
const Banner = lazy(() => import("./pages/Banner.jsx"));
const Offers = lazy(() => import("./pages/Offers.jsx"));
const Documents = lazy(() => import("./pages/Documents.jsx"));
const EmailTemplates = lazy(() => import("./pages/EmailTemplates.jsx"));
const SubscriptionPlan = lazy(() => import("./pages/SubscriptionPlan.jsx"));
const SubscriptionHistory = lazy(() => import("./pages/SubscriptionHistory.jsx"));
const GeneralSetting = lazy(() => import("./pages/settings/GeneralSetting.jsx"));
const AppSetting = lazy(() => import("./pages/settings/AppSetting.jsx"));
const AppTheme = lazy(() => import("./pages/settings/AppTheme.jsx"));
const SubscriptionBusinessModel = lazy(() => import("./pages/settings/SubscriptionBusinessModel.jsx"));
const DriverRideSetting = lazy(() => import("./pages/settings/DriverRideSetting.jsx"));
const SurgePricingSettings = lazy(() => import("./pages/settings/SurgePricingSettings.jsx"));
const MapSettings = lazy(() => import("./pages/settings/MapSettings.jsx"));
const SosTelephonySettings = lazy(() => import("./pages/settings/SosTelephonySettings.jsx"));
const WhatsappOtpSettings = lazy(() => import("./pages/settings/WhatsappOtpSettings.jsx"));
const SmtpSettings = lazy(() => import("./pages/settings/SmtpSettings.jsx"));
const ContactUs = lazy(() => import("./pages/settings/ContactUs.jsx"));
const PaymentSettings = lazy(() => import("./pages/settings/PaymentSettings.jsx"));
const TaxesSettings = lazy(() => import("./pages/settings/TaxesSettings.jsx"));
const CurrencySettings = lazy(() => import("./pages/settings/CurrencySettings.jsx"));
const LanguageSettings = lazy(() => import("./pages/settings/LanguageSettings.jsx"));
const LandingPageSettings = lazy(() => import("./pages/settings/LandingPageSettings.jsx"));
const CancelingReasonSettings = lazy(() => import("./pages/settings/CancelingReasonSettings.jsx"));
const HelpReasonSettings = lazy(() => import("./pages/settings/HelpReasonSettings.jsx"));
const AboutAppSettings = lazy(() => import("./pages/settings/AboutAppSettings.jsx"));
const LegalDocumentSettings = lazy(() => import("./pages/settings/LegalDocumentSettings.jsx"));
import { allPages } from "./data/navigation.jsx";
import { useAuthStore } from "./store/authStore.js";

const handledPaths = [
  "/settlements",
  "/customers",
  "/drivers/all",
  "/drivers/approved",
  "/drivers/pending",
  "/drivers/online",
  "/rewards/achievement-badges",
  "/support/dashboard",
  "/support/tickets",
  "/sos/alerts",
  "/rental/package",
  "/admin-profile",
  "/dispatch/monitor",
  "/dispatch/users",
  "/roles/all",
  "/roles/employees",
  "/services",
  "/services/cab",
  "/services/intercity",
  "/services/parcel",
  "/services/rental",
  "/services/freight",
  "/zones/zone",
  "/zones/surge",
  "/onboarding",
  "/notifications/push",
  "/vehicles/types",
  "/vehicles/brands",
  "/vehicles/models",
  "/incentives/settings",
  "/incentives/referral-chain",
  "/incentives/hierarchy",
  "/services/payout-requests",
  "/services/banners",
  "/services/offers",
  "/services/documents",
  "/services/email-templates",
  "/subscriptions/plans",
  "/subscriptions/history",
  "/settings/general",
  "/settings/app",
  "/settings/app-theme",
  "/settings/subscription-business",
  "/settings/driver-ride",
  "/settings/surge-pricing",
  "/settings/map",
  "/settings/sos-telephony",
  "/settings/whatsapp-otp",
  "/settings/smtp",
  "/settings/contact",
  "/settings/payment",
  "/settings/taxes",
  "/settings/currency",
  "/settings/driver-incentive",
  "/settings/driver-incentive/referral-chain",
  "/settings/driver-incentive/hierarchy",
  "/settings/languages",
  "/settings/landing-page",
  "/settings/canceling-reason",
  "/settings/help-reason",
  "/settings/about-app",
  "/settings/privacy-policy",
  "/settings/terms",
];

const placeholderPages = allPages.filter(
  (page) =>
    page.path !== "/" &&
    !page.path.startsWith("/booking-history/") &&
    !handledPaths.includes(page.path)
);

function ProtectedLayout() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) return <Navigate to="/login-page" replace />;

  return <DashboardLayout />;
}

export default function App() {
  return (
    <>
      <AutoTranslate />
      <Suspense fallback={null}>
      <Routes>
        <Route path="/login-page" element={<Login />} />

        <Route element={<ProtectedLayout />}>
          <Route index element={<Dashboard />} />

          <Route path="/booking-history/:type" element={<BookingHistory />} />
          <Route path="/booking-history/:type/:orderId" element={<BookingDetail />} />
          <Route path="/settlements" element={<RideSettlements />} />

          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/customers/:id/edit" element={<CustomerEdit />} />

          <Route path="/drivers/all" element={<Drivers />} />
          <Route path="/drivers/approved" element={<DriverApprovalList mode="approved" />} />
          <Route path="/drivers/pending" element={<DriverApprovalList mode="pending" />} />
          <Route path="/drivers/online" element={<OnlineDrivers />} />
          <Route path="/drivers/:id" element={<DriverDetail />} />

          <Route path="/dispatch/monitor" element={<DispatchMonitor />} />
          <Route path="/dispatch/users" element={<DispatchUsers />} />

          <Route path="/roles/all" element={<Roles />} />
          <Route path="/roles/employees" element={<Employees />} />

          <Route path="/services" element={<Services />} />
          <Route path="/services/cab" element={<CabSettings />} />
          <Route path="/services/intercity" element={<IntercitySettings />} />
          <Route path="/services/parcel" element={<ParcelSettings />} />
          <Route path="/services/rental" element={<RentalSettings />} />
          <Route path="/services/freight" element={<FreightSettings />} />

          <Route path="/zones/zone" element={<Zone />} />
          <Route path="/zones/surge" element={<SurgeZones />} />

          <Route path="/onboarding" element={<Onboarding />} />

          <Route path="/notifications/push" element={<PushNotification />} />

          <Route path="/vehicles/types" element={<VehicleType />} />
          <Route path="/vehicles/brands" element={<VehicleBrand />} />
          <Route path="/vehicles/models" element={<VehicleModel />} />

          <Route path="/incentives/settings" element={<IncentiveSettings />} />
          <Route path="/incentives/referral-chain" element={<ReferralChainLink />} />
          <Route path="/incentives/hierarchy" element={<HierarchyCheck />} />

          <Route path="/services/payout-requests" element={<PayoutRequest />} />
          <Route path="/services/banners" element={<Banner />} />
          <Route path="/services/offers" element={<Offers />} />
          <Route path="/services/documents" element={<Documents />} />
          <Route path="/services/email-templates" element={<EmailTemplates />} />

          <Route path="/subscriptions/plans" element={<SubscriptionPlan />} />
          <Route path="/subscriptions/history" element={<SubscriptionHistory />} />

          <Route path="/settings/general" element={<GeneralSetting />} />
          <Route path="/settings/app" element={<AppSetting />} />
          <Route path="/settings/app-theme" element={<AppTheme />} />
          <Route path="/settings/subscription-business" element={<SubscriptionBusinessModel />} />
          <Route path="/settings/driver-ride" element={<DriverRideSetting />} />
          <Route path="/settings/surge-pricing" element={<SurgePricingSettings />} />
          <Route path="/settings/map" element={<MapSettings />} />
          <Route path="/settings/sos-telephony" element={<SosTelephonySettings />} />
          <Route path="/settings/whatsapp-otp" element={<WhatsappOtpSettings />} />
          <Route path="/settings/smtp" element={<SmtpSettings />} />
          <Route path="/settings/contact" element={<ContactUs />} />
          <Route path="/settings/payment" element={<PaymentSettings />} />
          <Route path="/settings/taxes" element={<TaxesSettings />} />
          <Route path="/settings/currency" element={<CurrencySettings />} />
          <Route path="/settings/driver-incentive" element={<IncentiveSettings />} />
          <Route path="/settings/languages" element={<LanguageSettings />} />
          <Route path="/settings/landing-page" element={<LandingPageSettings />} />
          <Route path="/settings/canceling-reason" element={<CancelingReasonSettings />} />
          <Route path="/settings/help-reason" element={<HelpReasonSettings />} />
          <Route path="/settings/about-app" element={<AboutAppSettings />} />
          <Route
            path="/settings/privacy-policy"
            element={
              <LegalDocumentSettings
                title="Privacy Policy"
                storageKey="sasti-sawari-privacy-policy"
                kind="privacy"
              />
            }
          />
          <Route
            path="/settings/terms"
            element={
              <LegalDocumentSettings
                title="Terms & Condition"
                storageKey="sasti-sawari-terms"
                kind="terms"
              />
            }
          />
          <Route
            path="/settings/driver-incentive/referral-chain"
            element={<ReferralChainLink />}
          />
          <Route path="/settings/driver-incentive/hierarchy" element={<HierarchyCheck />} />

          <Route path="/admin-profile" element={<AdminProfile />} />

          <Route path="/rewards/achievement-badges" element={<AchievementBadges />} />

          <Route path="/support/dashboard" element={<SupportDashboard />} />
          <Route path="/support/tickets" element={<SupportTicket />} />

          <Route path="/sos/alerts" element={<SosAlerts />} />

          <Route path="/rental/package" element={<RentalPackage />} />

          {placeholderPages.map((page) => (
            <Route
              key={page.path}
              path={page.path}
              element={<EmptyPage title={page.title} section={page.section} />}
            />
          ))}

          <Route path="*" element={<EmptyPage title="Page not found" section="404" />} />
        </Route>
      </Routes>
      </Suspense>

      <ToastHost />
      <ConfirmHost />
    </>
  );
}
