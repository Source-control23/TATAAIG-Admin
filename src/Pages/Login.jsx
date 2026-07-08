import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { keyframes } from "@emotion/react";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Alert from "@mui/material/Alert";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import InputAdornment from "@mui/material/InputAdornment";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import { useToast } from "../SharedResources/ToastProvider";
import Captcha from "../pages/Captcha";
import { authenticate, verifyOtp, resendOtp } from "../services/authService";

// Bundled + hashed by Vite (works in production builds).
import loginArt from "../assets/finalimage.png";
import GlobalHeader from "../Components/GlobalHeader";


/* Motion is opt-in: anyone with "reduce motion" set gets a calm, static page. */
const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
`;

// Field-level errors so people see exactly what to fix, where they're looking.
const FIELD = { NTID: "ntid", PASSWORD: "password", CAPTCHA: "captcha" };

const RESEND_COOLDOWN_SECONDS = 60;

export default function Login() {
  const navigate = useNavigate();
  const showToast = useToast();

  const [ntid, setNtid] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // One error string + which field it belongs to (null = form-level).
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState(null);
  const [capsLock, setCapsLock] = useState(false);

  // Captcha state
  const [captchaInput, setCaptchaInput] = useState("");
  const [captchaCode, setCaptchaCode] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);

  // OTP step state
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [pendingUserId, setPendingUserId] = useState(null);
  const [otpLoading, setOtpLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const ntidRef = useRef(null);
  const passwordRef = useRef(null);
  const captchaRef = useRef(null);
  const otpRef = useRef(null);

  const clearError = useCallback(() => {
    setError("");
    setErrorField(null);
  }, []);

  const fail = useCallback(
    (msg, field, severity = "warning", focusRef) => {
      setError(msg);
      setErrorField(field);
      showToast(msg, severity);
      focusRef?.current?.focus();
    },
    [showToast]
  );

  const resetCaptcha = useCallback(() => {
    setCaptchaInput("");
    setCaptchaKey((k) => k + 1);
  }, []);

  // Caps Lock awareness while typing the password — a classic silent login killer.
  const detectCaps = (e) => {
    if (typeof e.getModifierState === "function") {
      setCapsLock(e.getModifierState("CapsLock"));
    }
  };

  useEffect(() => {
    ntidRef.current?.focus();
  }, []);

  // OTP resend cooldown ticker
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Focus OTP field the moment we switch into that step
  useEffect(() => {
    if (otpStep) otpRef.current?.focus();
  }, [otpStep]);

  const completeSignIn = useCallback(
    (response) => {
      sessionStorage.setItem("user", JSON.stringify(response));
      if (response.token) sessionStorage.setItem("token", response.token);

      showToast("Signed in — taking you in", "success");

      // Status 11 = Admin, anything else = standard user.
      if (response.status === 11) navigate("/admindash", { replace: true });
      else navigate("/", { replace: true });
    },
    [navigate, showToast]
  );

  const handleLogin = async (e) => {
    e?.preventDefault?.();
    clearError();

    if (!ntid?.trim()) {
      return fail("Enter your NT ID to continue", FIELD.NTID, "warning", ntidRef);
    }
    if (!password?.trim()) {
      return fail("Enter your password to continue", FIELD.PASSWORD, "warning", passwordRef);
    }
    if (!captchaInput.trim()) {
      return fail("Type the characters shown to verify it's you", FIELD.CAPTCHA, "warning", captchaRef);
    }
    if (captchaInput.trim().toUpperCase() !== captchaCode.toUpperCase()) {
      fail("That code didn't match — here's a fresh one", FIELD.CAPTCHA, "error");
      resetCaptcha();
      captchaRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      const response = await authenticate({
        ntid: ntid.trim(),
        password: password.trim(),
      });
      if (!response) throw new Error("We couldn't reach the server. Try again in a moment.");

      if (response.status === 2) {
        // Credentials verified — OTP has been emailed, needs verification step.
        setPendingUserId(response.user_id);
        setOtpStep(true);
        setResendCooldown(RESEND_COOLDOWN_SECONDS);
        showToast("OTP sent to your registered email", "success");
        return;
      }

      // status === 1 or 11 — direct success (bypass/admin logins skip OTP)
      completeSignIn(response);
    } catch (err) {
      const msg = err.message || "NT ID or password isn't right";
      setError(msg);
      setErrorField(null);
      showToast(msg, "error");
      resetCaptcha(); // fresh captcha on every failed attempt
      console.error("Login error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e?.preventDefault?.();
    if (!otp.trim()) {
      showToast("Enter the OTP sent to your email", "warning");
      return;
    }

    try {
      setOtpLoading(true);
      const response = await verifyOtp({ userId: pendingUserId, otp: otp.trim() });
      completeSignIn(response);
    } catch (err) {
      showToast(err.message || "Invalid OTP", "error");
      setOtp("");
      otpRef.current?.focus();
      console.error("OTP verification error:", err);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      await resendOtp({ userId: pendingUserId });
      showToast("A new OTP has been sent", "success");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (err) {
      showToast(err.message || "Could not resend OTP", "error");
      console.error("Resend OTP error:", err);
    }
  };

  const handleBackToLogin = () => {
    setOtpStep(false);
    setOtp("");
    setPendingUserId(null);
    setResendCooldown(0);
    resetCaptcha();
  };

  const canSubmit = ntid.trim() && password.trim() && captchaInput.trim() && !loading;
  const canVerifyOtp = otp.trim().length === 6 && !otpLoading;

  // Shared field styling: soft, calm idle state, confident focus ring.
  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      borderRadius: 2.5,
      bgcolor: "#fbfcfe",
      transition: "background-color .2s ease, box-shadow .2s ease",
      "& fieldset": { borderColor: "#e3e8ef" },
      "&:hover fieldset": { borderColor: "#c5cdd9" },
      "&.Mui-focused": {
        bgcolor: "#fff",
        boxShadow: "0 0 0 4px rgba(26,115,232,.12)",
      },
      "&.Mui-focused fieldset": { borderColor: "#1a73e8", borderWidth: 1.5 },
    },
  };

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", bgcolor: "#0a2540" }}>
      {/* LEFT — full-bleed brand artwork with a quiet caption ribbon */}
      <Box
        sx={{
          display: { xs: "none", md: "block" },
          flex: 3.15,
          position: "relative",
          bgcolor: "#e5f5ff",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            borderRadius: "16px",
            overflow: "hidden",
            margin: 8,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Box
            component="img"
            src={loginArt}
            alt="Login"
            sx={{
              width: "70%",
              height: "70%",
              objectFit: "contain",
              display: "block",
              borderRadius: "16px",
            }}
          />
        </Box>
        {/* readability gradient toward the form side + soft top vignette */}
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "linear-gradient(90deg, rgba(10,37,64,0) 78%, rgba(10,37,64,.35) 100%), linear-gradient(180deg, rgba(10,37,64,.28) 0%, rgba(10,37,64,0) 26%)",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            left: 160,
            bottom: 60,
            color: "#225eb2",
            "@media (prefers-reduced-motion: no-preference)": {
              animation: `${fadeUp} .7s ease both`,
              animationDelay: ".15s",
            },
          }}
        >
          <Typography sx={{ fontSize: 13, letterSpacing: ".14em", textTransform: "uppercase", opacity: 0.75, mb: 0.5 }}>
            Journey Management System
          </Typography>
          <Typography sx={{ fontSize: 24, fontWeight: 700, lineHeight: 1.25, maxWidth: 360 }}>
            Every trip, planned and protected.
          </Typography>
        </Box>
      </Box>

      {/* RIGHT — centered, card-less sign-in */}
      <Box
        sx={{
          flex: 1,
          display: "grid",
          placeItems: "center",
          bgcolor: "#ffffff",
          p: { xs: 3, sm: 6 },
        }}
      >
        <Box
          sx={{
            width: "100%",
            maxWidth: 384,
            "@media (prefers-reduced-motion: no-preference)": {
              animation: `${fadeUp} .5s ease both`,
            },
          }}
        >
          {/* Brand lockup */}
          <Box sx={{ mb: 4.5 }}>
            <GlobalHeader />
          </Box>

          {!otpStep ? (
            <>
              <Typography variant="h4" sx={{ fontWeight: 700, letterSpacing: "-0.025em" }}>
                Welcome back
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 3.25 }}>
                Sign in to the admin portal to continue
              </Typography>

              {/* Form-level error (e.g. bad credentials) — announced to screen readers */}
              <Collapse in={Boolean(error) && errorField === null} unmountOnExit>
                <Alert
                  severity="error"
                  role="alert"
                  sx={{ mb: 2.5, borderRadius: 2 }}
                  onClose={clearError}
                >
                  {error}
                </Alert>
              </Collapse>

              <Box component="form" onSubmit={handleLogin} noValidate>
                <TextField
                  label="NT ID"
                  fullWidth
                  inputRef={ntidRef}
                  value={ntid}
                  disabled={loading}
                  onChange={(e) => {
                    setNtid(e.target.value);
                    clearError();
                  }}
                  autoComplete="username"
                  error={errorField === FIELD.NTID}
                  helperText={errorField === FIELD.NTID ? error : " "}
                  sx={{ mb: 1, ...fieldSx }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <PersonOutlineRoundedIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  }}
                />

                <TextField
                  label="Password"
                  type={showPassword ? "text" : "password"}
                  fullWidth
                  inputRef={passwordRef}
                  value={password}
                  disabled={loading}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearError();
                  }}
                  onKeyUp={detectCaps}
                  onKeyDown={detectCaps}
                  onBlur={() => setCapsLock(false)}
                  autoComplete="current-password"
                  error={errorField === FIELD.PASSWORD}
                  helperText={
                    errorField === FIELD.PASSWORD
                      ? error
                      : capsLock
                      ? "Caps Lock is on"
                      : " "
                  }
                  FormHelperTextProps={{
                    sx: capsLock && errorField !== FIELD.PASSWORD ? { color: "#b26a00" } : undefined,
                  }}
                  sx={{ mb: 1, ...fieldSx }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <LockOutlinedIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title={showPassword ? "Hide password" : "Show password"} arrow>
                          <IconButton
                            onClick={() => setShowPassword((s) => !s)}
                            edge="end"
                            disabled={loading}
                            tabIndex={-1}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                          >
                            {showPassword ? (
                              <VisibilityOff fontSize="small" />
                            ) : (
                              <Visibility fontSize="small" />
                            )}
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ),
                  }}
                />

                {/* Captcha: input on the left, refreshable image on the right */}
                <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
                  <TextField
                    label="Verification code"
                    fullWidth
                    inputRef={captchaRef}
                    value={captchaInput}
                    disabled={loading}
                    onChange={(e) => {
                      setCaptchaInput(e.target.value);
                      clearError();
                    }}
                    placeholder="Type the code"
                    inputProps={{
                      style: { textTransform: "uppercase", letterSpacing: 2 },
                      autoCapitalize: "characters",
                      spellCheck: false,
                    }}
                    autoComplete="off"
                    error={errorField === FIELD.CAPTCHA}
                    helperText={errorField === FIELD.CAPTCHA ? error : " "}
                    sx={fieldSx}
                  />
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, pt: 0.25 }}>
                    <Captcha key={captchaKey} onCodeChange={setCaptchaCode} />
                  </Box>
                </Box>

                <Button
                  type="submit"
                  fullWidth
                  size="large"
                  variant="contained"
                  disabled={!canSubmit}
                  disableElevation
                  sx={{
                    mt: 1.5,
                    py: 1.45,
                    fontSize: "1rem",
                    fontWeight: 600,
                    textTransform: "none",
                    borderRadius: 999,
                    background: "linear-gradient(135deg,#1a73e8,#1558b8)",
                    boxShadow: "0 6px 18px rgba(26,115,232,0.32)",
                    transition: "transform .15s ease, box-shadow .15s ease, opacity .15s ease",
                    "&:hover": {
                      background: "linear-gradient(135deg,#1a73e8,#1558b8)",
                      boxShadow: "0 10px 24px rgba(26,115,232,0.42)",
                      "@media (prefers-reduced-motion: no-preference)": {
                        transform: "translateY(-1px)",
                      },
                    },
                    "&:active": { transform: "translateY(0)", boxShadow: "0 4px 12px rgba(26,115,232,0.3)" },
                    "&.Mui-disabled": { background: "#c7d2e0", color: "#fff", opacity: 0.9 },
                  }}
                >
                  {loading ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <CircularProgress size={19} thickness={5} color="inherit" />
                      Signing in…
                    </Box>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Typography variant="h4" sx={{ fontWeight: 700, letterSpacing: "-0.025em" }}>
                Verify it's you
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 3.25 }}>
                Enter the 6-digit code sent to your registered email
              </Typography>

              <Box component="form" onSubmit={handleVerifyOtp} noValidate>
                <TextField
                  label="OTP"
                  fullWidth
                  inputRef={otpRef}
                  value={otp}
                  disabled={otpLoading}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  inputProps={{
                    inputMode: "numeric",
                    style: { letterSpacing: 6, fontSize: "1.15rem", textAlign: "center" },
                  }}
                  autoComplete="one-time-code"
                  sx={{ mb: 2, ...fieldSx }}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <ShieldOutlinedIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  }}
                />

                <Button
                  type="submit"
                  fullWidth
                  size="large"
                  variant="contained"
                  disabled={!canVerifyOtp}
                  disableElevation
                  sx={{
                    py: 1.45,
                    fontSize: "1rem",
                    fontWeight: 600,
                    textTransform: "none",
                    borderRadius: 999,
                    background: "linear-gradient(135deg,#1a73e8,#1558b8)",
                    boxShadow: "0 6px 18px rgba(26,115,232,0.32)",
                    transition: "transform .15s ease, box-shadow .15s ease, opacity .15s ease",
                    "&:hover": {
                      background: "linear-gradient(135deg,#1a73e8,#1558b8)",
                      boxShadow: "0 10px 24px rgba(26,115,232,0.42)",
                    },
                    "&.Mui-disabled": { background: "#c7d2e0", color: "#fff", opacity: 0.9 },
                  }}
                >
                  {otpLoading ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <CircularProgress size={19} thickness={5} color="inherit" />
                      Verifying…
                    </Box>
                  ) : (
                    "Verify & sign in"
                  )}
                </Button>

                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 2 }}>
                  <Button
                    onClick={handleBackToLogin}
                    size="small"
                    disabled={otpLoading}
                    sx={{ textTransform: "none", color: "text.secondary" }}
                  >
                    ← Back to login
                  </Button>
                  <Button
                    onClick={handleResendOtp}
                    size="small"
                    disabled={resendCooldown > 0 || otpLoading}
                    sx={{ textTransform: "none" }}
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
                  </Button>
                </Box>
              </Box>
            </>
          )}

          {/* Trust + help — quiet, but reassuring */}
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 0.75, mt: 3 }}>
            <ShieldOutlinedIcon sx={{ fontSize: 15, color: "#9aa4b2" }} />
            <Typography variant="caption" sx={{ color: "#9aa4b2" }}>
              Secured connection · access logged
            </Typography>
          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mt: 2, display: "block", textAlign: "center", opacity: 0.8 }}
          >
            © {new Date().getFullYear()} Tata AIG · Admin Portal
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}