"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Home,
  Users,
  Trophy,
  ShieldCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User,
  Shield,
  ClipboardList,
  BarChart2,
  LayoutDashboard,
  Calendar,
  ShoppingCart,
  Dumbbell,
  Briefcase,
  Heart,
  CheckCircle,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { adminApi } from "@/lib/api-helpers";

type UserRole = "player" | "coach" | "referee" | "admin" | "medical_staff";


interface SidebarItemProps {
  icon: React.ElementType;
  text: string;
  href: string;
  active?: boolean;
  isExpanded: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({
  icon: Icon,
  text,
  href,
  active,
  isExpanded,
}) => {
  return (
    <Link href={href} className="no-underline block">
      <div
        className={`
          flex items-center p-3 my-1
          rounded-lg cursor-pointer
          transition-colors duration-200
          ${active
            ? "bg-blue-600 text-white shadow-md"
            : "text-gray-600 hover:bg-gray-100"
          }
        `}
      >
        <Icon
          className={`w-5 h-5 flex-shrink-0 ${active ? "text-white" : "text-gray-500"
            }`}
        />
        <span
          className={`
            overflow-hidden transition-all duration-300 whitespace-nowrap font-medium text-sm
            ${isExpanded ? "ml-4 w-auto opacity-100" : "ml-0 w-0 opacity-0"}
          `}
        >
          {text}
        </span>
      </div>
    </Link>
  );
};

interface SidebarProfileProps {
  name: string;
  role: string; // display label
  userId?: string;
  isExpanded: boolean;
  onSignOut: () => void;
}

const SidebarProfile: React.FC<SidebarProfileProps> = ({
  name,
  role,
  userId,
  isExpanded,
  onSignOut,
}) => {
  const safeName = name || "User";
  const initial = safeName.charAt(0).toUpperCase();

  return (
    <div className="border-t border-gray-200 mt-auto pt-4 pb-4 px-2">
      <div
        className={`flex items-center ${isExpanded ? "justify-between" : "justify-center"
          }`}
      >
        <div className="flex items-center overflow-hidden">
          <div className="flex-shrink-0 w-9 h-9 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center font-bold">
            {initial}
          </div>
          <div
            className={`
              flex flex-col ml-3 transition-all duration-300
              ${isExpanded ? "w-32 opacity-100" : "w-0 opacity-0"}
            `}
          >
            <h4 className="text-sm font-semibold text-gray-800 truncate">
              {safeName}
            </h4>
            <span className="text-xs text-gray-500 truncate">{role}</span>
            {userId && (
              <span className="text-[11px] text-gray-400 truncate">
                ID: {userId}
              </span>
            )}
          </div>
        </div>

        {isExpanded && (
          <Button
            onClick={onSignOut}
            variant="ghost"
            size="icon"
            className="text-gray-400 hover:text-red-500 hover:bg-red-50"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<{ name: string; role: UserRole; id?: string } | null>(
    null
  );
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const userJson = localStorage.getItem("sport_league_user");
    if (userJson) {
      try {
        const parsed = JSON.parse(userJson) as { name?: string; role?: string; id?: string; user_id?: string };

        const rawRole = (parsed.role || "").toString().toLowerCase();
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
            normalizedRole = "player";
        }

        setUser({
          name: parsed.name || "User",
          role: normalizedRole,
          id: parsed.id || parsed.user_id,
        });
        setIsLoading(false);
      } catch (e) {
        console.error("Error parsing user json", e);
        localStorage.removeItem("sport_league_user");
        router.push("/login");
      }
    } else {
      // No user found - redirect to login
      router.push("/login");
    }
  }, [router]);

  // Role-based route protection - redirect to appropriate dashboard if accessing unauthorized page
  useEffect(() => {
    if (!user || isLoading) return;

    const roleRouteMap: Record<UserRole, string[]> = {
      admin: ["/dashboard/admin", "/dashboard/admin/matches", "/dashboard/admin/match-stats", "/dashboard/admin/player-stats", "/dashboard/admin/standings"],
      coach: ["/dashboard/coach", "/dashboard/coach/squad", "/dashboard/coach/matches", "/dashboard/coach/transfer-market", "/dashboard/coach/training", "/dashboard/coach/injury-clearance", "/dashboard/standings"],
      player: ["/dashboard/player", "/dashboard/player/statistics", "/dashboard/player/trainings", "/dashboard/player/matches", "/dashboard/player/transfer-offers", "/dashboard/standings"],
      referee: ["/dashboard/referee", "/dashboard/standings"],
      medical_staff: ["/dashboard/medical-staff", "/dashboard/medical-staff/injuries", "/dashboard/medical-staff/clearance-requests", "/dashboard/medical-staff/add-injury", "/dashboard/standings"],
    };

    const roleDashboardMap: Record<UserRole, string> = {
      admin: "/dashboard/admin",
      coach: "/dashboard/coach",
      player: "/dashboard/player",
      referee: "/dashboard/referee",
      medical_staff: "/dashboard/medical-staff",
    };

    const allowedRoutes = roleRouteMap[user.role] || [];
    const isAllowed = allowedRoutes.some(route => pathname === route || pathname.startsWith(route + "/"));

    // Also allow the base dashboard page
    if (pathname === "/dashboard") return;

    if (!isAllowed) {
      router.push(roleDashboardMap[user.role]);
    }
  }, [user, isLoading, pathname, router]);


  const handleSignOut = () => {
    localStorage.removeItem("sport_league_user");
    router.push("/");
  };

  const roleLabelMap: Record<UserRole, string> = {
    player: "Player",
    coach: "Coach",
    referee: "Referee",
    admin: "Administrator",
    medical_staff: "Medical Staff",
  };

  const allLinks: {
    text: string;
    href: string;
    icon: React.ElementType;
    roles: UserRole[];
  }[] = [
      // Admin Links
      {
        text: "Admin Dashboard",
        href: "/dashboard/admin",
        icon: ShieldCheck,
        roles: ["admin"],
      },
      {
        text: "Current Matches & Fixtures",
        href: "/dashboard/admin/matches",
        icon: Calendar,
        roles: ["admin"],
      },
      {
        text: "Match Statistics",
        href: "/dashboard/admin/match-stats",
        icon: BarChart2,
        roles: ["admin"],
      },
      {
        text: "Player Statistics",
        href: "/dashboard/admin/player-stats",
        icon: Users,
        roles: ["admin"],
      },
      {
        text: "League Standings",
        href: "/dashboard/admin/standings",
        icon: Trophy,
        roles: ["admin"],
      },
      // Coach Links
      {
        text: "Coach Dashboard",
        href: "/dashboard/coach",
        icon: ClipboardList,
        roles: ["coach"],
      },
      {
        text: "My Squad",
        href: "/dashboard/coach/squad",
        icon: Users,
        roles: ["coach"],
      },
      {
        text: "Matches",
        href: "/dashboard/coach/matches",
        icon: Calendar,
        roles: ["coach"],
      },
      {
        text: "Transfer Market",
        href: "/dashboard/coach/transfer-market",
        icon: ShoppingCart,
        roles: ["coach"],
      },
      {
        text: "Training",
        href: "/dashboard/coach/training",
        icon: Dumbbell,
        roles: ["coach"],
      },
      {
        text: "Injury Clearance",
        href: "/dashboard/coach/injury-clearance",
        icon: Briefcase,
        roles: ["coach"],
      },
      // Player Links
      {
        text: "Player Dashboard",
        href: "/dashboard/player",
        icon: LayoutDashboard,
        roles: ["player"],
      },
      {
        text: "Statistics",
        href: "/dashboard/player/statistics",
        icon: BarChart2,
        roles: ["player"],
      },
      {
        text: "Trainings",
        href: "/dashboard/player/trainings",
        icon: ClipboardList,
        roles: ["player"],
      },
      {
        text: "Matches",
        href: "/dashboard/player/matches",
        icon: Calendar,
        roles: ["player"],
      },
      {
        text: "Transfer Offers",
        href: "/dashboard/player/transfer-offers",
        icon: Users,
        roles: ["player"],
      },
      // Medical Staff Links
      {
        text: "Medical Dashboard",
        href: "/dashboard/medical-staff",
        icon: User,
        roles: ["medical_staff"],
      },
      {
        text: "Injuries",
        href: "/dashboard/medical-staff/injuries",
        icon: Heart,
        roles: ["medical_staff"],
      },
      {
        text: "Clearance Requests",
        href: "/dashboard/medical-staff/clearance-requests",
        icon: CheckCircle,
        roles: ["medical_staff"],
      },
      {
        text: "Add Injury",
        href: "/dashboard/medical-staff/add-injury",
        icon: Plus,
        roles: ["medical_staff"],
      },
      // Referee Links
      {
        text: "Referee Dashboard",
        href: "/dashboard/referee",
        icon: Shield,
        roles: ["referee"],
      },
      // Common Links
      {
        text: "League Standings",
        href: "/dashboard/standings",
        icon: Trophy,
        roles: ["coach", "referee", "player", "medical_staff"],
      },
    ];

  const sidebarLinks = user
    ? allLinks.filter((link) => link.roles.includes(user.role))
    : [];

  const displayRole =
    user && roleLabelMap[user.role as UserRole]
      ? roleLabelMap[user.role as UserRole]
      : "Visitor";

  // Show loading state while checking authentication
  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`
          flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ease-in-out sticky top-0 h-screen
          ${isSidebarExpanded ? "w-64" : "w-20"}
        `}
      >
        <div className="flex items-center h-16 px-4 border-b border-gray-100">
          <div
            className={`flex items-center gap-2 ${isSidebarExpanded ? "opacity-100" : "opacity-0 w-0 overflow-hidden"
              }`}
          >
            <div className="bg-blue-600 p-1.5 rounded text-white">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg text-slate-800 tracking-tight whitespace-nowrap">
              League Manager
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className={`ml-auto ${!isSidebarExpanded && "mx-auto"}`}
          >
            {isSidebarExpanded ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1">
          {sidebarLinks.map((link) => (
            <SidebarItem
              key={link.text}
              href={link.href}
              icon={link.icon}
              text={link.text}
              isExpanded={isSidebarExpanded}
              active={pathname === link.href}
            />
          ))}
        </nav>

        <SidebarProfile
          name={user?.name || "Guest"}
          role={displayRole}
          userId={user?.id}
          isExpanded={isSidebarExpanded}
          onSignOut={handleSignOut}
        />
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 sticky top-0 z-10">
          <h1 className="text-xl font-bold text-gray-800">
            {sidebarLinks.find((l) => l.href === pathname)?.text || "Dashboard"}
          </h1>

        </header>

        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </div>
      </main>
    </div>
  );
}
