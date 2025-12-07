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
import { MOCK_MATCHES, MOCK_USERS } from "@/lib/mock-data";
import api from "@/lib/api";

export default function CoachDashboardPage() {
  const router = useRouter();
  const [coachName, setCoachName] = useState<string>("Coach");
  const [squad, setSquad] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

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
  const teamMatches = MOCK_MATCHES.filter(
    (m) => m.teamHome.name === myTeam || m.teamAway.name === myTeam
  );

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
                  <TableCell>{m.status}</TableCell>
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
