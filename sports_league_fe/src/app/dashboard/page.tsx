"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

type UserRole =
  | "player"
  | "coach"
  | "referee"
  | "admin"
  | "medical_staff";

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    const userJson = localStorage.getItem("sport_league_user");

    if (!userJson) {
      router.replace("/");
      return;
    }

    try {
      const user = JSON.parse(userJson) as { role?: string };

      // support both old ("Admin", "Medical Staff") and new ("admin", "medical_staff") values
      const rawRole = (user.role || "").toString().toLowerCase();

      let normalizedRole: UserRole = "player";
      switch (rawRole) {
        case "player":
          normalizedRole = "player";
          break;
        case "admin":
        case "administrator":
          normalizedRole = "admin";
          break;
        case "coach":
          normalizedRole = "coach";
          break;
        case "referee":
          normalizedRole = "referee";
          break;
        case "medical staff":
        case "medical_staff":
          normalizedRole = "medical_staff";
          break;
        default:
          console.error("Unknown role in storage:", user.role);
          localStorage.removeItem("sport_league_user");
          router.replace("/");
          return;
      }

      // redirect based on normalizedRole
      switch (normalizedRole) {
        case "player":
          router.replace("/dashboard/player-view");
          break;
        case "admin":
          router.replace("/dashboard/admin");
          break;
        case "coach":
          router.replace("/dashboard/coach");
          break;
        case "referee":
          router.replace("/dashboard/referee");
          break;
        case "medical_staff":
          router.replace("/dashboard/medical-staff");
          break;
      }
    } catch (error) {
      console.error("Error parsing user data:", error);
      localStorage.removeItem("sport_league_user");
      router.replace("/");
    }
  }, [router]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-gray-50">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-sm text-gray-500">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}
