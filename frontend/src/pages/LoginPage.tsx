import { GoogleLogin } from "@react-oauth/google";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { forgotPassword, resetPassword, toApiError } from "@/services/api";
import { cn } from "@/lib/utils";

type Mode = "login" | "register" | "forgot" | "reset";

const COPY: Record<Mode, { title: string; subtitle: string; cta: string }> = {
  login: {
    title: "Sign In to Account",
    subtitle: "Enter your credentials to access your workspace.",
    cta: "Sign In",
  },
  register: {
    title: "Sign Up Account",
    subtitle: "Enter your personal data to create your account.",
    cta: "Sign Up",
  },
  forgot: {
    title: "Reset your password",
    subtitle: "Enter your email and we'll get you a reset token.",
    cta: "Send reset token",
  },
  reset: {
    title: "Set a new password",
    subtitle: "Choose a strong new password for your account.",
    cta: "Update password",
  },
};

const STEPS = [
  { title: "Sign up your account", desc: "Verify identity & encryption keys" },
  { title: "Set up your workspace", desc: "Select & index knowledge sources" },
  { title: "Set up your profile", desc: "Tune citation style & AI persona" },
];

const BEAM_HEIGHTS = [0, 80, 160];

const inputCls =
  "w-full h-11 rounded-xl border border-hairline bg-white/85 px-3.5 text-[13.5px] text-[#16241B] placeholder:text-[#96A59B] transition focus:border-mint focus:bg-white focus:outline-none focus:ring-4 focus:ring-mint/20";

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12.5px] font-semibold text-[#233428]">{label}</span>
      {children}
    </label>
  );
}

export default function LoginPage({ initialMode = "login" }: { initialMode?: Mode }) {
  const { status, login, loginWithPassword, register } = useAuth();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  const panelRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  if (status === "authenticated") return <Navigate to="/app/home" replace />;

  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
  };

  const guard = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(toApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = (credential?: string) =>
    guard(async () => {
      if (!credential) throw new Error("Google did not return a credential.");
      await login(credential);
    });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === "login") {
      void guard(() => loginWithPassword(email, password));
    } else if (mode === "register") {
      if (password.length < 8) return setError("Password must be at least 8 characters.");
      const fullName = `${firstName} ${lastName}`.trim() || email.split("@")[0];
      void guard(() => register(email, password, fullName));
    } else if (mode === "forgot") {
      void guard(async () => {
        const res = await forgotPassword(email);
        if (res.reset_token) {
          setResetToken(res.reset_token);
          switchMode("reset");
          setInfo("Reset token generated (dev mode). Set your new password below.");
        } else {
          setInfo(res.message);
        }
      });
    } else if (mode === "reset") {
      if (password.length < 8) return setError("Password must be at least 8 characters.");
      if (password !== confirm) return setError("Passwords do not match.");
      void guard(async () => {
        await resetPassword(resetToken, password);
        setPassword("");
        setConfirm("");
        switchMode("login");
        setInfo("Password updated. Please sign in.");
      });
    }
  };

  // Cursor-following spotlight on the neural grid.
  const onPanelMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = panelRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  // Subtle 3D tilt on the floating auth card (capped at ~2.5deg).
  const onTilt = (e: React.MouseEvent<HTMLElement>) => {
    const card = cardRef.current;
    if (!card) return;
    const r = card.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth * 0.4);
    const dy = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight * 0.4);
    const ry = Math.max(-2.5, Math.min(2.5, dx * 2.5));
    const rx = Math.max(-2.5, Math.min(2.5, -dy * 2.5));
    card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  };
  const onTiltLeave = () => {
    if (cardRef.current) cardRef.current.style.transform = "rotateX(0deg) rotateY(0deg)";
  };

  const c = COPY[mode];
  const year = new Date().getFullYear();
  const social = mode === "login" || mode === "register";

  return (
    <div
      className="flex min-h-screen w-full flex-col bg-canvas text-[#16241B] lg:flex-row"
      onMouseMove={onTilt}
      onMouseLeave={onTiltLeave}
    >
      {/* LEFT: neural grid + living step tracker */}
      <div
        ref={panelRef}
        onMouseMove={onPanelMove}
        className="bg-grid-pattern relative hidden flex-col justify-between overflow-hidden border-r border-hairline bg-[#F1F6F1] p-8 sm:p-12 lg:flex lg:w-[48%] lg:p-14"
      >
        <div className="neural-spotlight" />
        <div className="pulse-dot-x" style={{ top: "160px", animationDuration: "9s" }} />
        <div
          className="pulse-dot-x"
          style={{ top: "360px", animationDuration: "12s", animationDelay: "3.5s" }}
        />
        <div
          className="pulse-dot-y"
          style={{ left: "160px", animationDuration: "10s", animationDelay: "1.5s" }}
        />
        <div
          className="pulse-dot-y"
          style={{ left: "320px", animationDuration: "13s", animationDelay: "5s" }}
        />
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-mint/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-forest/10 blur-3xl" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-white/90 shadow-card">
            <FileText className="h-5 w-5 text-forest" aria-hidden />
          </div>
          <div>
            <span className="block text-[17px] font-bold tracking-tight text-forest">Document AI</span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-forest/55">
              Private RAG Studio
            </span>
          </div>
        </div>

        {/* Headline + steps */}
        <div className="relative z-10 my-10 max-w-md lg:my-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-mint/40 bg-white/75 px-3 py-1 font-mono text-[11px] text-forest shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="status-ping absolute inline-flex h-full w-full rounded-full bg-mint opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-mint-deep" />
            </span>
            MULTI-SOURCE ENGINE READY
          </div>

          <h1 className="text-3xl font-extrabold leading-[1.12] tracking-tight text-[#16241B] sm:text-[38px]">
            Get Started with Us
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#4C5F52]">
            Complete these easy steps to set up your private document workspace.
          </p>

          <div className="relative mt-8 space-y-3.5 pl-1">
            <div className="absolute bottom-6 left-[26px] top-6 w-[2px] rounded-full bg-[#DCE5DC]" />
            <div
              className="absolute left-[26px] top-6 w-[2px] rounded-full bg-gradient-to-b from-mint to-forest transition-all duration-500"
              style={{ height: `${BEAM_HEIGHTS[activeStep] ?? 0}px` }}
            />
            {STEPS.map((step, i) => {
              const active = i === activeStep;
              const done = i < activeStep;
              return (
                <button
                  key={step.title}
                  type="button"
                  onClick={() => setActiveStep(i)}
                  className={cn(
                    "relative z-10 flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300",
                    active
                      ? "scale-[1.02] border-white bg-white/95 shadow-card"
                      : done
                        ? "border-mint/45 bg-white/75"
                        : "border-transparent bg-white/45 opacity-85 hover:bg-white/65"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-all duration-300",
                      active
                        ? "bg-forest text-white ring-4 ring-mint/25"
                        : done
                          ? "bg-mint text-[#102819]"
                          : "bg-[#E1EBE1] text-[#556B5C]"
                    )}
                  >
                    {done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-semibold leading-snug text-[#16241B]">
                      {step.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-[#64776A]">{step.desc}</span>
                  </span>
                  <ChevronRight
                    className={cn(
                      "h-4 w-4 transition-transform duration-300",
                      active ? "translate-x-0.5 text-forest" : "text-forest/40"
                    )}
                    aria-hidden
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-[#64776A]">
          <span>© {year} Document AI</span>
          <span className="font-mono text-[10.5px] text-forest/60">SOC2 • E2E Encrypted</span>
        </div>
      </div>

      {/* RIGHT: floating glass auth card */}
      <div className="relative flex w-full items-center justify-center overflow-hidden bg-canvas p-6 sm:p-10 lg:w-[52%]">
        <div className="pointer-events-none absolute right-10 top-1/4 h-64 w-64 rounded-full bg-mint/10 blur-3xl" />

        <div className="w-full max-w-[430px]" style={{ perspective: "1100px" }}>
          <div
            ref={cardRef}
            className="glass-card animate-fade-in relative rounded-[28px] p-8 shadow-luxury transition-transform duration-150 sm:p-9"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

            {/* Mobile brand */}
            <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-forest text-white">
                <FileText className="h-[17px] w-[17px]" aria-hidden />
              </span>
              <span className="text-base font-bold text-forest">Document AI</span>
            </div>

            <div className="mb-7 text-center">
              <h2 className="text-[24px] font-bold tracking-tight text-[#16241B]">{c.title}</h2>
              <p className="mt-1.5 text-[13.5px] text-[#64776A]">{c.subtitle}</p>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[13px] text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{error}</span>
              </div>
            )}
            {info && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-mint/50 bg-mint-soft px-3 py-2 text-[13px] text-forest">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>{info}</span>
              </div>
            )}

            {/* Google (our consistent button; the real GoogleLogin is layered on
                top invisibly to capture the click and return a secure ID token). */}
            {social && (
              <>
                <div className="relative h-11 w-full">
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2.5 rounded-xl border border-hairline bg-white text-[13.5px] font-semibold text-[#1E2E23] shadow-sm">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    {mode === "register" ? "Sign up with Google" : "Sign in with Google"}
                  </div>
                  <div className="absolute inset-0 overflow-hidden opacity-0" aria-hidden={false}>
                    <GoogleLogin
                      onSuccess={(cred) => void onGoogle(cred.credential)}
                      onError={() =>
                        setError(
                          "Google sign-in failed. If you're the developer, authorize this origin in Google Cloud, or use email/password below."
                        )
                      }
                      type="standard"
                      theme="outline"
                      size="large"
                      width="400"
                    />
                  </div>
                </div>

                <div className="relative my-6 flex items-center">
                  <div className="flex-grow border-t border-hairline" />
                  <span className="mx-3 font-mono text-[11px] uppercase tracking-wider text-[#84958A]">
                    Or
                  </span>
                  <div className="flex-grow border-t border-hairline" />
                </div>
              </>
            )}

            <form onSubmit={submit} className="space-y-4" autoComplete="off">
              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3">
                  <Labeled label="First Name">
                    <input
                      className={inputCls}
                      type="text"
                      placeholder="eg. John"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      autoComplete="off"
                    />
                  </Labeled>
                  <Labeled label="Last Name">
                    <input
                      className={inputCls}
                      type="text"
                      placeholder="eg. Francisco"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      autoComplete="off"
                    />
                  </Labeled>
                </div>
              )}

              {(mode === "login" || mode === "register" || mode === "forgot") && (
                <Labeled label="Email">
                  <input
                    className={inputCls}
                    type="email"
                    placeholder="eg. johndoe@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="off"
                    required
                  />
                </Labeled>
              )}

              {(mode === "login" || mode === "register" || mode === "reset") && (
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[12.5px] font-semibold text-[#233428]">
                      {mode === "reset" ? "New Password" : "Password"}
                    </span>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="text-[11.5px] font-medium text-forest transition-colors hover:text-mint-deep"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      className={cn(inputCls, "pr-10")}
                      type={showPw ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#7B8D81] transition-colors hover:text-forest"
                      aria-label={showPw ? "Hide password" : "Show password"}
                    >
                      {showPw ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                    </button>
                  </div>
                  {(mode === "register" || mode === "reset") && (
                    <p className="mt-1.5 text-[11.5px] text-[#64776A]">Must be at least 8 characters.</p>
                  )}
                </div>
              )}

              {mode === "reset" && (
                <Labeled label="Confirm Password">
                  <div className="relative">
                    <input
                      className={cn(inputCls, "pr-10")}
                      type={showPw2 ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw2((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#7B8D81] transition-colors hover:text-forest"
                      aria-label={showPw2 ? "Hide password" : "Show password"}
                    >
                      {showPw2 ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                    </button>
                  </div>
                </Labeled>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-shimmer flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-forest text-[14px] font-semibold text-white shadow-md transition-all duration-300 hover:bg-forest-dark hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
                >
                  {busy ? (
                    <span className="flex items-center gap-1.5">
                      <span className="dot-1 h-2 w-2 rounded-full bg-mint" />
                      <span className="dot-2 h-2 w-2 rounded-full bg-mint" />
                      <span className="dot-3 h-2 w-2 rounded-full bg-mint" />
                    </span>
                  ) : (
                    c.cta
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 text-center text-[12.5px] text-[#64776A]">
              {mode === "login" && (
                <p>
                  Don't have an account?{" "}
                  <button
                    onClick={() => switchMode("register")}
                    className="font-semibold text-forest transition-colors hover:text-mint-deep"
                  >
                    Sign up
                  </button>
                </p>
              )}
              {mode === "register" && (
                <p>
                  Already have an account?{" "}
                  <button
                    onClick={() => switchMode("login")}
                    className="font-semibold text-forest transition-colors hover:text-mint-deep"
                  >
                    Log in
                  </button>
                </p>
              )}
              {(mode === "forgot" || mode === "reset") && (
                <button
                  onClick={() => switchMode("login")}
                  className="inline-flex items-center gap-1 font-medium text-forest transition-colors hover:text-mint-deep"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back to sign in
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
