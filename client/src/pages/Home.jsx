// pages/Home.jsx
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Container,
  Title,
  Text,
  Button,
  Group,
  Card,
  SimpleGrid,
  ThemeIcon,
  Box,
  Divider,
} from "@mantine/core";
import {
  IconBolt,
  IconLock,
  IconPalette,
  IconVideo,
  IconMessageReply,
  IconCloud,
  IconUsers,
  IconMessageCircle2,
  IconShieldLock,
  IconArrowRight,
} from "@tabler/icons-react";

const Home = () => {
  return (
    <Box style={styles.container}>
      {/* Background blur elements */}
      <Box style={styles.bgBlurs}>
        <Box style={{ ...styles.blob, top: -80, left: -80, background: "#60a5fa" }} />
        <Box style={{ ...styles.blob, bottom: -100, right: -60, background: "#8b5cf6" }} />
        <Box style={{ ...styles.blob, top: "40%", right: "20%", background: "#22c55e" }} />
      </Box>

      {/* Navigation Bar */}
      <Box component="nav" style={styles.nav}>
        <Group gap="xs" style={styles.logo}>
          <Box style={styles.logoIcon}>
            💬
          </Box>
          <Text style={styles.logoText}>Ganira Chat</Text>
        </Group>
        <Group gap="md">
          <Button
            component={Link}
            to="/login"
            variant="subtle"
            color="indigo"
            radius="xl"
            size="md"
            leftSection="🔑"
          >
            Sign In
          </Button>
          <Button
            component={Link}
            to="/register"
            variant="gradient"
            gradient={{ from: "indigo", to: "violet" }}
            radius="xl"
            size="md"
            leftSection="✨"
          >
            Sign Up
          </Button>
        </Group>
      </Box>

      {/* Hero Section */}
      <Container size="md" style={styles.hero}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Group justify="center" mb="md">
            <Box style={styles.badge}>
              <Box component="span" style={styles.greenDot} />
              <Text component="span" size="sm" fw={500}>real-time · encrypted · fast</Text>
            </Box>
          </Group>
          
          <Title order={1} style={styles.title} ta="center">
            Connect with{" "}
            <Text component="span" variant="gradient" gradient={{ from: "indigo", to: "pink" }} inherit>
              your world
            </Text>
            <br />
            in an instant
          </Title>
          
          <Text size="lg" c="dimmed" ta="center" maw={600} mx="auto" mt="md" lh={1.6}>
            Ganira Chat brings you crystal-clear messaging, rich media sharing,
            and seamless collaboration — all wrapped in a modern, stunning interface.
          </Text>
          
          <Group justify="center" mt="xl" gap="md">
            <Button
              component={Link}
              to="/register"
              size="lg"
              radius="xl"
              variant="gradient"
              gradient={{ from: "indigo", to: "violet" }}
              rightSection={<IconArrowRight size={18} />}
            >
              Get Started Free
            </Button>
            <Button
              component={Link}
              to="/login"
              size="lg"
              radius="xl"
              variant="outline"
              color="indigo"
            >
              Sign In
            </Button>
          </Group>
        </motion.div>
      </Container>

      {/* Features Section */}
      <Box py={80} bg="white">
        <Container size="lg">
          <Box ta="center" mb={50}>
            <Text
              component="span"
              size="sm"
              fw={600}
              c="indigo"
              bg="#eef2ff"
              px="md"
              py={4}
              style={{ borderRadius: 40 }}
            >
              why choose us
            </Text>
            <Title order={2} mt="md" fz={{ base: 28, sm: 40 }}>
              Experience modern messaging <br /> like never before
            </Title>
            <Text c="dimmed" maw={600} mx="auto" mt="sm">
              Packed with features to keep you connected, productive, and expressive.
            </Text>
          </Box>

          <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
            {features.map((feature, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
              >
                <Card shadow="sm" radius="lg" p="xl" withBorder>
                  <ThemeIcon size={60} radius="xl" variant="light" color="indigo" mb="md">
                    {feature.icon}
                  </ThemeIcon>
                  <Title order={3} fz="xl" mb="xs">{feature.title}</Title>
                  <Text size="sm" c="dimmed">{feature.desc}</Text>
                </Card>
              </motion.div>
            ))}
          </SimpleGrid>
        </Container>
      </Box>

      {/* Stats Section */}
      <Container size="md" py={60}>
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xl">
          <Box ta="center">
            <Title order={2} fz={44} variant="gradient" gradient={{ from: "indigo", to: "violet" }}>
              50k+
            </Title>
            <Text size="sm" c="dimmed">Active Chatters</Text>
          </Box>
          <Box ta="center">
            <Title order={2} fz={44} variant="gradient" gradient={{ from: "indigo", to: "violet" }}>
              1.2M
            </Title>
            <Text size="sm" c="dimmed">Messages/day</Text>
          </Box>
          <Box ta="center">
            <Title order={2} fz={44} variant="gradient" gradient={{ from: "indigo", to: "violet" }}>
              99.9%
            </Title>
            <Text size="sm" c="dimmed">Uptime SLA</Text>
          </Box>
        </SimpleGrid>
      </Container>

      {/* How It Works */}
      <Box py={60} bg="#f8fafc">
        <Container size="lg">
          <Title order={2} ta="center" mb={50}>
            How <Text component="span" variant="gradient" gradient={{ from: "indigo", to: "pink" }} inherit>Ganira</Text> Works
          </Title>
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xl">
            {howItWorks.map((item, idx) => (
              <Card key={idx} shadow="sm" radius="lg" p="xl" ta="center">
                <Text fz={48} mb="md">{item.icon}</Text>
                <Title order={3} fz="xl" mb="xs">{item.title}</Title>
                <Text size="sm" c="dimmed">{item.desc}</Text>
              </Card>
            ))}
          </SimpleGrid>
        </Container>
      </Box>

      {/* Testimonial */}
      <Box style={styles.testimonial} py={80}>
        <Container size="md">
          <Card bg="rgba(255,255,255,0.1)" radius="xl" p="xl" style={{ backdropFilter: "blur(10px)" }}>
            <Text fz={60} opacity={0.5} ta="center">"</Text>
            <Text fz={{ base: 18, sm: 24 }} c="white" ta="center" fw={500} lh={1.5}>
              Ganira Chat changed how I communicate with my team. 
              Fast, reliable, and beautiful interface!
            </Text>
            <Group justify="center" mt="xl">
              <ThemeIcon size={50} radius="xl" bg="rgba(255,255,255,0.2)">
                ⭐
              </ThemeIcon>
              <Box>
                <Text fw={700} c="white">Bright Dev</Text>
                <Text size="xs" opacity={0.8} c="white">Product Manager</Text>
              </Box>
            </Group>
          </Card>
        </Container>
      </Box>

      {/* Final CTA */}
      <Container size="md" py={80}>
        <Card
          radius="xl"
          p="xl"
          style={{
            background: "linear-gradient(135deg, #4f46e5, #7c3aed, #ec4899)",
          }}
        >
          <Box ta="center" c="white">
            <Title order={2} c="white" fz={{ base: 28, sm: 40 }}>Ready to start chatting?</Title>
            <Text mt="md" opacity={0.95}>
              Join thousands of users who enjoy blazing fast & secure conversations.
            </Text>
            <Group justify="center" mt="xl" gap="md">
              <Button
                component={Link}
                to="/register"
                size="lg"
                radius="xl"
                bg="white"
                c="indigo"
                fw={700}
              >
                Create free account
              </Button>
              <Button
                component={Link}
                to="/login"
                size="lg"
                radius="xl"
                variant="outline"
                color="white"
              >
                Sign In
              </Button>
            </Group>
            <Text size="xs" mt="lg" opacity={0.8}>
              ✨ No credit card required • Free forever
            </Text>
          </Box>
        </Card>
      </Container>

      {/* Footer */}
      <Box component="footer" py="xl" style={{ background: "rgba(255,255,255,0.9)" }}>
        <Container size="lg">
          <SimpleGrid cols={{ base: 1, sm: 4 }} spacing="xl">
            <Box>
              <Group gap="xs" mb="sm">
                <Text fz={24}>💬</Text>
                <Text fw={700} fz={20}>Ganira Chat</Text>
              </Group>
              <Text size="sm" c="dimmed">Modern instant messaging for everyone.</Text>
            </Box>
            <Box>
              <Text fw={700} mb="xs">Product</Text>
              <Box component={Link} to="/register" style={{ display: "block", color: "#64748b", textDecoration: "none", marginBottom: 8 }}>
                Sign Up
              </Box>
              <Box component={Link} to="/login" style={{ display: "block", color: "#64748b", textDecoration: "none" }}>
                Sign In
              </Box>
            </Box>
            <Box>
              <Text fw={700} mb="xs">Company</Text>
              <Text size="sm" c="dimmed">About</Text>
              <Text size="sm" c="dimmed">Blog</Text>
            </Box>
            <Box>
              <Text fw={700} mb="xs">Legal</Text>
              <Text size="sm" c="dimmed">Privacy</Text>
              <Text size="sm" c="dimmed">Terms</Text>
            </Box>
          </SimpleGrid>
          <Divider my="xl" />
          <Text ta="center" size="sm" c="dimmed">
            © 2026 Ganira Chat — connect faster, smarter.
          </Text>
        </Container>
      </Box>
    </Box>
  );
};

const features = [
  { icon: <IconBolt size={32} />, title: "Lightning Fast", desc: "Real-time delivery with WebSockets, typing indicators, read receipts — zero lag." },
  { icon: <IconLock size={32} />, title: "End-to-end encrypted", desc: "Your conversations stay private. Military-grade security for total peace of mind." },
  { icon: <IconPalette size={32} />, title: "Custom profile & themes", desc: "Express yourself with profile pictures, gradients, and modern UI." },
  { icon: <IconVideo size={32} />, title: "Voice & video ready", desc: "Crystal HD calls, screen sharing — all built into the platform." },
  { icon: <IconMessageReply size={32} />, title: "Smart Replies & reactions", desc: "React with emojis, reply to threads, forward messages — seamless." },
  { icon: <IconCloud size={32} />, title: "Cloud sync", desc: "Access your chats from any device, history never lost." },
];

const howItWorks = [
  { icon: "1️⃣", title: "Create Account", desc: "Sign up in seconds with your email" },
  { icon: "2️⃣", title: "Find Friends", desc: "Connect with people you know" },
  { icon: "3️⃣", title: "Start Chatting", desc: "Send messages, share media, and more" },
];

const styles = {
  container: {
    minHeight: "100vh",
    fontFamily: "'Inter', sans-serif",
    background: "linear-gradient(135deg, #eff6ff 0%, #ffffff 45%, #f5f3ff 100%)",
    position: "relative",
    overflowX: "hidden",
  },
  bgBlurs: {
    position: "absolute",
    inset: 0,
    overflow: "hidden",
    zIndex: 0,
  },
  blob: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: "50%",
    filter: "blur(90px)",
    opacity: 0.5,
  },
  nav: {
    position: "sticky",
    top: 0,
    zIndex: 100,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "20px 48px",
    background: "rgba(255, 255, 255, 0.85)",
    backdropFilter: "blur(12px)",
    borderBottom: "1px solid rgba(255, 255, 255, 0.3)",
    flexWrap: "wrap",
    gap: 16,
  },
  logo: {
    cursor: "pointer",
  },
  logoIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 24,
  },
  logoText: {
    fontSize: 24,
    fontWeight: 800,
    background: "linear-gradient(135deg, #4f46e5, #c026d3)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
  },
  hero: {
    padding: "80px 20px 60px",
    position: "relative",
    zIndex: 2,
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    gap: 8,
    background: "rgba(255, 255, 255, 0.8)",
    backdropFilter: "blur(8px)",
    padding: "8px 16px",
    borderRadius: 40,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: "#22c55e",
    display: "inline-block",
  },
  title: {
    fontSize: "clamp(36px, 5vw, 56px)",
    fontWeight: 800,
    lineHeight: 1.2,
  },
  testimonial: {
    background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
  },
};

export default Home;