import "./globals.css";

import { ToastProvider } from "@/components/ui/toast";
import { Metadata } from "next";

export const metadata = {
  title: "Paper Setter | Paper Tree Educational Studio",
  description: "Create, manage and print board-pattern assessment papers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}