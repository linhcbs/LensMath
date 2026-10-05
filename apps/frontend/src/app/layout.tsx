import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import { AuthProvider } from "@/contexts/AuthContext";
import { GoogleReCaptchaProvider } from "react-google-recaptcha-v3";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin", "vietnamese"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "LensMath — Toán học & Nghệ thuật",
  description:
    "Cộng đồng trực tuyến kết hợp diễn đàn hỏi-đáp và blog chia sẻ kiến thức toán học cùng nghệ thuật thị giác.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const recaptchaSiteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? '';

  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${inter.variable} ${lora.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col"
        style={{ fontFamily: "'Inter', 'IBM Plex Sans', system-ui, sans-serif" }}
      >
        <GoogleReCaptchaProvider reCaptchaKey={recaptchaSiteKey}>
          <AuthProvider>{children}</AuthProvider>
        </GoogleReCaptchaProvider>
      </body>
    </html>
  );
}

