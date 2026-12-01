import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.onlinekaryana.store"),
  title: { default: "Online Karyana", template: "%s · Online Karyana" },
  description: "Order your monthly groceries online. Delivered to your door.",
  applicationName: "Online Karyana",
  appleWebApp: { capable: true, title: "Online Karyana", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#2f8a4c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
