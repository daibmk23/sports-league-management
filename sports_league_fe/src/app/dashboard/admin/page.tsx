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
import { MOCK_MATCHES, MOCK_USERS } from "@/lib/mock-data";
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

type AdminUser = { name?: string; role?: string };

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [authorized, setAuthorized] = useState(false);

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

  const roleCounts = useMemo(() => {
    const counts = {
      admin: 0,
      coach: 0,
      referee: 0,
      player: 0,
      medical: 0,
    };
    MOCK_USERS.forEach((u) => {
      switch (u.role) {
        case "Administrator":
          counts.admin += 1;
          break;
        case "Coach":
          counts.coach += 1;
          break;
        case "Referee":
          counts.referee += 1;
          break;
        case "Player":
          counts.player += 1;
          break;
        case "Medical Staff":
          counts.medical += 1;
          break;
      }
    });
    return counts;
  }, []);

  const matches = useMemo(() => [...MOCK_MATCHES], []);

  const pendingMatches = matches.filter((m) => m.status === "Pending");
  const lockedResults = matches.filter((m) => m.finalized);
  const leagues = Array.from(
    new Set(matches.map((m) => m.league || "Unassigned"))
  );

  const upcoming = useMemo(() => {
    return pendingMatches
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [pendingMatches]);

  const recentlyCompleted = useMemo(() => {
    return matches
      .filter((m) => m.status === "Completed")
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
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
              label="Total Users"
              value={MOCK_USERS.length}
              icon={<Users className="w-4 h-4" />}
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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>User Distribution</CardTitle>
            <CardDescription>Current account mix in the system.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <RoleRow label="Administrators" value={roleCounts.admin} />
            <RoleRow label="Coaches" value={roleCounts.coach} />
            <RoleRow label="Referees" value={roleCounts.referee} />
            <RoleRow label="Players" value={roleCounts.player} />
            <RoleRow label="Medical Staff" value={roleCounts.medical} />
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
                    <TableCell>{m.date}</TableCell>
                    <TableCell>
                      <Badge variant="outline">Pending</Badge>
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
                  <TableCell>{m.date}</TableCell>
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
