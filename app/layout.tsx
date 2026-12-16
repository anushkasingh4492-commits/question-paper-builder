import "./globals.css";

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
        {children}
      </body>
    </html>
  );
}