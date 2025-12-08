"use client";

import React from "react";
import { Match } from "@/lib/mock-data";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import api from "@/lib/api";

export default function UnlockResultsPage() {
  const router = useRouter();
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem("sport_league_user");
      if (!raw) return router.push("/dashboard");
      const parsed = JSON.parse(raw);
      const role = (parsed.role || "").toString().toLowerCase();
      if (role !== "administrator" && role !== "admin") router.push("/dashboard");
    } catch (err) {
      router.push("/dashboard");
    }
  }, [router]);
  const [matches, setMatches] = React.useState<Match[]>([]);

  React.useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/admin/matches/");
        const mapped: Match[] = (res.data?.matches || res.data || []).map((m: any) => ({
          id: m.match_id || m.id,
          round: m.week,
          date: m.match_date || m.date,
          league: m.leagueID,
          status: m.status || "Pending",
          teamHome: { id: m.host_team_ID, name: m.host_team || m.host_team_name || m.teamHome?.name, roster: [] },
          teamAway: { id: m.away_team_ID, name: m.away_team || m.away_team_name || m.teamAway?.name, roster: [] },
          score: m.score || `${m.host_team_score ?? 0} - ${m.away_team_score ?? 0}`,
          finalized: m.finalized || false,
        }));
        setMatches(mapped);
      } catch (err) {
        setMatches([]);
      }
    };
    fetchMatches();
  }, []);

  function toggleFinalize(idx: number) {
    setMatches((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, finalized: !m.finalized } : m))
    );
  }

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Unlock Results</CardTitle>
          <CardDescription>Administrators can unlock finalized match results for correction.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Match</TableHead>
                <TableHead>League</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Finalized</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.map((m, i) => (
                <TableRow key={m.id}>
                  <TableCell>{m.teamHome.name} vs {m.teamAway.name}</TableCell>
                  <TableCell>{m.league ?? "-"}</TableCell>
                  <TableCell>{m.date}</TableCell>
                  <TableCell>{m.status}</TableCell>
                  <TableCell>{m.finalized ? "Yes" : "No"}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" onClick={() => toggleFinalize(i)}>
                      {m.finalized ? "Unlock" : "Lock"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
