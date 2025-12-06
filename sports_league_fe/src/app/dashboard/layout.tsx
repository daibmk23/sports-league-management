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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// --- Re-usable Sidebar Components ---

// SidebarItem Component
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
    <Link href={href} className="no-underline">
      <div
        className={`
          flex items-center p-3 my-1
          rounded-lg cursor-pointer
          transition-colors
          ${
            active
              ? "bg-gradient-to-l from-blue-600 to-blue-500 text-white shadow-lg"
              : "text-gray-600 hover:bg-gray-100"
          }
        `}
      >
        <Icon className="w-6 h-6 flex-shrink-0" />
        <span
          className={`
            overflow-hidden transition-all whitespace-nowrap
            ${isExpanded ? "ml-4 w-auto opacity-100" : "ml-0 w-0 opacity-0"}
          `}
        >
          {text}
        </span>
      </div>
    </Link>
  );
};

// SidebarProfile Component
interface SidebarProfileProps {
  name: string;
  role: string;
  isExpanded: boolean;
  onSignOut: () => void;
}

const SidebarProfile: React.FC<SidebarProfileProps> = ({
  name,
  role,
  isExpanded,
  onSignOut,
}) => {
  const getRoleIcon = (role: string) => {
    if (role.toLowerCase().includes("admin")) return ShieldCheck;
    if (role.toLowerCase().includes("coach")) return Users;
    if (role.toLowerCase().includes("referee")) return Shield;
    return User;
  };
  const Icon = getRoleIcon(role);

  return (
    <div className="border-t border-gray-200 mt-4">
      <div
        className={`
          flex items-center p-3 mt-4
          ${isExpanded ? "justify-between" : "justify-center"}
        `}
      >
        <div className={`flex items-center ${isExpanded ? "" : "w-10 h-10"}`}>
          <div className="flex-shrink-0 w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
          <div
            className={`
              overflow-hidden transition-all
              ${isExpanded ? "ml-3 w-auto opacity-100" : "ml-0 w-0 opacity-0"}
            `}
          >
            <h4 className="text-sm font-semibold text-gray-800 whitespace-nowrap">
              {name}
            </h4>
            <span className="text-xs text-gray-500 capitalize">{role}</span>
          </div>
        </div>
        <Button
          onClick={onSignOut}
          variant="ghost"
          size="icon"
          className={`text-gray-500 hover:bg-gray-100 ${
            isExpanded ? "opacity-100" : "opacity-0 w-0"
          } transition-all`}
        >
          <LogOut className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
};

// --- Main Layout Component ---

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // This is the "Gatekeeper" logic.
    const userJson = localStorage.getItem("sport_league_user");
    if (!userJson) {
      router.push("/"); // Redirect to login if no user
    } else {
      try {
        const userData = JSON.parse(userJson);
        setUser({ name: userData.username, role: userData.role });
      } catch (error) {
        localStorage.removeItem("sport_league_user");
        router.push("/");
      }
      setLoading(false);
    }
  }, [router]);

  const handleSignOut = () => {
    localStorage.removeItem("sport_league_user");
    router.push("/");
  };

  // Define links for all roles
  const allLinks = [
    {
      text: "Dashboard",
      href: "/dashboard",
      icon: Home,
      roles: ["Administrator", "Coach", "Referee", "Player", "Medical Staff"],
    },
    {
      text: "League Standings",
      href: "/dashboard/standings",
      icon: Trophy,
      roles: ["Administrator", "Coach", "Referee", "Player", "Medical Staff"],
    },
    {
      text: "Players Stats",
      href: "/dashboard/players",
      icon: BarChart2,
      roles: ["Administrator", "Coach", "Referee", "Player", "Medical Staff"],
    },
    {
      text: "Log Match Result",
      href: "/dashboard/matches",
      icon: ClipboardList,
      roles: ["Referee"],
    },
    {
      text: "Player Incidents",
      href: "/dashboard/incidents",
      icon: ClipboardList,
      roles: ["Referee"],
    },
    {
      text: "Manage Teams",
      href: "/dashboard/teams",
      icon: Users,
      roles: ["Administrator", "Coach", "Medical Staff"],
    },
    {
      text: "Manage Users",
      href: "/dashboard/users",
      icon: ShieldCheck,
      roles: ["Administrator"],
    },
    {
      text: "Unlock Results",
      href: "/dashboard/admin/unlock",
      icon: ShieldCheck,
      roles: ["Administrator"],
    },
  ];

  // Filter links based on the current user's role
  const sidebarLinks = user
    ? allLinks.filter((link) => link.roles.includes(user.role))
    : [];

  if (loading) {
    // You can replace this with a proper loading spinner
    return (
      <div className="flex h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  // Render the actual layout
  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* --- Sidebar --- */}
      <aside
        className={`
          flex flex-col bg-white shadow-xl transition-all
          ${isSidebarExpanded ? "w-64" : "w-20"}
        `}
      >
        {/* Header and Toggle */}
        <div className="flex items-center justify-between p-4 border-b">
          <div
            className={`
              flex items-center gap-3 overflow-hidden transition-all
              ${isSidebarExpanded ? "w-auto opacity-100" : "w-0 opacity-0"}
            `}
          >
            <div className="p-2 bg-blue-600 text-white rounded-lg">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-gray-800 whitespace-nowrap">
              League Manager
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className="text-gray-600"
          >
            {isSidebarExpanded ? (
              <ChevronLeft className="w-6 h-6" />
            ) : (
              <ChevronRight className="w-6 h-6" />
            )}
          </Button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4">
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

        {/* User Profile / Sign Out */}
        <SidebarProfile
          name={user?.name || "Guest"}
          role={user?.role || "Unknown"}
          isExpanded={isSidebarExpanded}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* --- Main Content Area --- */}
      <main className="flex-1">
        {/* Simple Header */}
        <header className="flex items-center justify-between h-16 px-8 bg-white border-b">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">
              {/* Find the active link text */}
              {sidebarLinks.find((l) => l.href === pathname)?.text ||
                "Dashboard"}
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="text-gray-600">
              <Bell className="w-5 h-5" />
            </Button>
            <Badge variant="secondary" className="capitalize">
              {user?.role} View
            </Badge>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}