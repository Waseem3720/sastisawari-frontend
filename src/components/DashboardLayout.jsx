import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import PageLoader from "./PageLoader.jsx";

export default function DashboardLayout() {
  const { pathname } = useLocation();
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  /* mobile drawer body scroll lock */
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  /* Fake preloader hata diya — loading ab real data ke saath handle hogi. */
  useEffect(() => {
    setLoading(false);
  }, []);

  /* naya page hamesha top se shuru ho */
  useEffect(() => {
    window.scrollTo(0, 0);
    setMenuOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-page">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="flex-1">
          <div key={pathname} className="page-in">
            <Outlet />
          </div>
        </main>
      </div>
      <PageLoader show={loading} />
    </div>
  );
}
