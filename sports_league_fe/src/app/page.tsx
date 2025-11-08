import type { Metadata } from "next";
import LoginPage from "./login/page";
// import { Inter } from "next/font/google"; // Removed to resolve build error
// import "./globals.css"; // Removed to resolve build error

// const inter = Inter({ subsets: ["latin"] }); // Removed font logic

export const metadata: Metadata = {
  title: "Sports League Management",
  description: "CS3S53 Database Project",
  icons: "public/logo.jpg",
};

export default function RootLayout() {
  return (
    <LoginPage />
  );
}