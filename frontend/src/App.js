import "@/App.css";
import "@/index.css";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Landing from "@/pages/Landing";
import AuthPage from "@/pages/AuthPage";
import AppShell from "@/components/AppShell";
import Dashboard from "@/pages/Dashboard";
import Profile from "@/pages/Profile";
import Records from "@/pages/Records";
import Assistant from "@/pages/Assistant";
import Appointments from "@/pages/Appointments";
import Emergency from "@/pages/Emergency";
import Timeline from "@/pages/Timeline";
import Family from "@/pages/Family";
import ForgotPassword from "@/pages/ForgotPassword";
import ResetPassword from "@/pages/ResetPassword";
import PublicEmergency from "@/pages/PublicEmergency";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen grid place-items-center text-muted-foreground">…</div>;
  if (!user) return <Navigate to="/" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/signup" element={<AuthPage mode="signup" />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/reset" element={<ResetPassword />} />
          <Route path="/e/:shareId" element={<PublicEmergency />} />
          <Route path="/app" element={<Protected><Dashboard /></Protected>} />
          <Route path="/app/profile" element={<Protected><Profile /></Protected>} />
          <Route path="/app/records" element={<Protected><Records /></Protected>} />
          <Route path="/app/assistant" element={<Protected><Assistant /></Protected>} />
          <Route path="/app/appointments" element={<Protected><Appointments /></Protected>} />
          <Route path="/app/emergency" element={<Protected><Emergency /></Protected>} />
          <Route path="/app/timeline" element={<Protected><Timeline /></Protected>} />
          <Route path="/app/family" element={<Protected><Family /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
