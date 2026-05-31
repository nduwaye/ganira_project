import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import {
  Card,
  TextInput,
  PasswordInput,
  Button,
  Text,
  Title,
  Stack,
  Divider,
  Modal,
  Group,
  ActionIcon,
  Progress,
  Stepper,
  Alert,
  Badge,
} from "@mantine/core";
import {
  IconLock,
  IconEye,
  IconEyeOff,
  IconMail,
  IconMessageCircle2,
  IconShieldLock,
  IconArrowRight,
  IconCheck,
  IconX,
  IconUser,
  IconKey,
} from "@tabler/icons-react";

function Login() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [opened, setOpened] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetUsername, setResetUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [activeStep, setActiveStep] = useState(0);
  const [verificationData, setVerificationData] = useState(null);
  
  // Password reset states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStrength, setPasswordStrength] = useState({
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSymbol: false,
    minLength: false,
  });
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState("");

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  // ─────────────────────────────────────────────
  // PASSWORD VALIDATION
  // ─────────────────────────────────────────────
  const validatePassword = (password) => {
    setPasswordStrength({
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSymbol: /[!@#$%^&*(),.?":{}|<>]/.test(password),
      minLength: password.length >= 8,
    });
  };

  const isPasswordValid = () => {
    return (
      passwordStrength.hasUppercase &&
      passwordStrength.hasLowercase &&
      passwordStrength.hasNumber &&
      passwordStrength.hasSymbol &&
      passwordStrength.minLength
    );
  };

  const getPasswordStrengthScore = () => {
    let score = 0;
    if (passwordStrength.hasUppercase) score++;
    if (passwordStrength.hasLowercase) score++;
    if (passwordStrength.hasNumber) score++;
    if (passwordStrength.hasSymbol) score++;
    if (passwordStrength.minLength) score++;
    return score;
  };

  const getPasswordStrengthColor = () => {
    const score = getPasswordStrengthScore();
    if (score <= 2) return "red";
    if (score <= 4) return "orange";
    return "green";
  };

  const getPasswordStrengthText = () => {
    const score = getPasswordStrengthScore();
    if (score <= 2) return "Weak";
    if (score <= 4) return "Medium";
    return "Strong";
  };

  // ─────────────────────────────────────────────
  // STEP 1: VERIFY USER (EMAIL OR USERNAME)
  // ─────────────────────────────────────────────
  const handleVerifyUser = async () => {
    setResetError("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/verify-user",
        {
          email: resetEmail,
          username: resetUsername,
        }
      );

      if (response.data.success) {
        setVerificationData(response.data.user);
        setActiveStep(1);
        setResetError("");
      }
    } catch (error) {
      setResetError(
        error.response?.data?.message || 
        "User not found. Please check your email or username."
      );
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // STEP 2: UPDATE PASSWORD
  // ─────────────────────────────────────────────
  const handleUpdatePassword = async () => {
    if (!isPasswordValid()) {
      setResetError(
        "Password must contain uppercase, lowercase, number, symbol, and be at least 8 characters"
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError("Passwords do not match");
      return;
    }

    setResetError("");
    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/reset-password",
        {
          userId: verificationData.id,
          newPassword: newPassword,
          email: verificationData.email,
        }
      );

      if (response.data.success) {
        setResetSuccess(true);
        setTimeout(() => {
          setOpened(false);
          resetForm();
          // Optional: Show success message
          alert("Password reset successful! You can now login with your new password.");
        }, 2000);
      }
    } catch (error) {
      setResetError(
        error.response?.data?.message || "Failed to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ─────────────────────────────────────────────
  // RESET FORM
  // ─────────────────────────────────────────────
  const resetForm = () => {
    setActiveStep(0);
    setResetEmail("");
    setResetUsername("");
    setNewPassword("");
    setConfirmPassword("");
    setVerificationData(null);
    setResetSuccess(false);
    setResetError("");
    setPasswordStrength({
      hasUppercase: false,
      hasLowercase: false,
      hasNumber: false,
      hasSymbol: false,
      minLength: false,
    });
  };

  const handleCloseModal = () => {
    setOpened(false);
    resetForm();
  };

  // ─────────────────────────────────────────────
  // LOGIN (unchanged)
  // ─────────────────────────────────────────────
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await axios.post(
        "http://localhost:5000/api/auth/login",
        form
      );

      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));

      navigate("/chat");
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Invalid email or password";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');

          *{
            font-family: 'Inter', sans-serif;
          }

          body{
            margin:0;
            padding:0;
            overflow:hidden;
          }

          .glass-card{
            backdrop-filter: blur(20px);
            background: rgba(255,255,255,0.72);
            border:1px solid rgba(255,255,255,0.3);
          }

          .floating{
            animation: float 6s ease-in-out infinite;
          }

          @keyframes float{
            0%{
              transform: translateY(0px);
            }
            50%{
              transform: translateY(-15px);
            }
            100%{
              transform: translateY(0px);
            }
          }

          .gradient-text{
            background: linear-gradient(135deg,#2563eb,#7c3aed);
            -webkit-background-clip:text;
            -webkit-text-fill-color:transparent;
          }

          .auth-bg{
            position:absolute;
            inset:0;
            overflow:hidden;
          }

          .circle{
            position:absolute;
            border-radius:50%;
            filter: blur(90px);
            opacity:0.5;
          }
        `}
      </style>

      {/* MAIN CONTAINER */}
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          background:
            "linear-gradient(135deg,#eff6ff 0%,#ffffff 45%,#f5f3ff 100%)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Background blurs (same as before) */}
        <div className="auth-bg">
          <div
            className="circle"
            style={{
              width: 320,
              height: 320,
              background: "#60a5fa",
              top: -80,
              left: -80,
            }}
          />
          <div
            className="circle"
            style={{
              width: 280,
              height: 280,
              background: "#8b5cf6",
              bottom: -100,
              right: -60,
            }}
          />
          <div
            className="circle"
            style={{
              width: 200,
              height: 200,
              background: "#22c55e",
              top: "40%",
              right: "20%",
            }}
          />
        </div>

        {/* LEFT SIDE (same as before) */}
        <div
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 40,
            position: "relative",
            zIndex: 2,
          }}
        >
          <div className="floating" style={{ maxWidth: 520 }}>
            <div
              style={{
                width: 90,
                height: 90,
                borderRadius: 28,
                background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 30,
                boxShadow: "0 25px 50px rgba(37,99,235,0.25)",
              }}
            >
              <IconMessageCircle2 size={42} color="#fff" />
            </div>

            <Title
              order={1}
              fw={800}
              style={{
                fontSize: 54,
                lineHeight: 1.1,
                marginBottom: 18,
                color: "#0f172a",
              }}
            >
              Modern Chat
              <br />
              <span className="gradient-text">Experience</span>
            </Title>

            <Text
              size="lg"
              c="dimmed"
              style={{ lineHeight: 1.8, maxWidth: 500 }}
            >
              Secure realtime messaging platform with modern UI/UX, instant
              communication, typing indicators, profile management, online
              presence and powerful collaboration.
            </Text>

            <Group mt={40} gap="xl">
              {["Realtime Chat", "Secure Login", "Fast Messaging"].map(
                (item, index) => (
                  <div key={index}>
                    <Text fw={700} size="sm" c="dark">
                      ✓ {item}
                    </Text>
                  </div>
                )
              )}
            </Group>

            <div style={{ marginTop: 50, display: "flex", gap: 40 }}>
              <div>
                <Title order={2} fw={800}>
                  10K+
                </Title>
                <Text size="sm" c="dimmed">
                  Active Users
                </Text>
              </div>
              <div>
                <Title order={2} fw={800}>
                  99.9%
                </Title>
                <Text size="sm" c="dimmed">
                  Secure
                </Text>
              </div>
              <div>
                <Title order={2} fw={800}>
                  24/7
                </Title>
                <Text size="sm" c="dimmed">
                  Online
                </Text>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT SIDE - LOGIN FORM (same as before) */}
        <div
          style={{
            width: 520,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 30,
            position: "relative",
            zIndex: 2,
          }}
        >
          <Card
            shadow="xl"
            radius={28}
            p={35}
            className="glass-card"
            style={{
              width: "100%",
              maxWidth: 430,
              boxShadow: "0 30px 60px rgba(15,23,42,0.12)",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: 30 }}>
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: 22,
                  background: "linear-gradient(135deg,#2563eb,#7c3aed)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                  boxShadow: "0 15px 35px rgba(37,99,235,0.3)",
                }}
              >
                <IconShieldLock size={34} color="#fff" />
              </div>
              <Title order={2} fw={800} style={{ marginBottom: 8, color: "#0f172a" }}>
                Welcome Back
              </Title>
              <Text c="dimmed" size="sm">
                Login to continue to Ganira Chat
              </Text>
            </div>

            {error && (
              <div
                style={{
                  background: "linear-gradient(135deg,#fee2e2,#fecaca)",
                  border: "1px solid #fca5a5",
                  padding: "12px 14px",
                  borderRadius: 14,
                  marginBottom: 18,
                  color: "#dc2626",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleLogin}>
              <Stack gap="md">
                <TextInput
                  size="md"
                  radius="lg"
                  label="Email Address"
                  placeholder="example@gmail.com"
                  leftSection={<IconMail size={18} />}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  styles={{
                    input: {
                      height: 52,
                      border: "1px solid #e2e8f0",
                      background: "rgba(255,255,255,0.7)",
                    },
                  }}
                />

                <PasswordInput
                  size="md"
                  radius="lg"
                  label="Password"
                  placeholder="Enter password"
                  leftSection={<IconLock size={18} />}
                  visible={showPassword}
                  onVisibilityChange={setShowPassword}
                  visibilityToggleIcon={({ reveal }) =>
                    reveal ? <IconEyeOff size={18} /> : <IconEye size={18} />
                  }
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  styles={{
                    input: {
                      height: 52,
                      border: "1px solid #e2e8f0",
                      background: "rgba(255,255,255,0.7)",
                    },
                  }}
                />

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setOpened(true)}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#2563eb",
                      fontSize: 13,
                      cursor: "pointer",
                      fontWeight: 600,
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>

                <Button
                  type="submit"
                  fullWidth
                  loading={loading}
                  radius="xl"
                  size="lg"
                  variant="gradient"
                  gradient={{ from: "blue", to: "violet" }}
                  rightSection={!loading && <IconArrowRight size={18} />}
                  style={{ height: 54, fontWeight: 700, fontSize: 15, marginTop: 5 }}
                >
                  {loading ? "Logging in..." : "Login"}
                </Button>
              </Stack>
            </form>

            <Divider my="xl" />

            <Text ta="center" size="sm">
              Don't have an account?{" "}
              <Link
                to="/"
                style={{
                  color: "#2563eb",
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                Create Account
              </Link>
            </Text>

            <Group justify="center" mt={28}>
              {["G", "F", "A"].map((item, index) => (
                <ActionIcon key={index} size={46} radius="xl" variant="light" color="gray">
                  <Text fw={700}>{item}</Text>
                </ActionIcon>
              ))}
            </Group>
          </Card>
        </div>

        {/* FORGOT PASSWORD MODAL WITH STEPS */}
        <Modal
          opened={opened}
          onClose={handleCloseModal}
          title="Reset Password"
          centered
          radius="xl"
          size="lg"
          padding="xl"
        >
          {resetSuccess ? (
            <div style={{ textAlign: "center", padding: "20px" }}>
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: "50%",
                  background: "#22c55e",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 20px",
                }}
              >
                <IconCheck size={50} color="#fff" />
              </div>
              <Title order={3} mb={10}>
                Password Reset Successful!
              </Title>
              <Text c="dimmed" mb={20}>
                Your password has been updated. You can now login with your new
                password.
              </Text>
              <Button
                fullWidth
                radius="xl"
                onClick={handleCloseModal}
                variant="gradient"
                gradient={{ from: "blue", to: "violet" }}
              >
                Back to Login
              </Button>
            </div>
          ) : (
            <>
              <Stepper active={activeStep} onStepClick={setActiveStep} mb={30}>
                <Stepper.Step
                  label="Verify"
                  description="Email or username"
                  icon={<IconUser size={18} />}
                />
                <Stepper.Step
                  label="Reset"
                  description="New password"
                  icon={<IconKey size={18} />}
                />
              </Stepper>

              {activeStep === 0 && (
                <Stack>
                  <Alert
                    color="blue"
                    title="Step 1: Verify your identity"
                    radius="md"
                  >
                    Enter your email address OR username to verify your account.
                  </Alert>

                  <TextInput
                    label="Email Address"
                    placeholder="example@gmail.com"
                    radius="lg"
                    size="md"
                    leftSection={<IconMail size={18} />}
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />

                  <Divider label="OR" labelPosition="center" />

                  <TextInput
                    label="Username"
                    placeholder="Your username"
                    radius="lg"
                    size="md"
                    leftSection={<IconUser size={18} />}
                    value={resetUsername}
                    onChange={(e) => setResetUsername(e.target.value)}
                  />

                  {resetError && (
                    <Alert color="red" radius="md" icon={<IconX size={16} />}>
                      {resetError}
                    </Alert>
                  )}

                  <Button
                    radius="xl"
                    size="md"
                    variant="gradient"
                    gradient={{ from: "blue", to: "violet" }}
                    onClick={handleVerifyUser}
                    loading={loading}
                    disabled={!resetEmail && !resetUsername}
                  >
                    Verify Account
                  </Button>
                </Stack>
              )}

              {activeStep === 1 && verificationData && (
                <Stack>
                  <Alert color="green" title="Account Verified!" radius="md">
                    <Text size="sm">
                      User: <strong>{verificationData.username}</strong>
                      <br />
                      Email: <strong>{verificationData.email}</strong>
                    </Text>
                  </Alert>

                  <PasswordInput
                    label="New Password"
                    placeholder="Enter new password"
                    radius="lg"
                    size="md"
                    leftSection={<IconLock size={18} />}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      validatePassword(e.target.value);
                    }}
                    styles={{
                      input: {
                        border: "1px solid #e2e8f0",
                      },
                    }}
                  />

                  {/* Password strength indicator */}
                  {newPassword && (
                    <div>
                      <Group justify="space-between" mb={5}>
                        <Text size="xs" c="dimmed">
                          Password Strength
                        </Text>
                        <Badge color={getPasswordStrengthColor()}>
                          {getPasswordStrengthText()}
                        </Badge>
                      </Group>
                      <Progress
                        radius="xl"
                        size="sm"
                        value={(getPasswordStrengthScore() / 5) * 100}
                        color={getPasswordStrengthColor()}
                      />
                      <div style={{ marginTop: 8 }}>
                        <Text size="xs" c="dimmed" mb={4}>
                          Password must contain:
                        </Text>
                        <Group gap="xs">
                          <Badge
                            size="sm"
                            color={passwordStrength.minLength ? "green" : "gray"}
                            variant="light"
                          >
                            {passwordStrength.minLength ? "✓" : "○"} 8+ chars
                          </Badge>
                          <Badge
                            size="sm"
                            color={passwordStrength.hasUppercase ? "green" : "gray"}
                            variant="light"
                          >
                            {passwordStrength.hasUppercase ? "✓" : "○"} Uppercase
                          </Badge>
                          <Badge
                            size="sm"
                            color={passwordStrength.hasLowercase ? "green" : "gray"}
                            variant="light"
                          >
                            {passwordStrength.hasLowercase ? "✓" : "○"} Lowercase
                          </Badge>
                          <Badge
                            size="sm"
                            color={passwordStrength.hasNumber ? "green" : "gray"}
                            variant="light"
                          >
                            {passwordStrength.hasNumber ? "✓" : "○"} Number
                          </Badge>
                          <Badge
                            size="sm"
                            color={passwordStrength.hasSymbol ? "green" : "gray"}
                            variant="light"
                          >
                            {passwordStrength.hasSymbol ? "✓" : "○"} Symbol
                          </Badge>
                        </Group>
                      </div>
                    </div>
                  )}

                  <PasswordInput
                    label="Confirm Password"
                    placeholder="Confirm your new password"
                    radius="lg"
                    size="md"
                    leftSection={<IconLock size={18} />}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    error={
                      confirmPassword &&
                      newPassword !== confirmPassword &&
                      "Passwords do not match"
                    }
                    styles={{
                      input: {
                        border: "1px solid #e2e8f0",
                      },
                    }}
                  />

                  {resetError && (
                    <Alert color="red" radius="md" icon={<IconX size={16} />}>
                      {resetError}
                    </Alert>
                  )}

                  <Button
                    radius="xl"
                    size="md"
                    variant="gradient"
                    gradient={{ from: "blue", to: "violet" }}
                    onClick={handleUpdatePassword}
                    loading={loading}
                    disabled={!isPasswordValid() || newPassword !== confirmPassword}
                  >
                    Update Password
                  </Button>
                </Stack>
              )}
            </>
          )}
        </Modal>
      </div>
    </>
  );
}

export default Login;