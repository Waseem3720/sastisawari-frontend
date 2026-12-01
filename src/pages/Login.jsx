import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import Logo from "../components/Logo.jsx";
import LoginIllustration from "../components/LoginIllustration.jsx";
import { showToast } from "../store/toastStore.js";
import { useAuthStore } from "../store/authStore.js";

const inputShell =
  "flex h-[50px] items-center gap-3 rounded-full border border-transparent bg-input px-5 transition focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10";

export default function Login() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuthStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  if (isAuthenticated) return <Navigate to="/" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Password is required.");
      return;
    }

    const ok = await login(email, password);
    if (!ok) {
      setError("Invalid email or password.");
      return;
    }

    showToast("Login successfully");
    navigate("/", { replace: true });
  };

  return (
    <div className="login-page relative min-h-screen overflow-hidden bg-[#fdeff1] lg:flex lg:h-screen lg:items-center lg:justify-center">
      {/* clouds background */}
      <img
        src="/images/login-bg.webp"
        alt=""
        aria-hidden="true"
        className="login-bg pointer-events-none absolute inset-0 size-full object-cover"
      />

      <div className="login-card-in relative grid min-h-screen w-full lg:h-[min(100vh,960px)] lg:min-h-0 lg:grid-cols-[1.08fr_1fr]">
        {/* left — artwork */}
        <div className="relative hidden flex-col items-center justify-between px-8 pb-4 pt-7 lg:flex xl:px-12">
          <div
            className="login-rise relative z-10 flex flex-col items-center text-center"
            style={{ animationDelay: "320ms" }}
          >
            <Logo className="h-[56px] w-auto mix-blend-multiply" />
            <p className="mt-2 text-[14.5px] font-semibold text-ink-soft">
              Smart Rides. Better Journey.
            </p>
            <span className="mt-2.5 block h-[3px] w-24 rounded-full bg-brand" />
          </div>

          <div
            className="login-rise relative z-10 min-h-0 w-full flex-1"
            style={{ animationDelay: "420ms" }}
          >
            <LoginIllustration />
          </div>
        </div>

        {/* right — form */}
        <div className="flex min-h-screen items-center justify-center px-4 py-4 sm:px-8 lg:min-h-0 lg:rounded-l-[110px] lg:bg-surface/95 lg:px-14 lg:py-8 lg:backdrop-blur-sm xl:rounded-l-[150px]">
          <div
            className="login-rise w-full max-w-[440px] rounded-[26px] bg-surface/95 px-5 py-5 shadow-[0_24px_60px_-40px_rgba(120,20,25,0.45)] backdrop-blur-sm lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
            style={{ animationDelay: "180ms" }}
          >
            <div className="lg:hidden">
              <Logo className="h-9 w-auto" />
            </div>

            <h1 className="mt-6 text-[24px] font-extrabold leading-tight tracking-tight text-ink sm:text-[27px] lg:mt-0 lg:text-[29px]">
              Unlock Your <span className="text-brand">Admin Dashboard</span>
            </h1>
            <p className="mt-2 text-[13.5px] text-ink-soft sm:text-[14px]">
              Sign in with your admin credentials to continue.
            </p>
            <span className="mt-3 block h-[3px] w-12 rounded-full bg-brand" />

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              <label className="block">
                <span className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                  <Mail size={15} className="flex-none text-brand" />
                  Email
                </span>
                <span className={`mt-1.5 ${inputShell}`}>
                  <Mail size={17} className="flex-none text-ink-muted" />
                  <input
                    type="email"
                    name="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="admin@sastisawari.pk"
                    autoComplete="username"
                    className="w-full bg-transparent text-[14.5px] text-ink outline-none placeholder:text-ink-muted"
                  />
                </span>
              </label>

              <label className="block">
                <span className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
                  <Lock size={15} className="flex-none text-brand" />
                  Password
                </span>
                <span className={`mt-1.5 ${inputShell}`}>
                  <Lock size={17} className="flex-none text-ink-muted" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••••"
                    autoComplete="current-password"
                    className="w-full bg-transparent text-[14.5px] text-ink outline-none placeholder:text-ink-muted"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="grid size-6 flex-none place-items-center text-ink-soft transition hover:text-ink"
                  >
                    {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                </span>
              </label>

              <div className="-mt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    showToast("Demo build — password reset is not available. Contact the super admin.")
                  }
                  className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand transition hover:text-brand-dark hover:underline"
                >
                  Forgot Password?
                  <ArrowRight size={12} />
                </button>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl bg-red-bg px-4 py-2 text-[12.5px] font-semibold text-red-text"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="login-shine group relative flex h-[52px] w-full items-center justify-center gap-3 overflow-hidden rounded-full bg-[linear-gradient(100deg,#d40d16_0%,#b00b12_100%)] text-[15.5px] font-bold text-white shadow-[0_18px_34px_-18px_rgba(212,13,22,0.85)] transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
              >
                Login
                <span className="grid size-7 place-items-center rounded-full bg-white/20 transition-transform duration-200 group-hover:translate-x-0.5">
                  <ArrowRight size={15} />
                </span>
              </button>
            </form>

            <div className="mt-5 flex items-center gap-3 text-[12px] font-medium text-ink-muted">
              <span className="h-px flex-1 bg-line" />
              SastiSawari Admin Panel
              <span className="h-px flex-1 bg-line" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
