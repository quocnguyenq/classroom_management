import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter } from "next/font/google";
import { NavigationLoader } from "@/components/navigation-loader";
import "./globals.css";

const sans = Inter({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: { default: "AUREVIA Academy", template: "%s · AUREVIA Academy" },
  description: "Learn beyond borders.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className={`${sans.variable} font-sans antialiased`}>
        <a href="#noi-dung" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-white focus:px-3 focus:py-2">
          Đi tới nội dung
        </a>
        <Suspense fallback={null}>
          <NavigationLoader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
