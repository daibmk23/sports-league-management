import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sports League Management",
  description: "CS3S53 Database Project",
  icons: "public/logo.jpg",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        suppressHydrationWarning
        className="antialiased"
      >
        {children}
      </body>
    </html>
  );
}
