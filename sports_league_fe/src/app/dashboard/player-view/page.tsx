"use client";

import React, { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Activity, 
  MapPin, 
  Clock, 
  CalendarCheck2, 
  CheckCircle2, 
  XCircle, 
  ArrowRightLeft,
  Timer
} from "lucide-react";
import { MOCK_PLAYER_STATS, MOCK_MATCHES } from "@/lib/mock-data";

// --- MAPPING CONFIGURATION ---
// Keys: The 'name' from MOCK_USERS (Login ID)
// Values: The 'name' from MOCK_PLAYER_STATS (Display Name)
const USER_TO_PLAYER_MAP: Record<string, string> = {
    "player_baris": "Barış Pamuksuz",
    "player_ykemal": "Y. Kemal",
    "player_oveli": "O. Veli",
    "player_rnuri": "R. Nuri",
    "player_pbil": "P. Bil",
    "emiralp ilgen": "Emiralp İlgen", // Case insensitive handling below helps
    "Emiralp İlgen": "Emiralp İlgen"
};

export default function PlayerPersonalDashboard() {
  const [currentUser, setCurrentUser] = useState<{name: string, team: string} | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userJson = localStorage.getItem("sport_league_user");
    if (userJson) {
        try {
            setCurrentUser(JSON.parse(userJson));
        } catch (e) {
            console.error(e);
        }
    }
    setLoading(false);
  }, []);

  // Logic to find the real stats based on login name
  const loginName = currentUser?.name || "";
  const realName = USER_TO_PLAYER_MAP[loginName] || loginName;

  // Search case-insensitive
  const myStats = MOCK_PLAYER_STATS.find(p => 
    p.name.toLowerCase() === realName.toLowerCase()
  );

  const teamName = currentUser?.team || myStats?.team || "Unknown Team";
  const nextMatch = MOCK_MATCHES.find(m => 
    (m.teamHome.name === teamName || m.teamAway.name === teamName) && m.status === "Pending"
  );

  const [sessions, setSessions] = useState([
    { id: 1, type: "Team Training", date: "Tue, Dec 10", time: "18:00", duration: "90 min", location: "Training Pitch A", status: "pending" },
  ]);

  const handleRSVP = (id: number, status: string) => {
    setSessions((prev) => prev.map((s) => s.id === id ? { ...s, status } : s));
  };

  if (loading) return <div className="p-10">Loading...</div>;

  if (!myStats) {
      return (
        <div className="flex flex-col items-center justify-center h-[50vh] text-center p-8">
            <XCircle className="w-16 h-16 text-red-400 mb-4" />
            <h2 className="text-2xl font-bold text-gray-800">Stats Not Found</h2>
            <div className="bg-gray-100 p-4 rounded-lg mt-4 text-left text-sm space-y-2">
                <p><strong>Login ID:</strong> {loginName}</p>
                <p><strong>Mapped Name:</strong> {realName}</p>
                <p><strong>Status:</strong> No matching player found in MOCK_PLAYER_STATS.</p>
            </div>
            <Button className="mt-6" onClick={() => window.location.href = '/'}>Back to Login</Button>
        </div>
      );
  }

  return (
    <div className="space-y-8">
      {/* 1. HERO SECTION */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-center gap-6">
         <div>
            <h2 className="text-3xl font-bold">Welcome, {myStats.name}</h2>
            <p className="text-blue-100 mt-1">{myStats.team}</p>
         </div>
         <div className="bg-white/10 backdrop-blur-sm p-4 rounded-xl border border-white/20 min-w-[250px]">
            <p className="text-xs text-blue-200 uppercase tracking-wider font-semibold mb-2">Next Match</p>
            {nextMatch ? (
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white text-blue-600 rounded-full flex items-center justify-center font-bold">VS</div>
                    <div>
                        <p className="font-bold text-lg">
                            {nextMatch.teamHome.name === teamName ? nextMatch.teamAway.name : nextMatch.teamHome.name}
                        </p>
                        <p className="text-sm text-blue-100">{nextMatch.date}</p>
                    </div>
                </div>
            ) : <p className="text-sm">No upcoming matches</p>}
         </div>
      </div>

      {/* 2. STATS CARDS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
            <CardContent className="pt-6">
                <div className="flex justify-between mb-2">
                    <p className="text-sm font-medium text-muted-foreground">Goals</p>
                    <Activity className="h-4 w-4 text-green-500" />
                </div>
                <div className="text-2xl font-bold">{myStats.goals}</div>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="pt-6">
                <div className="flex justify-between mb-2">
                    <p className="text-sm font-medium text-muted-foreground">Assists</p>
                    <Activity className="h-4 w-4 text-blue-500" />
                </div>
                <div className="text-2xl font-bold">{myStats.assists}</div>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="pt-6">
                <div className="flex justify-between mb-2">
                    <p className="text-sm font-medium text-muted-foreground">Matches</p>
                    <Activity className="h-4 w-4 text-orange-500" />
                </div>
                <div className="text-2xl font-bold">{myStats.appearances}</div>
            </CardContent>
        </Card>
        <Card>
            <CardContent className="pt-6">
                <div className="flex justify-between mb-2">
                    <p className="text-sm font-medium text-muted-foreground">Minutes</p>
                    <Timer className="h-4 w-4 text-gray-500" />
                </div>
                <div className="text-2xl font-bold">{myStats.minutes}'</div>
            </CardContent>
        </Card>
      </div>

      {/* 3. SCHEDULE */}
      <Card>
          <CardHeader>
              <CardTitle className="flex items-center gap-2">
                  <CalendarCheck2 className="w-5 h-5 text-indigo-600"/> 
                  Training Schedule
              </CardTitle>
          </CardHeader>
          <CardContent>
              <div className="space-y-4">
                  {sessions.map((session) => (
                      <div key={session.id} className="flex justify-between p-4 border rounded-lg items-center">
                          <div>
                              <h4 className="font-semibold">{session.type}</h4>
                              <p className="text-sm text-gray-500">{session.date} • {session.time}</p>
                          </div>
                          <div className="flex gap-2">
                              {session.status !== 'declined' && (
                                  <Button 
                                      size="sm" 
                                      variant={session.status === 'confirmed' ? "default" : "outline"}
                                      className={session.status === 'confirmed' ? "bg-green-600" : ""}
                                      onClick={() => handleRSVP(session.id, 'confirmed')}
                                  >
                                      {session.status === 'confirmed' ? "Confirmed" : "Confirm Attendance"}
                                  </Button>
                              )}
                              {session.status !== 'confirmed' && (
                                  <Button 
                                      size="sm" 
                                      variant={session.status === 'declined' ? "default" : "outline"}
                                      className={session.status === 'declined' ? "bg-red-600" : ""}
                                      onClick={() => handleRSVP(session.id, 'declined')}
                                  >
                                      {session.status === 'declined' ? "Declined" : "Decline Attendance"}
                                  </Button>
                              )}
                          </div>
                      </div>
                  ))}
              </div>
          </CardContent>
      </Card>
    </div>
  );
}