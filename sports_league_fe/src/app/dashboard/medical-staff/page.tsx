"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import WeeklyCalendar from "@/components/dashboard/weekly-calendar";
import { Match } from "@/lib/mock-data";
import { loadLeagueDate } from "@/lib/match-utils";
import api from "@/lib/api";

type InjurySeverity = "Critical" | "Severe" | "Moderate" | "Minor" | "Healed";

type InjuryRecord = {
  id: string;
  playerId: string;
  playerName: string;
  teamId: string;
  teamName?: string;
  severity: InjurySeverity;
  startDate: string;
  expectedEndDate?: string;
  description: string;
  canPlay: boolean;
};

const SEVERITY_ORDER: InjurySeverity[] = [
  "Critical",
  "Severe",
  "Moderate",
  "Minor",
  "Healed",
];

// Map DB severity to display severity
const mapSeverity = (dbSeverity: string): InjurySeverity => {
  switch (dbSeverity?.toLowerCase()) {
    case 'serious': return 'Severe';
    case 'medium': return 'Moderate';
    case 'minor': return 'Minor';
    default: return 'Moderate';
  }
};

export default function MedicalStaffPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagueDate, setLeagueDate] = useState<Date>(() => loadLeagueDate());
  const [selectedDate, setSelectedDate] = useState<Date>(() => loadLeagueDate());
  const [injuries, setInjuries] = useState<InjuryRecord[]>([]);
  const [medicalStaff, setMedicalStaff] = useState<{ name: string; yearOfExperience: number; teamId: string } | null>(null);
  const [search, setSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"all" | InjurySeverity>(
    "all"
  );
  const [showOnlyActive, setShowOnlyActive] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // 👇 staged changes: injuryId -> canPlay
  const [pendingCanPlay, setPendingCanPlay] = useState<Record<string, boolean>>(
    {}
  );

  const selectedInjury = injuries.find((i) => i.id === selectedId) ?? null;

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/matches/list/");
        const apiMatches: Match[] = (res.data?.matches || res.data || []).map((m: any) => ({
          id: m.id || m.match_id,
          round: m.round || m.week || 1,
          week: m.week,
          date: m.date_iso || m.date,
          league: m.league,
          status: m.status || "Pending",
          status_code: m.status_code,
          teamHome: m.teamHome || { id: m.home_id, name: m.home_name, roster: [] },
          teamAway: m.teamAway || { id: m.away_id, name: m.away_name, roster: [] },
          score: m.score,
        }));
        setMatches(apiMatches);
      } catch (err) {
        setMatches([]);
      }
    };
    fetchMatches();
  }, []);

  // Fetch injuries from API
  useEffect(() => {
    const fetchInjuries = async () => {
      try {
        const res = await api.get("/medical/injuries/");
        const apiInjuries: InjuryRecord[] = (res.data?.injuries || []).map((inj: any) => ({
          id: `${inj.user_ID}-${inj.injury_ID}`,
          playerId: inj.user_ID,
          playerName: inj.player_name,
          teamId: inj.team_ID,
          teamName: inj.team_name,
          severity: mapSeverity(inj.severity),
          startDate: inj.injury_start_date,
          expectedEndDate: inj.recovery_end_date,
          description: inj.match_id ? `Match injury (${inj.match_id})` : "Training or other injury",
          canPlay: Boolean(inj.canPlay),
        }));
        setInjuries(apiInjuries);
        if (apiInjuries.length > 0 && !selectedId) {
          setSelectedId(apiInjuries[0].id);
        }
      } catch (err) {
        console.error("Failed to fetch injuries:", err);
        setInjuries([]);
      }
    };
    fetchInjuries();
  }, []);

  // modal for treatment (only end date now)
  const [isTreatmentOpen, setIsTreatmentOpen] = useState(false);
  const [treatmentEndDate, setTreatmentEndDate] = useState("");

  // local edit field for the currently selected one
  const [editCanPlay, setEditCanPlay] = useState(false);

  // when we switch selected player, refresh edit fields
  useEffect(() => {
    if (selectedInjury) {
      // if this injury already has a staged change, show that value, otherwise real value
      const staged = pendingCanPlay[selectedInjury.id];
      setEditCanPlay(
        typeof staged === "boolean" ? staged : selectedInjury.canPlay
      );
    }
  }, [selectedInjury, selectedId, injuries, pendingCanPlay]);

  const filtered = useMemo(() => {
    return injuries.filter((inj) => {
      // No longer filter by teamId since API already filters by staff's team
      if (showOnlyActive && inj.severity === "Healed") return false;
      if (severityFilter !== "all" && inj.severity !== severityFilter)
        return false;
      if (
        search &&
        !inj.playerName.toLowerCase().includes(search.toLowerCase())
      )
        return false;
      return true;
    });
  }, [injuries, search, severityFilter, showOnlyActive]);

  function healOneStep(injury: InjuryRecord): InjuryRecord {
    if (injury.severity === "Healed") return injury;

    const currentIdx = SEVERITY_ORDER.indexOf(injury.severity);
    const step = 1; // Could be based on medical staff experience
    const newIdx = Math.min(
      currentIdx + step,
      SEVERITY_ORDER.length - 1 // Healed
    );
    const newSeverity = SEVERITY_ORDER[newIdx];

    return { ...injury, severity: newSeverity };
  }

  // 1) open popup
  function handleApplyTreatment() {
    if (!selectedInjury) return;
    setTreatmentEndDate(selectedInjury.expectedEndDate ?? "");
    setIsTreatmentOpen(true);
  }

  // 2) confirm popup → update severity + end date
  function handleConfirmTreatment() {
    if (!selectedInjury) return;
    setInjuries((prev) =>
      prev.map((inj) => {
        if (inj.id !== selectedInjury.id) return inj;
        const healedStep = healOneStep(inj);
        return {
          ...healedStep,
          expectedEndDate: treatmentEndDate || healedStep.expectedEndDate,
        };
      })
    );
    setIsTreatmentOpen(false);
  }

  // 👉 this now only STAGES the change for this injury
  function handleStageCanPlayForSelected() {
    if (!selectedInjury) return;
    setPendingCanPlay((prev) => ({
      ...prev,
      [selectedInjury.id]: editCanPlay,
    }));
  }

  // 👉 this will send ONE request for ALL staged changes
  function handleSaveAllStagedChanges() {
    const updates = Object.entries(pendingCanPlay).map(
      ([injuryId, canPlay]) => ({ injuryId, canPlay })
    );

    if (updates.length === 0) {
      console.log("No staged changes to save.");
      return;
    }

    // apply to real injuries
    setInjuries((prev) =>
      prev.map((inj) => {
        const found = updates.find((u) => u.injuryId === inj.id);
        if (!found) return inj;
        return {
          ...inj,
          canPlay: found.canPlay,
        };
      })
    );

    // send to backend in one go (mock)
    console.log("Saving to backend in one request:", {
      updates,
    });

    // clear staging
    setPendingCanPlay({});
  }

  function handleMarkHealed() {
    if (!selectedInjury) return;
    setInjuries((prev) =>
      prev.map((inj) =>
        inj.id === selectedInjury.id
          ? {
              ...inj,
              severity: "Healed",
              canPlay: true,
            }
          : inj
      )
    );
    // also remove any pending change for this injury
    setPendingCanPlay((prev) => {
      const copy = { ...prev };
      delete copy[selectedInjury.id];
      return copy;
    });
  }

  // Get team name from injuries (API already filters by staff's team)
  const teamName = React.useMemo(() => {
    if (injuries.length > 0 && injuries[0].teamName) {
      return injuries[0].teamName;
    }
    return "Your Team";
  }, [injuries]);

  const stagedCount = Object.keys(pendingCanPlay).length;

  return (
    <div className="min-h-screen bg-slate-50 space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Medical Staff Panel</h1>
        <p className="text-muted-foreground">
          Observe & update injured players of your team.
        </p>
      </div>

      <WeeklyCalendar
        matches={matches}
        role="medical_staff"
        leagueDate={leagueDate}
        currentWeekDate={leagueDate}
        allowPastWeeks
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        focusTeam={teamName}
      />

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        {/* LEFT */}
        <Card>
          <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Injured Players</CardTitle>
              <CardDescription>
                Team: {teamName}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant={showOnlyActive ? "secondary" : "ghost"}
                onClick={() => setShowOnlyActive((p) => !p)}
              >
                {showOnlyActive ? "Showing active" : "Show all"}
              </Button>
              {/* global save */}
              <Button
                variant={stagedCount > 0 ? "default" : "outline"}
                onClick={handleSaveAllStagedChanges}
              >
                Save all changes
                {stagedCount > 0 && (
                  <span className="ml-2 inline-flex items-center justify-center rounded-full bg-white/20 px-2 text-xs">
                    {stagedCount}
                  </span>
                )}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-4 md:gap-6">
              <div className="min-w-[220px] md:w-[240px]">
                <Input
                  placeholder="Search player name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select
                value={severityFilter}
                onValueChange={(v) =>
                  setSeverityFilter(v as "all" | InjurySeverity)
                }
              >
                <SelectTrigger className="w-[180px] md:w-[200px]">
                  <SelectValue placeholder="Filter severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All severities</SelectItem>
                  <SelectItem value="Critical">Critical</SelectItem>
                  <SelectItem value="Severe">Severe</SelectItem>
                  <SelectItem value="Moderate">Moderate</SelectItem>
                  <SelectItem value="Minor">Minor</SelectItem>
                  <SelectItem value="Healed">Healed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Player</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Can play</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>Expected end</TableHead>
                  <TableHead className="text-right pr-3">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((inj) => {
                  const staged = pendingCanPlay[inj.id];
                  const effectiveCanPlay =
                    typeof staged === "boolean" ? staged : inj.canPlay;
                return (
                  <TableRow
                    key={inj.id}
                    onClick={() => setSelectedId(inj.id)}
                    data-state={inj.id === selectedId ? "selected" : undefined}
                    className="cursor-pointer"
                  >
                    <TableCell className="font-medium pl-3 flex gap-2 items-center">
                      {inj.playerName}
                      {typeof staged === "boolean" && (
                        <Badge variant="secondary">pending</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <SeverityBadge severity={inj.severity} />
                    </TableCell>
                    <TableCell>
                      {effectiveCanPlay ? (
                        <Badge variant="outline">Yes</Badge>
                      ) : (
                        <Badge variant="destructive">No</Badge>
                      )}
                    </TableCell>
                    <TableCell>{inj.startDate}</TableCell>
                    <TableCell>{inj.expectedEndDate ?? "-"}</TableCell>
                    <TableCell className="text-right pr-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedId(inj.id);
                        }}
                      >
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                )})}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="py-6 text-center text-muted-foreground"
                    >
                      No injuries match the filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* RIGHT */}
        <Card className="h-fit sticky top-6">
          <CardHeader>
            <CardTitle>Injury details</CardTitle>
            <CardDescription>
              {selectedInjury
                ? selectedInjury.playerName
                : "Select a player on the left."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedInjury ? (
              <>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">
                    Severity
                  </span>
                  <SeverityBadge severity={selectedInjury.severity} />
                </div>
                <div className="space-y-1 text-sm">
                  <p>
                    <span className="text-muted-foreground">Start:</span>{" "}
                    {selectedInjury.startDate}
                  </p>
                  <p>
                    <span className="text-muted-foreground">
                      Expected end:
                    </span>{" "}
                    {selectedInjury.expectedEndDate ?? "Not set"}
                  </p>
                </div>

                {/* can play section (always here) */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Match eligibility
                  </p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={editCanPlay ? "default" : "outline"}
                      size="sm"
                      onClick={() => setEditCanPlay(true)}
                    >
                      Can play
                    </Button>
                    <Button
                      type="button"
                      variant={!editCanPlay ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setEditCanPlay(false);
                      }}
                    >
                      Cannot play
                    </Button>
                  </div>
                  <Button
                    className="mt-2"
                    onClick={handleStageCanPlayForSelected}
                    variant="secondary"
                  >
                    Stage this change
                  </Button>
                  <p className="text-[10px] text-muted-foreground">
                    This only stores the change locally. Use “Save all changes”
                    on the left to send to backend.
                  </p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">
                    Description / notes
                  </p>
                  <p className="text-sm leading-snug">
                    {selectedInjury.description}
                  </p>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <Button
                    onClick={handleApplyTreatment}
                    disabled={selectedInjury.severity === "Healed"}
                  >
                    Apply treatment
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={handleMarkHealed}
                    disabled={selectedInjury.severity === "Healed"}
                  >
                    Mark as fully healed
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Select a row to view injury details.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* TREATMENT MODAL (only end date now) */}
      {isTreatmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">Apply treatment</h2>
            <p className="text-sm text-muted-foreground">
              Set a new expected end date for this injury.
            </p>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">New end date</label>
              <Input
                type="date"
                value={treatmentEndDate}
                onChange={(e) => setTreatmentEndDate(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setIsTreatmentOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmTreatment}>Save</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SeverityBadge({ severity }: { severity: InjurySeverity }) {
  const variant =
    severity === "Critical"
      ? "destructive"
      : severity === "Severe"
      ? "destructive"
      : severity === "Moderate"
      ? "secondary"
      : severity === "Minor"
      ? "outline"
      : "default";
  return (
    <Badge variant={variant}>
      {severity === "Healed" ? "Healed / Fit" : severity}
    </Badge>
  );
}
