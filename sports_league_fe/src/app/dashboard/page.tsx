"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    // 1. Get user from storage
    const userJson = localStorage.getItem("sport_league_user");
    
    if (!userJson) {
      // No user? Go back to login
      router.replace("/");
      return;
    }

    try {
      const user = JSON.parse(userJson);
      
      // 2. Redirect based on Role
      switch (user.role) {
        case "Player":
          router.replace("/dashboard/player-view");
          break;
        case "Administrator":
          router.replace("/dashboard/admin");
          break;
        case "Coach":
          router.replace("/dashboard/coach");
          break;
        case "Referee":
          router.replace("/dashboard/referee");
          break;
        case "Medical Staff":
          router.replace("/dashboard/medical-staff");
          break;
        default:
          // Fallback if role is unknown
          console.error("Unknown role:", user.role);
          router.replace("/");
      }
    } catch (error) {
      console.error("Error parsing user data:", error);
      localStorage.removeItem("sport_league_user");
      router.replace("/");
    }
  }, [router]);

  // Show a loading spinner while redirecting
  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm text-gray-500">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}