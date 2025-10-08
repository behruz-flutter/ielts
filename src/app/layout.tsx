"use client";

import type { Metadata } from "next";
import "./globals.css";
import VisualEditsMessenger from "../visual-edits/VisualEditsMessenger";
import ErrorReporter from "@/components/ErrorReporter";
import Script from "next/script";
import Navbar from "@/components/navbar";
import { Toaster } from "@/components/ui/sonner";
import CustomAutumnProvider from "@/lib/autumn-provider";
import { usePathname } from "next/navigation";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isDashboard = pathname?.startsWith("/dashboard");

  return (
    <html lang="en">
      <head>
        <title>Examy - IELTS Mock Test & Preparation Platform</title>
        <meta name="description" content="Prepare for your IELTS exam with Examy. Take mock tests and get your scores within 60 seconds. Practice Listening, Reading, Writing, and Speaking sections." />
        <meta name="keywords" content="IELTS, IELTS test, IELTS preparation, mock test, IELTS practice, online IELTS" />
      </head>
      <body className="antialiased">
        <ErrorReporter />
        <Script
          src="https://slelguoygbfzlpylpxfs.supabase.co/storage/v1/object/public/scripts//route-messenger.js"
          strategy="afterInteractive"
          data-target-origin="*"
          data-message-type="ROUTE_CHANGE"
          data-include-search-params="true"
          data-only-in-iframe="true"
          data-debug="true"
          data-custom-data='{"appName": "YourApp", "version": "1.0.0", "greeting": "hi"}'
        />
        <CustomAutumnProvider>
          {!isDashboard && <Navbar />}
          <main className={isDashboard ? "" : "pt-16"}>{children}</main>
          <Toaster richColors position="top-right" />
        </CustomAutumnProvider>
        <VisualEditsMessenger />
      </body>
    </html>
  );
}