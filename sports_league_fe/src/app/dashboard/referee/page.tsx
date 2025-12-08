"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  CircleGauge, 
  Files, 
  RectangleVertical, 
  AlertTriangle, 
  CalendarClock, 
  MapPin,
  ChevronRight
} from "lucide-react";
import { Match } from "@/lib/mock-data";
import WeeklyCalendar from "@/components/dashboard/weekly-calendar";
import {
  LEAGUE_DATE_KEY,
  loadLeagueDate,
  statusLabelFrom,
  statusCodeFrom,
} from "@/lib/match-utils";
import api from "@/lib/api";

export default function RefereeDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{name: string} | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagueDate, setLeagueDate] = useState<Date>(() => loadLeagueDate());
  const [selectedDate, setSelectedDate] = useState<Date>(() => loadLeagueDate());
  const [error, setError] = useState<string | null>(null);

  // 1. Simulate getting logged-in Referee
  useEffect(() => {
    const userJson = localStorage.getItem("sport_league_user");
    if (userJson) {
        try { setCurrentUser(JSON.parse(userJson)); } catch(e) {}
    } else {
        setCurrentUser({ name: "Referee Sena" }); // Default mock
    }
  }, []);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/referee/matches/");
        if (res.data?.matches) {
          const mapped = res.data.matches.map((m: any) => ({
            id: m.match_id,
            round: m.week,
            date: m.match_date,
            league: m.leagueID,
            status: m.status || "Pending",
            status_code: statusCodeFrom(m.status),
            teamHome: { name: m.host_team },
            teamAway: { name: m.away_team },
            refereeId: m.referee_id || m.refereeId,
            score: `${m.host_team_score ?? 0} - ${m.away_team_score ?? 0}`,
            kickoffTime: m.kickoff_time,
            location: m.venue,
          }));
          setMatches(mapped);
        }
      } catch (err: any) {
        setError("Failed to load assignments from backend.");
      }
    };
    fetchMatches();
  }, []);

  // 2. Filters State
  const [selectedLeague, setSelectedLeague] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // 3. Data Processing
  // Extract Unique Filter Options
  const leagues = useMemo(() => ["all", ...Array.from(new Set(matches.map(m => m.league ?? "").filter(Boolean)))], [matches]);
  const statuses = useMemo(
    () => ["all", ...Array.from(new Set(matches.map((m) => statusLabelFrom(m.status_code, m.status))))],
    [matches]
  );

  // Filter Logic
  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      const label = statusLabelFrom(m.status_code, m.status);
      if (selectedStatus !== "all" && label !== selectedStatus) return false;
      if (selectedLeague !== "all" && m.league !== selectedLeague) return false;
      return true;
    });
  }, [selectedStatus, selectedLeague, matches]);

  // Find "Next Match" (First Pending match)
  const nextMatch = useMemo(() => {
      return matches.find((m) => {
        const code = m.status_code ?? statusCodeFrom(m.status);
        return code === 0 || code === 1;
      });
  }, [matches]);

  // Calculate Mock Stats (In real app, fetch these from backend)
  const stats = {
      matchesOfficiated: matches.length,
      pendingReports: filteredMatches.filter((m) => {
        const code = m.status_code ?? statusCodeFrom(m.status);
        return code === 0 || code === 1 || code === 2;
      }).length,
      yellowCardsGiven: 23,
      redCardsGiven: 2
  };

  const refereeId = (currentUser as any)?.id || (currentUser as any)?.user_id;

  const handleRecord = (matchId: string) => {
    router.push(`/dashboard/referee/match?matchId=${matchId}`);
  };

  return (
    <div className="space-y-8">
      
      {/* 1. HERO SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Welcome Card */}
        <div className="md:col-span-2 bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-8 text-white shadow-lg flex flex-col justify-between">
            <div>
                <div className="flex items-center gap-3 mb-2">
                    <div className="bg-yellow-500 p-2 rounded-lg text-slate-900">
                        <CircleGauge className="w-6 h-6" />
                    </div>
                    <span className="text-yellow-400 font-bold tracking-wider text-sm uppercase">Official Referee</span>
                </div>
                <h1 className="text-3xl font-bold">Hello, {currentUser?.name || "Official"}</h1>
                <p className="text-slate-400 mt-2 max-w-lg">
                    You have <span className="text-white font-bold">{stats.pendingReports} matches</span> assigned that require attention. 
                    Ensure all match reports are finalized 24 hours post-match.
                </p>
            </div>
            <div className="mt-8 flex gap-3">
                <Button onClick={() => document.getElementById('workboard')?.scrollIntoView({ behavior: 'smooth' })} className="bg-white text-slate-900 hover:bg-slate-200">
                    View Assignments
                </Button>
            </div>
        </div>

        {/* Next Match Card */}
        <Card className="border-l-4 border-l-yellow-500 shadow-md">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <CalendarClock className="w-4 h-4" /> Next Assignment
                </CardTitle>
            </CardHeader>
            <CardContent>
                {nextMatch ? (
                    <div className="space-y-4">
                        <div>
                            <div className="text-xl font-bold text-slate-800">{nextMatch.teamHome.name}</div>
                            <div className="text-sm text-muted-foreground">vs</div>
                            <div className="text-xl font-bold text-slate-800">{nextMatch.teamAway.name}</div>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-100 p-2 rounded">
                            <MapPin className="w-4 h-4" />
                            <span>Main Stadium • {nextMatch.date}</span>
                        </div>
                        <Button className="w-full" onClick={() => handleRecord(nextMatch.id)}>
                            Start Match Protocol <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                    </div>
                ) : (
                    <div className="py-8 text-center text-muted-foreground">No pending assignments.</div>
                )}
            </CardContent>
        </Card>
      </div>

      {/* 2. STATS ROW */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
              <CardContent className="pt-6">
                  <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-muted-foreground">Matches</span>
                      <Files className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="text-2xl font-bold">{stats.matchesOfficiated}</div>
              </CardContent>
          </Card>
          <Card>
              <CardContent className="pt-6">
                  <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-muted-foreground">Yellow Cards</span>
                      <RectangleVertical className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                  </div>
                  <div className="text-2xl font-bold">{stats.yellowCardsGiven}</div>
              </CardContent>
          </Card>
          <Card>
              <CardContent className="pt-6">
                  <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-muted-foreground">Red Cards</span>
                      <RectangleVertical className="w-4 h-4 text-red-500 fill-red-500" />
                  </div>
                  <div className="text-2xl font-bold">{stats.redCardsGiven}</div>
              </CardContent>
          </Card>
          <Card>
              <CardContent className="pt-6">
                  <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-muted-foreground">Disputed</span>
                      <AlertTriangle className="w-4 h-4 text-orange-500" />
                  </div>
                  <div className="text-2xl font-bold">1</div>
              </CardContent>
          </Card>
      </div>

      <WeeklyCalendar
        matches={matches}
        role="referee"
        leagueDate={leagueDate}
        currentWeekDate={leagueDate}
        allowPastWeeks
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        focusRefereeId={refereeId}
        onViewMatch={(match) => handleRecord(match.id)}
      />

      {/* 3. WORKBOARD (Match List) */}
      <div id="workboard" className="space-y-4">
        <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Assignment Workboard</h2>
        </div>

        {/* Filter Bar */}
        <Card>
            <CardContent className="p-4 flex flex-wrap gap-4 items-center">
                <span className="text-sm font-medium text-muted-foreground">Filter by:</span>
                
                <Select value={selectedLeague} onValueChange={setSelectedLeague}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="League" /></SelectTrigger>
                    <SelectContent>{leagues.map(l => <SelectItem key={l} value={l}>{l === 'all' ? 'All Leagues' : l}</SelectItem>)}</SelectContent>
                </Select>

                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-[180px]"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s === 'all' ? 'All Statuses' : s}</SelectItem>)}</SelectContent>
                </Select>

                <Button variant="ghost" onClick={() => {setSelectedLeague('all'); setSelectedStatus('all')}} className="ml-auto text-sm">
                    Reset Filters
                </Button>
            </CardContent>
        </Card>

        {/* Matches Table */}
        <Card>
            <CardContent className="p-0">
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead>Match Details</TableHead>
                    <TableHead>League</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {filteredMatches.length > 0 ? (
                    filteredMatches.map((m) => {
                      const statusLabel = statusLabelFrom(m.status_code, m.status);
                      const code = m.status_code ?? statusCodeFrom(m.status);
                      const isEnded = code === 3;
                      const isPending = code === 0 || code === 1;
                      return (
                        <TableRow key={m.id}>
                            <TableCell>
                                <div className="flex flex-col">
                                    <span className="font-bold text-slate-700">{m.teamHome.name} vs {m.teamAway.name}</span>
                                    <span className="text-xs text-muted-foreground">ID: {m.id} • {m.date}</span>
                                </div>
                            </TableCell>
                            <TableCell>{m.league || "General"}</TableCell>
                            <TableCell>
                                <Badge variant={isEnded ? 'secondary' : 'default'} className={isPending ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : ''}>
                                    {statusLabel}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                            <Button
                                size="sm"
                                variant={isEnded ? "outline" : "default"}
                                onClick={() => handleRecord(m.id)}
                                className={!isEnded ? "bg-slate-900 text-white" : ""}
                            >
                                {isEnded ? "View Report" : "Enter Result"}
                            </Button>
                            </TableCell>
                        </TableRow>
                      );
                    })
                ) : (
                    <TableRow>
                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                            No matches found matching these filters.
                        </TableCell>
                    </TableRow>
                )}
                </TableBody>
            </Table>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
