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
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// --- Helper Components ---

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
          ${
            active
              ? "bg-blue-600 text-white shadow-md"
              : "text-gray-600 hover:bg-gray-100"
          }
        `}
      >
        <Icon className={`w-5 h-5 flex-shrink-0 ${active ? "text-white" : "text-gray-500"}`} />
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
  // SAFEGUARD: Handle undefined/null name to prevent charAt crash
  const safeName = name || "User";
  const initial = safeName.charAt(0).toUpperCase();

  return (
    <div className="border-t border-gray-200 mt-auto pt-4 pb-4 px-2">
      <div
        className={`flex items-center ${isExpanded ? "justify-between" : "justify-center"}`}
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
            <h4 className="text-sm font-semibold text-gray-800 truncate">{safeName}</h4>
            <span className="text-xs text-gray-500 truncate capitalize">{role}</span>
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

// --- Main Layout ---

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const userJson = localStorage.getItem("sport_league_user");
    if (userJson) {
        try {
            setUser(JSON.parse(userJson));
        } catch (e) {
            console.error("Error parsing user json", e);
        }
    } else {
        // DEFAULT MOCK LOGIN for development
        // This matches the top scorer in your mock data
        setUser({ name: "Emiralp İlgen", role: "Player" });
    }
  }, []);

  const handleSignOut = () => {
    localStorage.removeItem("sport_league_user");
    router.push("/");
  };

  const allLinks = [
    // Shared / Admin Portal
    {
      text: "Main Portal",
      href: "/dashboard",
      icon: Home,
      roles: ["Administrator", "Coach", "Medical Staff"], 
    },
    // PLAYER SPECIFIC
    {
      text: "My Dashboard",
      href: "/dashboard/player-view",
      icon: LayoutDashboard,
      roles: ["Player"],
    },
    // referee SPECIFIC
     {
      text: "My Dashboard",
      href: "/dashboard/referee",
      icon: ClipboardList,
      roles: ["Referee"],
    },
    // SHARED STATS
    {
      text: "League Standings",
      href: "/dashboard/standings",
      icon: Trophy,
      roles: ["Administrator", "Coach", "Referee", "Player", "Medical Staff"],
    },
    {
      text: "League Stats",
      href: "/dashboard/players",
      icon: BarChart2,
      roles: ["Administrator", "Coach", "Referee", "Player", "Medical Staff"],
    },
    // ROLE SPECIFIC
    {
      text: "Manage Teams",
      href: "/dashboard/teams",
      icon: Users,
      roles: ["Administrator", "Coach"],
    },
    {
      text: "System Admin",
      href: "/dashboard/admin",
      icon: ShieldCheck,
      roles: ["Administrator"],
    },
  ];

  const sidebarLinks = user
    ? allLinks.filter((link) => link.roles.includes(user.role))
    : [];

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`
          flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ease-in-out sticky top-0 h-screen
          ${isSidebarExpanded ? "w-64" : "w-20"}
        `}
      >
        {/* Header */}
        <div className="flex items-center h-16 px-4 border-b border-gray-100">
          <div className={`flex items-center gap-2 ${isSidebarExpanded ? "opacity-100" : "opacity-0 w-0 overflow-hidden"}`}>
             <div className="bg-blue-600 p-1.5 rounded text-white">
                <Trophy className="w-5 h-5" />
             </div>
             <span className="font-bold text-lg text-slate-800 tracking-tight whitespace-nowrap">LeagueManager</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
            className={`ml-auto ${!isSidebarExpanded && "mx-auto"}`}
          >
            {isSidebarExpanded ? <ChevronLeft className="w-4 h-4"/> : <ChevronRight className="w-4 h-4"/>}
          </Button>
        </div>

        {/* Navigation */}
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

        {/* User Profile */}
        <SidebarProfile
          name={user?.name || "Guest"}
          role={user?.role || "Visitor"}
          isExpanded={isSidebarExpanded}
          onSignOut={handleSignOut}
        />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 sticky top-0 z-10">
           <h1 className="text-xl font-bold text-gray-800">
             {sidebarLinks.find(l => l.href === pathname)?.text || "Dashboard"}
           </h1>
           <div className="flex items-center gap-4">
               <Badge variant="outline" className="px-3 py-1 bg-slate-50">Season 2025/26</Badge>
           </div>
        </header>

        {/* Scrollable Page Content */}
        <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-7xl mx-auto">
                {children}
            </div>
        </div>
      </main>
    </div>
  );
}