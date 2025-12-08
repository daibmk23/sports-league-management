"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck,
  Users,
  CalendarClock,
  BarChart3,
  Lock,
  Unlock,
  ClipboardCheck,
  ArrowRight,
} from "lucide-react";
import { Match } from "@/lib/mock-data";
import WeeklyCalendar from "@/components/dashboard/weekly-calendar";
import {
  loadLeagueDate,
  statusCodeFrom,
} from "@/lib/match-utils";
import api from "@/lib/api";

type AdminUser = { name?: string; role?: string };

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagueDate, setLeagueDate] = useState<Date>(() => loadLeagueDate());
  const [selectedDate, setSelectedDate] = useState<Date>(() => loadLeagueDate());

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sport_league_user");
      if (!raw) {
        router.replace("/dashboard");
        return;
      }
      const parsed = JSON.parse(raw) as AdminUser;
      const role = (parsed.role || "").toString().toLowerCase();
      if (role === "administrator" || role === "admin") {
        setAdmin(parsed);
        setAuthorized(true);
      } else {
        router.replace("/dashboard");
      }
    } catch (err) {
      router.replace("/dashboard");
    }
  }, [router]);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/admin/matches/");
        const mapped: Match[] = (res.data?.matches || res.data || []).map((m: any) => ({
          id: m.match_id || m.id,
          round: m.week,
          week: m.week,
          date: m.match_date || m.date,
          league: m.leagueID,
          status: m.status || "Pending",
          status_code: statusCodeFrom(m.status),
          score:
            m.score ||
            (typeof m.host_team_score === "number"
              ? `${m.host_team_score} - ${m.away_team_score ?? 0}`
              : undefined),
          teamHome: {
            id: m.host_team_ID || m.host_team_id,
            name: m.host_team || m.host_team_name || m.teamHome?.name,
            roster: [],
          },
          teamAway: {
            id: m.away_team_ID || m.away_team_id,
            name: m.away_team || m.away_team_name || m.teamAway?.name,
            roster: [],
          },
          finalized: m.finalized || false,
          refereeId: m.referee_id || m.refereeId,
        }));
        setMatches(mapped);
      } catch (err) {
        setMatches([]);
      }
    };
    if (authorized) fetchMatches();
  }, [authorized]);

  const pendingMatches = matches.filter((m) => {
    const code = m.status_code ?? statusCodeFrom(m.status);
    return code === 0 || code === 1 || code === 2;
  });
  const lockedResults = matches.filter((m) => m.finalized);
  const leagues = Array.from(
    new Set(matches.map((m) => m.league || "Unassigned"))
  );

  const upcoming = useMemo(() => {
    return matches
      .filter((m) => {
        const code = m.status_code ?? statusCodeFrom(m.status);
        return code !== 3;
      })
      .slice()
      .sort((a, b) => (a.date || "").localeCompare(b.date || ""))
      .slice(0, 4);
  }, [matches]);

  const recentlyCompleted = useMemo(() => {
    return matches
      .filter((m) => (m.status_code ?? statusCodeFrom(m.status)) === 3)
      .slice()
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .slice(0, 4);
  }, [matches]);

  const quickActions = [
    {
      label: "Manage Users",
      href: "/dashboard/users",
      icon: Users,
      description: "Create, edit, and deactivate accounts.",
    },
    {
      label: "Schedule & Results",
      href: "/dashboard/admin/matches",
      icon: CalendarClock,
      description: "Edit fixtures, assign referees, correct scores.",
    },
    {
      label: "Unlock Results",
      href: "/dashboard/admin/unlock",
      icon: Unlock,
      description: "Unlock finalized matches for corrections.",
    },
    {
      label: "Teams & Rosters",
      href: "/dashboard/teams",
      icon: ClipboardCheck,
      description: "Review team submissions and roster compliance.",
    },
  ];

  if (!authorized) {
    return null;
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-700 text-white shadow-xl border-none">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3 text-sm uppercase tracking-wide text-slate-300">
              <ShieldCheck className="w-5 h-5" />
              <span>Administrator Control Center</span>
            </div>
            <CardTitle className="text-3xl font-bold">
              Welcome back, {admin?.name || "Admin"}
            </CardTitle>
            <CardDescription className="text-slate-200">
              Monitor league health, unblock workflows, and jump into the tasks
              that need your approval today.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatPill
              label="Matches"
              value={matches.length}
              icon={<CalendarClock className="w-4 h-4" />}
            />
            <StatPill
              label="Pending Matches"
              value={pendingMatches.length}
              icon={<CalendarClock className="w-4 h-4" />}
            />
            <StatPill
              label="Locked Results"
              value={lockedResults.length}
              icon={<Lock className="w-4 h-4" />}
            />
            <StatPill
              label="Leagues"
              value={leagues.length}
              icon={<BarChart3 className="w-4 h-4" />}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Go straight to the work queues.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {quickActions.map((action) => (
              <button
                key={action.href}
                onClick={() => router.push(action.href)}
                className="w-full flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left hover:border-blue-500 hover:bg-blue-50 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-md bg-slate-100 text-slate-700">
                    <action.icon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900">
                      {action.label}
                    </div>
                    <p className="text-xs text-slate-600">
                      {action.description}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-500" />
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      <WeeklyCalendar
        matches={matches}
        role="admin"
        leagueDate={leagueDate}
        currentWeekDate={leagueDate}
        allowPastWeeks
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onCreateMatch={() => router.push("/dashboard/admin/matches")}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>User Distribution</CardTitle>
            <CardDescription>Counts unavailable (no users endpoint yet).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <RoleRow label="Administrators" value={0} />
            <RoleRow label="Coaches" value={0} />
            <RoleRow label="Referees" value={0} />
            <RoleRow label="Players" value={0} />
            <RoleRow label="Medical Staff" value={0} />
          </CardContent>
        </Card>
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Upcoming Fixtures</CardTitle>
            <CardDescription>Pending matches across all leagues.</CardDescription>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Match</TableHead>
                  <TableHead>League</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {upcoming.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">
                      {m.teamHome.name} vs {m.teamAway.name}
                    </TableCell>
                    <TableCell>{m.league || "—"}</TableCell>
                    <TableCell>{m.date || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {m.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {upcoming.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-slate-500">
                      No fixtures need attention.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recently Finalized</CardTitle>
          <CardDescription>
            Locked results that can be unlocked for corrections.
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Match</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Finalized</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentlyCompleted.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">
                    {m.teamHome.name} vs {m.teamAway.name}
                  </TableCell>
                  <TableCell>{m.score || "—"}</TableCell>
                  <TableCell>{m.date || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={m.finalized ? "default" : "secondary"}>
                      {m.finalized ? "Locked" : "Awaiting lock"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push("/dashboard/admin/unlock")}
                    >
                      <Unlock className="w-4 h-4 mr-2" />
                      Unlock
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {recentlyCompleted.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-slate-500">
                    No completed matches found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function StatPill({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3 shadow-sm backdrop-blur">
      <div className="w-10 h-10 rounded-lg bg-white/20 text-white flex items-center justify-center">
        {icon}
      </div>
      <div>
        <div className="text-xs uppercase tracking-wide text-slate-200">
          {label}
        </div>
        <div className="text-2xl font-bold text-white">{value}</div>
      </div>
    </div>
  );
}

function RoleRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-slate-700">{label}</span>
      <Badge variant="outline">{value}</Badge>
    </div>
  );
}
