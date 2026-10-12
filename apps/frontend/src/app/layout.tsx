import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import { AppProviders } from "@/components/providers/AppProviders";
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
  metadataBase: new URL("https://lenzmath.dpdns.org"),
  title: "LensMath — Toán học & Nghệ thuật",
  description:
    "Không gian thảo luận trực tuyến dành cho những tâm hồn yêu thích toán học. Nơi họ hội tụ để cùng trao đổi, chia sẻ bài viết, giải toán và chiêm ngưỡng vẻ đẹp ẩn giấu đằng sau những con số. Hệ thống hỗ trợ gõ công thức chuẩn KaTeX, giúp việc trình bày lời giải mượt mà nhất.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  verification: {
    google: "5d7Cz41A_oXKr7hpYRMcOqkLDIUp4AckyJs_wBfDv58",
  },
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
        <AppProviders recaptchaSiteKey={recaptchaSiteKey}>{children}</AppProviders>
      </body>
    </html>
  );
}

