import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  LogIn,
  User,
} from "lucide-react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "../../components/BrandLogo";
import { BRAND } from "../../config/brand";
import { useAuth } from "../../context/AuthContext";
import { sanitizeAdminRedirectPath } from "../../utils/authUtils";
import { EDITORIAL_EASE, MOTION_TIMING } from "../../utils/motionConfig";
import { useDocumentSeo } from "../../utils/seo";

interface LocationState {
  from?: string;
}

export function AdminLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login } = useAuth();

  const locationState = (location.state as LocationState | null) ?? null;
  const redirectTarget = sanitizeAdminRedirectPath(locationState?.from);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [identifierError, setIdentifierError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const [showForgotNotice, setShowForgotNotice] = useState(false);

  const redirectTimerRef = useRef<number | null>(null);

  // If already logged in before opening /admin/login, go straight to the target admin page.
  useEffect(() => {
    if (isAuthenticated && !isSubmitting && !loginSuccess) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, isSubmitting, loginSuccess, navigate, redirectTarget]);

  useDocumentSeo({
    title: `Admin Login | ${BRAND.nepaliName} (${BRAND.englishName})`,
    description:
      "Sign in to the Pradeshik Khabar editorial administration dashboard.",
    noIndex: true,
  });

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current)
        window.clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || loginSuccess) return;

    const trimmedIdentifier = identifier.trim();
    let hasValidationError = false;

    setFormError("");
    setShowForgotNotice(false);

    if (!trimmedIdentifier) {
      setIdentifierError("Please enter your username or email.");
      hasValidationError = true;
    } else {
      setIdentifierError("");
    }

    if (!password) {
      setPasswordError("Please enter your password.");
      hasValidationError = true;
    } else {
      setPasswordError("");
    }

    if (hasValidationError) return;

    setIsSubmitting(true);
    try {
      const result = await login(trimmedIdentifier, password, rememberMe);
      if (!result.ok) {
        setFormError(result.error ?? "Invalid username or password.");
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      setLoginSuccess(true);
      redirectTimerRef.current = window.setTimeout(() => {
        navigate(redirectTarget, { replace: true });
      }, 650);
    } catch {
      setFormError("Unable to complete login. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F5F6F7] text-[#252525]">
        {/* Crisp Editorial Top Accent Bar */}
        <div className="h-1 w-full bg-[#C62828]" aria-hidden="true" />

        {/* Subtle Top Utility Strip */}
        <header className="w-full border-b border-[#E5E5E5] bg-white">
          <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#555555] transition-colors hover:text-[#C62828] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="font-[family-name:var(--font-english)] font-semibold">
                Back to News Portal
              </span>
              <span className="hidden sm:inline text-[#777777]">
                · मुख्य पृष्ठ
              </span>
            </Link>

            <span className="font-[family-name:var(--font-english)] text-xs text-[#777777] whitespace-nowrap truncate">
              {BRAND.location}
            </span>
          </div>
        </header>

        {/* Centered Editorial Login Stage */}
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: MOTION_TIMING.pageEnter,
              ease: EDITORIAL_EASE,
            }}
            className="w-full max-w-[460px]"
          >
            {/* Brand Identity Masthead */}
            <div className="mb-6 flex justify-center">
              <BrandLogo variant="primary" size="large" showTagline />
            </div>

            {/* Primary Login Card (Single-Elevation Editorial Surface) */}
            <section
              aria-labelledby="admin-login-heading"
              className="border border-[#E5E5E5] bg-white shadow-sm"
            >
              {/* Card Header */}
              <div className="border-b border-[#E5E5E5] px-6 py-5 sm:px-8">
                <div className="flex items-baseline justify-between gap-2">
                  <h1
                    id="admin-login-heading"
                    className="font-[family-name:var(--font-english)] text-lg sm:text-xl font-bold text-[#202124]"
                  >
                    Admin Portal Sign In
                  </h1>
                  <span className="text-xs font-medium text-[#777777] whitespace-nowrap">
                    प्रशासन लगइन
                  </span>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[#666666] font-[family-name:var(--font-english)]">
                  Sign in to access the Pradeshik Khabar editorial dashboard.
                </p>
                {redirectTarget !== "/admin" && (
                  <p className="mt-2 text-xs text-[#555555] font-[family-name:var(--font-english)]">
                    Destination after login:{" "}
                    <span className="font-mono font-semibold text-[#202124]">
                      {redirectTarget}
                    </span>
                  </p>
                )}
              </div>

              {/* Login Form */}
              <form
                onSubmit={handleSubmit}
                noValidate
                className="px-6 py-6 sm:px-8 space-y-5"
              >
                {/* Status Banners (Error / Success / Forgot Password Notice) */}
                <AnimatePresence mode="wait">
                  {formError && (
                    <motion.div
                      key="form-error"
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                      className="flex items-start gap-2.5 border border-red-200 bg-red-50 px-3.5 py-3 text-xs sm:text-sm text-[#A31F1F]"
                    >
                      <AlertCircle
                        className="h-4 w-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="font-[family-name:var(--font-english)] font-medium">
                        {formError}
                      </span>
                    </motion.div>
                  )}

                  {loginSuccess && (
                    <motion.div
                      key="form-success"
                      role="status"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                      className="flex items-start gap-2.5 border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs sm:text-sm text-emerald-800"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span className="font-[family-name:var(--font-english)] font-medium">
                        Login successful. Redirecting to the admin dashboard...
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Username or Email Field */}
                <div>
                  <label
                    htmlFor="admin-identifier"
                    className="block font-[family-name:var(--font-english)] text-xs font-semibold text-[#202124] mb-1.5"
                  >
                    Username or Email <span className="text-[#C62828]">*</span>
                  </label>
                  <div className="relative">
                    <User
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-identifier"
                      name="identifier"
                      type="text"
                      autoComplete="username"
                      autoFocus
                      required
                      disabled={isSubmitting || loginSuccess}
                      value={identifier}
                      onChange={(e) => {
                        setIdentifier(e.target.value);
                        if (identifierError) setIdentifierError("");
                        if (formError) setFormError("");
                      }}
                      placeholder="admin or admin@pradeshikkhabar.com"
                      aria-invalid={Boolean(identifierError)}
                      aria-describedby={
                        identifierError ? "admin-identifier-error" : undefined
                      }
                      className={`h-11 w-full border bg-white pl-10 pr-3.5 font-[family-name:var(--font-english)] text-sm text-[#202124] placeholder:text-[#888888] transition-colors focus:outline-none focus:border-[#C62828] disabled:bg-[#F5F6F7] disabled:text-[#777777] ${
                        identifierError
                          ? "border-[#C62828]"
                          : "border-[#D4D4D4]"
                      }`}
                    />
                  </div>
                  {identifierError && (
                    <p
                      id="admin-identifier-error"
                      role="alert"
                      className="mt-1.5 font-[family-name:var(--font-english)] text-xs font-medium text-[#C62828]"
                    >
                      {identifierError}
                    </p>
                  )}
                </div>

                {/* Password Field */}
                <div>
                  <label
                    htmlFor="admin-password"
                    className="block font-[family-name:var(--font-english)] text-xs font-semibold text-[#202124] mb-1.5"
                  >
                    Password <span className="text-[#C62828]">*</span>
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777777]"
                      aria-hidden="true"
                    />
                    <input
                      id="admin-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      disabled={isSubmitting || loginSuccess}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError("");
                        if (formError) setFormError("");
                      }}
                      placeholder="Enter your password"
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={
                        passwordError ? "admin-password-error" : undefined
                      }
                      className={`h-11 w-full border bg-white pl-10 pr-11 font-[family-name:var(--font-english)] text-sm text-[#202124] placeholder:text-[#888888] transition-colors focus:outline-none focus:border-[#C62828] disabled:bg-[#F5F6F7] disabled:text-[#777777] ${
                        passwordError ? "border-[#C62828]" : "border-[#D4D4D4]"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={isSubmitting || loginSuccess}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      aria-pressed={showPassword}
                      className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[#666666] transition-colors hover:text-[#202124] disabled:opacity-50"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordError && (
                    <p
                      id="admin-password-error"
                      role="alert"
                      className="mt-1.5 font-[family-name:var(--font-english)] text-xs font-medium text-[#C62828]"
                    >
                      {passwordError}
                    </p>
                  )}
                </div>

                {/* Remember Me & Forgot Password Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#252525] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      disabled={isSubmitting || loginSuccess}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 accent-[#C62828] border-[#D4D4D4]"
                    />
                    <span className="font-[family-name:var(--font-english)] font-medium">
                      Remember me
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setShowForgotNotice((prev) => !prev)}
                    className="font-[family-name:var(--font-english)] text-xs font-semibold text-[#C62828] hover:text-[#A31F1F] hover:underline whitespace-nowrap"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Forgot Password Help Notice */}
                <AnimatePresence>
                  {showForgotNotice && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EDITORIAL_EASE }}
                      role="status"
                      className="flex items-start gap-2.5 border border-[#E5E5E5] bg-[#F5F6F7] px-3.5 py-3 text-xs text-[#444444] font-[family-name:var(--font-english)] leading-relaxed"
                    >
                      <Info
                        className="h-4 w-4 shrink-0 text-[#C62828] mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="font-semibold text-[#202124]">
                          Need help resetting your password?
                        </p>
                        <p className="mt-0.5">
                          Please contact the Pradeshik Khabar system
                          administrator at{" "}
                          <span className="font-semibold text-[#202124]">
                            {BRAND.email}
                          </span>{" "}
                          to reset your editorial credentials.
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Primary Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting || loginSuccess}
                  className="flex h-11 w-full items-center justify-center gap-2 bg-[#C62828] px-4 font-[family-name:var(--font-english)] text-sm font-semibold text-white transition-colors hover:bg-[#A31F1F] disabled:opacity-75 whitespace-nowrap"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Signing in...</span>
                    </>
                  ) : loginSuccess ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Signed In</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Sign In to Dashboard</span>
                    </>
                  )}
                </button>
              </form>
            </section>

            {/* Footer Attribution */}
            <p className="mt-5 text-center font-[family-name:var(--font-english)] text-xs text-[#777777]">
              © {new Date().getFullYear()} {BRAND.company} · {BRAND.location}
            </p>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
