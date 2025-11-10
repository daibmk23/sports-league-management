// app/dashboard/referee/page.tsx
"use client";

import { MOCK_MATCHES, type Match } from "@/lib/mock-data";
import React, { useMemo, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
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

export default function RefereeDashboardPage() {
  const [selectedLeague, setSelectedLeague] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // 🔧 make leagues a clean string[]
  const leagues = useMemo(() => {
    const set = new Set<string>();
    MOCK_MATCHES.forEach((m) => {
      if (m.league) set.add(m.league);
    });
    return ["all", ...Array.from(set)];
  }, []);

  const statuses = useMemo(() => {
    const set = new Set<string>();
    MOCK_MATCHES.forEach((m) => set.add(m.status));
    return ["all", ...Array.from(set)];
  }, []);

  const today = new Date().toISOString().split("T")[0];

  const filteredMatches: Match[] = MOCK_MATCHES.filter((m) => {
    // only today's matches (you can remove this later if you want to see all)
    if (m.date !== today) return false;

    if (selectedStatus !== "all" && m.status !== selectedStatus) return false;

    // ✅ actually use selectedLeague, but only if match has league
    if (selectedLeague !== "all") {
      if (!m.league) return false;
      if (m.league !== selectedLeague) return false;
    }

    return true;
  });

  function handleRecord(matchId: string) {
    // keep your navigation style
    window.location.href = `/referee/match/${matchId}`;
    // or: window.location.href = `/dashboard/referee/${matchId}`;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Referee Panel</h1>
          <p className="text-muted-foreground">
            Today&apos;s assigned matches. Filter by status or league.
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>
              Select league / status to narrow the list.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            {/* League */}
            <div className="space-y-2">
              <span className="text-sm font-medium">League</span>
              <Select value={selectedLeague} onValueChange={setSelectedLeague}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select league" />
                </SelectTrigger>
                <SelectContent>
                  {leagues.map((lg) => (
                    <SelectItem key={lg} value={lg}>
                      {lg === "all" ? "All leagues" : lg}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <span className="text-sm font-medium">Status</span>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st === "all" ? "All statuses" : st}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Matches table */}
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s matches</CardTitle>
            <CardDescription>
              {filteredMatches.length === 0
                ? "No matches found for the selected filters."
                : "Select a match to record events."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px]">Match ID</TableHead>
                  <TableHead>Teams</TableHead>
                  <TableHead>League</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMatches.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell>{m.id}</TableCell>
                    <TableCell>
                      {m.teamHome.name} vs {m.teamAway.name}
                    </TableCell>
                    <TableCell>{m.league ?? "-"}</TableCell>
                    <TableCell>{m.status}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        onClick={() => handleRecord(m.id)}
                        disabled={m.status === "Completed"}
                      >
                        {m.status === "Completed"
                          ? "View / Edit"
                          : "Record events"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredMatches.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No matches for today.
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
