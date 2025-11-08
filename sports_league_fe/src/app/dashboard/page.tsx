"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Users,
  Trophy,
  ClipboardList,
  HeartPulse,
  Flag,
} from 'lucide-react';

type User = {
  id: string;
  username: string;
  role: 'Player' | 'Coach' | 'Referee' | 'Administrator';
};

function Dashboard({
  user,
  onLogout,
}: {
  user: User;
  onLogout: () => void;
}) {
  return (
    <div className="flex min-h-screen bg-slate-100">
      {/* Sidebar */}
      <nav className="w-64 bg-white p-6 shadow-lg flex flex-col">
        <div className="flex items-center gap-3 mb-8">
           <div className="h-20 w-20 rounded-full overflow-hidden">
             <Image src="/logo.jpg" alt="" width={100} height={100} className="object-cover" />
           </div>
           <span className="font-semibold text-lg"> Sports League Manager</span>
        </div>

        <div className="space-y-2">
           <Button variant="secondary" className="w-full justify-start gap-2">
              <LayoutDashboard className="h-5 w-5" />
              Dashboard
           </Button>
           
           {/* Administrator*/}
           {user.role === 'Administrator' && (
             <>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <Users /> User Management
               </Button>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <Trophy /> League Standings
               </Button>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <ClipboardList /> Generate Reports
               </Button>
             </>
           )}

           {/* Coach */}
           {user.role === 'Coach' && (
             <>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <Users /> My Team Roster
               </Button>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <HeartPulse /> Player Injuries
               </Button>
                <Button variant="outline" className="w-full justify-start gap-2">
                  <ClipboardList /> Schedule Training
               </Button>
             </>
           )}

           {/* Player */}
           {user.role === 'Player' && (
             <>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <ClipboardList /> Match History
               </Button>
                <Button variant="outline" className="w-full justify-start gap-2">
                  <Trophy /> My Statistics
               </Button>
             </>
           )}

           {/* Referee */}
           {user.role === 'Referee' && (
             <>
               <Button variant="outline" className="w-full justify-start gap-2">
                  <ClipboardList /> Log Match Results
               </Button>
                <Button variant="outline" className="w-full justify-start gap-2">
                  <Flag /> Card Statistics
               </Button>
             </>
           )}
        </div>

        <div className="mt-auto">
           <Button variant="outline" onClick={onLogout} className="w-full justify-start gap-2">
             <LogOut className="h-5 w-5" />
             Log Out
           </Button>
        </div>
      </nav>

      {/* main content*/}
      <main className="flex-1 p-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-600">
            Welcome back, <span className="font-semibold">{user.username}</span>!
          </p>
          <p className="text-sm text-slate-500">
            Your role: <span className="font-medium text-slate-700">{user.role}</span>
          </p>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>
              This is a placeholder for your main dashboard content.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>
              Based on your role (`{user.role}`), you would see different components here.
            </p>
            {/* we can add role-specific widgets here */}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

// --- Main Page Component (Auth Wrapper) ---
// This is the default export for src/app/dashboard/page.tsx
// It acts as a "protector" for the dashboard.
export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is "logged in" by reading from localStorage
    const userJson = localStorage.getItem('sport_league_user');
    
    if (!userJson) {
      // If no user, redirect to the LOGIN page (which is now '/')
      window.location.href = '/';
    } else {
      // If user exists, parse it and set state
      setCurrentUser(JSON.parse(userJson));
      setIsLoading(false);
    }
  }, []); // Empty dependency array means this runs once on mount

  const handleLogout = () => {
    // Clear localStorage and redirect to login
    localStorage.removeItem('sport_league_user');
    setCurrentUser(null);
    window.location.href = '/';
  };

  // While checking auth, show a loading screen
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p>Loading...</p>
      </div>
    );
  }

  // If auth check is done and user exists, show the dashboard
  if (currentUser) {
    return <Dashboard user={currentUser} onLogout={handleLogout} />;
  }

  // If auth check is done and no user (e.g., during redirect), show nothing
  return null;
}