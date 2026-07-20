import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jira KPI Dashboard",
  description: "Operational KPI monitoring for Svenheim Jira projects",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
