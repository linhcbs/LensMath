"use client";

import { GoogleReCaptchaProvider } from "react-google-recaptcha-v3";
import { AuthProvider } from "@/contexts/AuthContext";

interface AppProvidersProps {
  children: React.ReactNode;
  recaptchaSiteKey: string;
}

export function AppProviders({ children, recaptchaSiteKey }: AppProvidersProps) {
  return (
    <GoogleReCaptchaProvider reCaptchaKey={recaptchaSiteKey}>
      <AuthProvider>{children}</AuthProvider>
    </GoogleReCaptchaProvider>
  );
}
