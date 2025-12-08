"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Match, MOCK_USERS } from "@/lib/mock-data";
import WeeklyCalendar from "@/components/dashboard/weekly-calendar";
import {
  MATCH_STATUS_META,
  loadLeagueDate,
  statusCodeFrom,
  statusLabelFrom,
} from "@/lib/match-utils";
import api from "@/lib/api";

export default function CoachDashboardPage() {
  const router = useRouter();
  const [coachName, setCoachName] = useState<string>("Coach");
  const [squad, setSquad] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagueDate, setLeagueDate] = useState<Date>(() => loadLeagueDate());
  const [selectedDate, setSelectedDate] = useState<Date>(() => loadLeagueDate());

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sport_league_user");
      if (!raw) return router.replace("/dashboard");
      const parsed = JSON.parse(raw);
      const role = (parsed.role || "").toString().toLowerCase();
      if (role !== "coach" && role !== "admin") {
        router.replace("/dashboard");
      } else {
        setCoachName(parsed.name || "Coach");
      }
    } catch (err) {
      router.replace("/dashboard");
    }
  }, [router]);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/matches/list/");
        const apiMatches: Match[] = (res.data?.matches || res.data || []).map((m: any) => ({
          id: m.id || m.match_id,
          round: m.week || m.round || 1,
          week: m.week,
          date: m.date_iso || m.date,
          league: m.league,
          status: m.status || "Pending",
          status_code: m.status_code ?? statusCodeFrom(m.status),
          teamHome: m.teamHome || { id: m.home_id, name: m.home_name, roster: [] },
          teamAway: m.teamAway || { id: m.away_id, name: m.away_name, roster: [] },
        }));
        setMatches(apiMatches);
      } catch (err) {
        setMatches([]);
      }
    };
    fetchMatches();
  }, []);

  useEffect(() => {
    const fetchSquad = async () => {
      try {
        const res = await api.get("/coach/squad/");
        setSquad(res.data?.players || []);
      } catch (err) {
        setError("Failed to load squad; showing static matches only.");
      }
    };
    fetchSquad();
  }, []);

  const myTeam = MOCK_USERS.find((u) => u.name === coachName)?.team;
  const teamMatches = matches.filter(
    (m) => myTeam && (m.teamHome.name === myTeam || m.teamAway.name === myTeam)
  );

  const handleRosterUploaded = (match: Match) => {
    const updated = { ...match, status_code: 1, status: MATCH_STATUS_META[1].label };
    const next = upsertMatch(matches, updated);
    setMatches(next);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Coach Dashboard</CardTitle>
          <CardDescription>
            Welcome, {coachName}. Review your upcoming fixtures and recent results.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button onClick={() => router.push("/dashboard/teams")}>Manage Team</Button>
          <Button variant="outline" onClick={() => router.push("/dashboard/players")}>
            Player Stats
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>My Squad</CardTitle>
          <CardDescription>Availability and contracts</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Player</TableHead>
                <TableHead>Pos</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Jersey</TableHead>
                <TableHead>Contract</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {squad.map((p) => (
                <TableRow key={p.user_ID}>
                  <TableCell>{p.user_name}</TableCell>
                  <TableCell>{p.position}</TableCell>
                  <TableCell>{p.availability === "injured" ? "Injured" : p.canPlay ? "Available" : "Unavailable"}</TableCell>
                  <TableCell>{p.jersey_number ?? "-"}</TableCell>
                  <TableCell>
                    {p.contract_date || "-"} → {p.contract_end_date || "-"}
                  </TableCell>
                </TableRow>
              ))}
              {squad.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
            No players loaded.
          </TableCell>
        </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <WeeklyCalendar
        matches={matches}
        role="coach"
        leagueDate={leagueDate}
        currentWeekDate={leagueDate}
        allowPastWeeks
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        focusTeam={myTeam}
        onRosterUpload={handleRosterUploaded}
      />

      <Card>
        <CardHeader>
          <CardTitle>Matches for {myTeam || "your team"}</CardTitle>
          <CardDescription>Upcoming and completed fixtures.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Match</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teamMatches.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>{m.teamHome.name} vs {m.teamAway.name}</TableCell>
                  <TableCell>{m.date}</TableCell>
                  <TableCell>{statusLabelFrom(m.status_code, m.status)}</TableCell>
                  <TableCell>{m.score || "—"}</TableCell>
                </TableRow>
              ))}
              {teamMatches.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
                    No matches found for your team yet.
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
