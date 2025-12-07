"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users, Activity, Stethoscope, CalendarClock } from "lucide-react";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import api from "@/lib/api";

type SquadPlayer = {
  user_ID: string;
  user_name: string;
  team_name?: string;
  position: string;
  canPlay: boolean;
  jersey_number?: number;
  contract_date?: string;
  contract_end_date?: string;
  availability?: string;
};

type Training = {
  training_ID: string;
  type: string;
  day: number;
  month: number;
  year: number;
  week: number;
  season: string;
  attended_count?: number;
  roster_size?: number;
};

export default function ManageTeamsPage() {
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"admin" | "coach" | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);

  // determine role once
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sport_league_user");
      if (raw) {
        const parsed = JSON.parse(raw);
        const r = (parsed.role || "").toLowerCase();
        if (r.includes("admin")) setRole("admin");
        else if (r.includes("coach")) setRole("coach");
        else setNeedsLogin(true);
      } else {
        setNeedsLogin(true);
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      if (!role) {
        setLoading(false);
        return;
      }
      try {
        setError(null);
        if (role === "admin") {
          const squadRes = await api.get("/admin/teams/");
          setSquad(squadRes.data?.teams || []);
          setTrainings([]); // admins not loading coach-only endpoint
        } else {
          const [squadRes, trainingRes] = await Promise.all([
            api.get("/coach/squad/"),
            api.get("/coach/trainings/"),
          ]);
          setSquad(squadRes.data?.players || []);
          setTrainings(trainingRes.data?.trainings || []);
        }
      } catch (err: any) {
        const msg =
          err?.response?.data?.error ||
          err?.message ||
          "Failed to load data from backend. Showing empty state.";
        setError(msg);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [role]);

  const injured = useMemo(
    () => squad.filter((p) => p.availability === "injured"),
    [squad]
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Team Management
          </CardTitle>
          <CardDescription>
            View roster, trainings, and injury status for your team.
          </CardDescription>
        </CardHeader>
        {error && (
          <div className="px-4 pb-2 text-sm text-red-600">{error}</div>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Roster</CardTitle>
          <CardDescription>
            {role === "admin" ? "Players across all teams (FR-4.2)." : "Players assigned to your team (FR-4.6)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 text-sm text-muted-foreground">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                <TableHead>Player</TableHead>
                {role === "admin" && <TableHead>Team</TableHead>}
                <TableHead>Pos</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Jersey</TableHead>
                <TableHead>Contract</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {squad.length > 0 ? (
                  squad.map((p) => (
                    <TableRow key={p.user_ID}>
                      <TableCell className="font-medium">{p.user_name}</TableCell>
                      {role === "admin" && <TableCell>{(p as any).team_name || "-"}</TableCell>}
                      <TableCell>{p.position}</TableCell>
                      <TableCell>
                        <Badge variant={p.availability === "injured" || p.canPlay === false ? "destructive" : "default"}>
                          {p.availability === "injured"
                            ? "Injured"
                            : p.canPlay
                            ? "Available"
                            : "Unavailable"}
                        </Badge>
                      </TableCell>
                      <TableCell>{p.jersey_number ?? "-"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {p.contract_date || "-"} → {p.contract_end_date || "-"}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-6">
                      No players found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4" />
            Training Schedule
          </CardTitle>
          <CardDescription>Upcoming sessions (FR-4.10).</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 text-sm text-muted-foreground">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Session</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Week</TableHead>
                  <TableHead>Season</TableHead>
                  <TableHead>Attendance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trainings.length > 0 ? (
                  trainings.map((t) => (
                    <TableRow key={t.training_ID}>
                      <TableCell>{t.type}</TableCell>
                      <TableCell>
                        {`${t.year}-${String(t.month).padStart(2, "0")}-${String(t.day).padStart(2, "0")}`}
                      </TableCell>
                      <TableCell>{t.week}</TableCell>
                      <TableCell>{t.season}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {t.attended_count ?? 0} / {t.roster_size ?? 0}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-6">
                      No trainings scheduled.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4" />
            Injury Watch
          </CardTitle>
          <CardDescription>Track player injuries (FR-4.9).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <div className="text-sm text-muted-foreground">Loading...</div>
          ) : injured.length > 0 ? (
            injured.map((p) => (
              <div key={p.user_ID} className="flex items-center justify-between rounded border px-3 py-2">
                <div>
                  <div className="font-semibold">{p.user_name}</div>
                  <div className="text-xs text-muted-foreground">Position: {p.position}</div>
                </div>
                <Badge variant="destructive">Injured</Badge>
              </div>
            ))
          ) : (
            <div className="text-sm text-muted-foreground">No active injuries.</div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
