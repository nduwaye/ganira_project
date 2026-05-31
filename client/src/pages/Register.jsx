import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import {
  Card,
  TextInput,
  PasswordInput,
  Button,
  Text,
  Progress,
  ThemeIcon,
  Container,
  Group,
  Divider,
  Transition,
  Alert,
} from "@mantine/core";
import { 
  FaUser, 
  FaEnvelope, 
  FaLock, 
  FaCheckCircle, 
  FaExclamationCircle,
  FaArrowRight,
  FaShieldAlt,
  FaEye,
  FaEyeSlash
} from "react-icons/fa";
import { motion } from "framer-motion";

function Register() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // PASSWORD RULES
  const passwordRules = [
    { label: "Minimum 8 characters", test: (v) => v.length >= 8, icon: "🔐" },
    { label: "Uppercase letter", test: (v) => /[A-Z]/.test(v), icon: "A" },
    { label: "Lowercase letter", test: (v) => /[a-z]/.test(v), icon: "a" },
    { label: "Number", test: (v) => /[0-9]/.test(v), icon: "123" },
    { label: "Special character", test: (v) => /[^A-Za-z0-9]/.test(v), icon: "!@#" },
  ];

  const passedCount = passwordRules.filter((r) => r.test(form.password)).length;
  const strength = (passedCount / passwordRules.length) * 100;
  
  const getStrengthColor = () => {
    if (strength <= 25) return "red";
    if (strength <= 50) return "orange";
    if (strength <= 75) return "yellow";
    return "green";
  };

  const getStrengthText = () => {
    if (strength <= 25) return "Weak";
    if (strength <= 50) return "Fair";
    if (strength <= 75) return "Good";
    return "Strong";
  };

  const isPasswordValid = passedCount === passwordRules.length;
  const isConfirmValid = form.confirmPassword === form.password;
  const isFormValid = form.username && form.email && isPasswordValid && isConfirmValid;

  // Validation helpers
  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const isValidUsername = (username) => username.length >= 3 && /^[a-zA-Z0-9_]+$/.test(username);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!form.username.trim()) {
      setErrorMessage("Username is required");
      return;
    }

    if (!isValidUsername(form.username)) {
      setErrorMessage("Username must be at least 3 characters and contain only letters, numbers, and underscores");
      return;
    }

    if (!isValidEmail(form.email)) {
      setErrorMessage("Please enter a valid email address");
      return;
    }

    if (!isPasswordValid) {
      setErrorMessage("Please meet all password requirements");
      return;
    }

    if (!isConfirmValid) {
      setErrorMessage("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...sendData } = form;
      
      const res = await axios.post(
        "http://localhost:5000/api/auth/register",
        sendData
      );

      localStorage.setItem("email", form.email);
      localStorage.setItem("tempUser", form.username);
      
      setShowSuccess(true);
      setTimeout(() => {
        navigate("/login");
      }, 2000);
      
    } catch (error) {
      const message = error.response?.data?.message || "Registration failed. Please try again.";
      setErrorMessage(message);
      setShowSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-pink-50 to-orange-50 relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      <Container size="md" className="relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card 
            shadow="2xl" 
            radius="xl" 
            className="w-full max-w-md p-0 overflow-hidden backdrop-blur-sm bg-white/95"
          >
            {/* Header Section with Gradient */}
            <div className="bg-gradient-to-r from-purple-600 via-pink-600 to-orange-600 p-8 text-white text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
              >
                <ThemeIcon size={60} radius="xl" className="bg-white/20 mb-4 mx-auto">
                  <FaShieldAlt className="text-white text-3xl" />
                </ThemeIcon>
              </motion.div>
              <Text size="28px" fw={800} className="tracking-tight">
                Join Ganira Chat
              </Text>
              <Text size="sm" className="text-white/80 mt-2">
                Connect with friends and start your journey
              </Text>
            </div>

            {/* Success Alert */}
            <Transition mounted={showSuccess} transition="slide-down" duration={400}>
              {(styles) => (
                <Alert 
                  icon={<FaCheckCircle />} 
                  title="Registration Successful!" 
                  color="green" 
                  className="mx-6 mt-6"
                  style={styles}
                >
                  Redirecting to login...
                </Alert>
              )}
            </Transition>

            {/* Error Alert */}
            {errorMessage && (
              <Alert 
                icon={<FaExclamationCircle />} 
                title="Registration Failed" 
                color="red" 
                className="mx-6 mt-6"
                withCloseButton
                onClose={() => setErrorMessage("")}
              >
                {errorMessage}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              
              {/* Username Field */}
              <div>
                <TextInput
                  label={<span className="font-semibold">Username</span>}
                  placeholder="Choose a unique username"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  leftSection={<FaUser className="text-gray-400" />}
                  error={form.username && !isValidUsername(form.username) && "3+ chars, letters, numbers, underscores only"}
                  classNames={{
                    input: "focus:ring-2 focus:ring-purple-500 transition-all",
                  }}
                />
              </div>

              {/* Email Field */}
              <div>
                <TextInput
                  label={<span className="font-semibold">Email Address</span>}
                  placeholder="you@example.com"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  leftSection={<FaEnvelope className="text-gray-400" />}
                  error={form.email && !isValidEmail(form.email) && "Invalid email format"}
                  classNames={{
                    input: "focus:ring-2 focus:ring-purple-500 transition-all",
                  }}
                />
              </div>

              {/* Password Field */}
              <div>
                <PasswordInput
                  label={<span className="font-semibold">Password</span>}
                  placeholder="Create a strong password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  leftSection={<FaLock className="text-gray-400" />}
                  visibilityToggleIcon={({ reveal }) => reveal ? <FaEyeSlash /> : <FaEye />}
                  classNames={{
                    input: "focus:ring-2 focus:ring-purple-500 transition-all",
                  }}
                />

                {/* Password Strength Indicator */}
                {form.password && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="mt-3 space-y-2"
                  >
                    <Group justify="space-between">
                      <Text size="xs" fw={500}>Password Strength</Text>
                      <Text size="xs" c={`${getStrengthColor()}.6`} fw={700}>
                        {getStrengthText()}
                      </Text>
                    </Group>
                    <Progress 
                      value={strength} 
                      size="sm" 
                      color={getStrengthColor()}
                      className="transition-all duration-300"
                    />
                    
                    <div className="grid grid-cols-2 gap-2 mt-2">
                      {passwordRules.map((rule, index) => {
                        const ok = rule.test(form.password);
                        return (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className={`flex items-center gap-2 text-xs p-1 rounded ${
                              ok ? "text-green-600" : "text-gray-400"
                            }`}
                          >
                            {ok ? (
                              <FaCheckCircle className="text-green-500 text-xs" />
                            ) : (
                              <div className="w-3 h-3 rounded-full border border-gray-300" />
                            )}
                            <span>{rule.label}</span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <PasswordInput
                  label={<span className="font-semibold">Confirm Password</span>}
                  placeholder="Confirm your password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  leftSection={<FaLock className="text-gray-400" />}
                  error={
                    form.confirmPassword && !isConfirmValid
                      ? "Passwords do not match"
                      : form.confirmPassword && isConfirmValid
                      ? "✓ Passwords match"
                      : null
                  }
                  classNames={{
                    error: form.confirmPassword && isConfirmValid ? "text-green-600" : "",
                    input: "focus:ring-2 focus:ring-purple-500 transition-all",
                  }}
                />
              </div>

              <Divider className="my-2" />

              {/* Submit Button */}
              <Button 
                fullWidth 
                type="submit" 
                loading={loading}
                disabled={!isFormValid}
                className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 shadow-lg hover:shadow-xl"
                size="md"
                rightSection={!loading && <FaArrowRight />}
              >
                {loading ? "Creating Account..." : "Create Account"}
              </Button>

              {/* Terms and Conditions */}
              <Text size="xs" c="dimmed" ta="center" className="mt-4">
                By registering, you agree to our{" "}
                <a href="#" className="text-purple-600 hover:underline">Terms of Service</a>{" "}
                and{" "}
                <a href="#" className="text-purple-600 hover:underline">Privacy Policy</a>
              </Text>
            </form>

            {/* Footer */}
            <div className="bg-gray-50 p-6 text-center border-t">
              <Text size="sm" className="text-gray-600">
                Already have an account?{" "}
                <Link 
                  to="/login" 
                  className="text-purple-600 font-semibold hover:text-purple-700 transition-colors"
                >
                  Sign in here
                </Link>
              </Text>
            </div>
          </Card>
        </motion.div>
      </Container>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}

export default Register;