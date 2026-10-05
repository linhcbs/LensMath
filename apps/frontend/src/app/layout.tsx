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
  title: "LensMath — Toán học & Nghệ thuật",
  description:
    "Cộng đồng trực tuyến kết hợp diễn đàn hỏi-đáp và blog chia sẻ kiến thức toán học cùng nghệ thuật thị giác.",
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

