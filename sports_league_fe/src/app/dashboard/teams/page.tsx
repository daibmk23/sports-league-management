"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users, Activity, Stethoscope, CalendarClock, Search } from "lucide-react";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

type TeamRoster = {
  team_ID: string;
  team_name: string;
  players: SquadPlayer[];
};

type PlayerListItem = {
  user_ID: string;
  user_name: string;
  position: string;
  team_ID?: string | null;
  team_name?: string | null;
  jersey_number?: number | null;
  contract_date?: string | null;
  contract_end_date?: string | null;
};

export default function ManageTeamsPage() {
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"admin" | "coach" | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [teams, setTeams] = useState<TeamRoster[]>([]);
  const [players, setPlayers] = useState<PlayerListItem[]>([]);
  const [assignPlayerId, setAssignPlayerId] = useState<string>("");
  const [assignTeamId, setAssignTeamId] = useState<string>("");
  const [assignJersey, setAssignJersey] = useState<string>("");
  const [assignContractStart, setAssignContractStart] = useState<string>("");
  const [assignContractEnd, setAssignContractEnd] = useState<string>("");
  const [assignMessage, setAssignMessage] = useState<string | null>(null);
  const [searchName, setSearchName] = useState<string>("");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [rosterFilters, setRosterFilters] = useState({
    name: "",
    jersey: "",
    position: "all",
    team: "all",
    status: "all",
    contractStart: "",
    contractEnd: "",
  });
  const [teamPage, setTeamPage] = useState(1);
  const [teamPageSize, setTeamPageSize] = useState(4);
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPageSize, setRosterPageSize] = useState(8);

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
          const [teamsRes, playersRes] = await Promise.all([
            api.get("/admin/teams/"),
            api.get("/admin/players/"),
          ]);
          const teamRows: any[] = Array.isArray(teamsRes.data?.teams)
            ? teamsRes.data.teams
            : Array.isArray(teamsRes.data)
              ? teamsRes.data
              : [];
          const playerRows: any[] = Array.isArray(playersRes.data?.players)
            ? playersRes.data.players
            : Array.isArray(playersRes.data)
              ? playersRes.data
              : [];

          const grouped: Record<string, TeamRoster> = {};
          teamRows.forEach((r: any) => {
            const tid = r.team_ID;
            if (!grouped[tid]) {
              grouped[tid] = { team_ID: tid, team_name: r.team_name, players: [] };
            }
            if (r.user_ID) {
              grouped[tid].players.push({
                user_ID: r.user_ID,
                user_name: r.user_name,
                team_name: r.team_name,
                position: r.position,
                canPlay: r.canPlay,
                jersey_number: r.jersey_number,
                contract_date: r.contract_date,
                contract_end_date: r.contract_end_date,
                availability: r.canPlay ? "available" : "unavailable",
              });
            }
          });
          setTeams(Object.values(grouped));
          setPlayers(playerRows);
          setSquad(teamRows); // keep flat list for table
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

  const unassignedPlayers = useMemo(
    () => players.filter((p) => {
      const hasTeam = !!p.team_ID;
      const hasContract = !!(p.contract_date || p.contract_end_date);
      const available = (p as any).canPlay !== false;
      return !hasTeam && !hasContract && available;
    }),
    [players]
  );

  const filteredTeams = useMemo(() => {
    const term = searchName.toLowerCase();
    return teams.filter((t: any) => {
      const matchesName = !term || t.team_name.toLowerCase().includes(term);
      const country = (t.country || t.team_country || "").toLowerCase();
      const matchesCountry = countryFilter === "all" || country === countryFilter.toLowerCase();
      return matchesName && matchesCountry;
    });
  }, [teams, searchName, countryFilter]);

  const pagedTeams = useMemo(() => {
    const start = (teamPage - 1) * teamPageSize;
    return filteredTeams.slice(start, start + teamPageSize);
  }, [filteredTeams, teamPage, teamPageSize]);

  const filteredRoster = useMemo(() => {
    const parseDate = (val?: string | null) => {
      if (!val) return null;
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    };
    const filterStartDate = parseDate(rosterFilters.contractStart);
    const filterEndDate = parseDate(rosterFilters.contractEnd);

    return squad.filter((p) => {
      const nameOk = !rosterFilters.name || p.user_name.toLowerCase().includes(rosterFilters.name.toLowerCase());
      const jerseyOk = !rosterFilters.jersey || String(p.jersey_number || "").includes(rosterFilters.jersey);
      const posOk = rosterFilters.position === "all" || p.position === rosterFilters.position;
      const teamOk = rosterFilters.team === "all" || (p as any).team_name === rosterFilters.team;
      const status = p.availability === "injured" ? "injured" : p.canPlay ? "available" : "unavailable";
      const statusOk = rosterFilters.status === "all" || rosterFilters.status === status;
      const playerStart = parseDate(p.contract_date as any);
      const playerEnd = parseDate(p.contract_end_date as any);
      // Only check whether chosen dates fall within the player's contract window
      const contractStartOk =
        !filterStartDate || (playerStart && playerEnd && filterStartDate >= playerStart && filterStartDate <= playerEnd);
      const contractEndOk =
        !filterEndDate || (playerStart && playerEnd && filterEndDate >= playerStart && filterEndDate <= playerEnd);
      return nameOk && jerseyOk && posOk && teamOk && statusOk && contractStartOk && contractEndOk;
    });
  }, [squad, rosterFilters]);

  const pagedRoster = useMemo(() => {
    const start = (rosterPage - 1) * rosterPageSize;
    return filteredRoster.slice(start, start + rosterPageSize);
  }, [filteredRoster, rosterPage, rosterPageSize]);

  const handleAssign = async () => {
    setAssignMessage(null);
    if (!assignPlayerId || !assignTeamId) {
      setAssignMessage("Select player and team.");
      return;
    }
    const selectedTeam = teams.find((t) => t.team_ID === assignTeamId);
    if (assignJersey && selectedTeam?.players.some((p) => String(p.jersey_number) === assignJersey)) {
      setAssignMessage("That jersey number is already taken on this team.");
      return;
    }
    try {
      await api.post("/admin/teams/assign/", {
        player_id: assignPlayerId,
        team_id: assignTeamId,
        jersey_number: assignJersey || null,
        contract_date: assignContractStart || null,
        contract_end_date: assignContractEnd || null,
      });
      setAssignMessage("Assigned successfully.");
      // refresh data
      const [teamsRes, playersRes] = await Promise.all([
        api.get("/admin/teams/"),
        api.get("/admin/players/"),
      ]);
      const teamRows: any[] = Array.isArray(teamsRes.data?.teams)
        ? teamsRes.data.teams
        : Array.isArray(teamsRes.data)
          ? teamsRes.data
          : [];
      const playerRows: any[] = Array.isArray(playersRes.data?.players)
        ? playersRes.data.players
        : Array.isArray(playersRes.data)
          ? playersRes.data
          : [];
      const grouped: Record<string, TeamRoster> = {};
      teamRows.forEach((r: any) => {
        const tid = r.team_ID;
        if (!grouped[tid]) {
          grouped[tid] = { team_ID: tid, team_name: r.team_name, players: [] };
        }
        if (r.user_ID) {
          grouped[tid].players.push({
            user_ID: r.user_ID,
            user_name: r.user_name,
            team_name: r.team_name,
            position: r.position,
            canPlay: r.canPlay,
            jersey_number: r.jersey_number,
            contract_date: r.contract_date,
            contract_end_date: r.contract_end_date,
            availability: r.canPlay ? "available" : "unavailable",
          });
        }
      });
      setTeams(Object.values(grouped));
      setPlayers(playerRows);
      setSquad(teamRows);
    } catch (err: any) {
      setAssignMessage(err?.response?.data?.error || "Failed to assign player.");
    }
  };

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

      {role === "admin" && (
        <>
        <Card>
          <CardHeader>
            <CardTitle>Teams & rosters</CardTitle>
            <CardDescription>Live data from the database.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Search className="w-4 h-4" />
                <Input
                  className="w-[220px] h-11"
                  placeholder="Search team name"
                  value={searchName}
                  onChange={(e) => {
                    setSearchName(e.target.value);
                    setTeamPage(1);
                  }}
                />
                <Select value={countryFilter} onValueChange={(v) => { setCountryFilter(v); setTeamPage(1); }}>
                  <SelectTrigger className="w-[180px] h-11">
                    <SelectValue placeholder="Filter by country" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All countries</SelectItem>
                    {[...new Set(teams.map((t: any) => t.country || t.team_country).filter(Boolean))].map((c) => (
                      <SelectItem key={c} value={String(c)}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span>Per page</span>
                <Select value={String(teamPageSize)} onValueChange={(v) => { setTeamPageSize(Number(v)); setTeamPage(1); }}>
                  <SelectTrigger className="w-[100px] h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">2</SelectItem>
                    <SelectItem value="4">4</SelectItem>
                    <SelectItem value="6">6</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {filteredTeams.length === 0 && <div className="text-sm text-muted-foreground">No teams found.</div>}
              {pagedTeams.map((team) => (
                <div key={team.team_ID} className="border rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-semibold">{team.team_name}</div>
                  <Badge variant="outline">{team.players.length} players</Badge>
                </div>
                {team.players.length === 0 ? (
                  <div className="text-xs text-muted-foreground">No players assigned.</div>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {team.players.map((p) => (
                      <li key={p.user_ID} className="flex justify-between">
                        <span>{p.user_name} ({p.position})</span>
                        <span className="text-muted-foreground">#{p.jersey_number ?? "-"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              ))}
            </div>
            <div className="flex justify-between text-sm text-muted-foreground">
              <div>Page {teamPage} of {Math.max(1, Math.ceil(filteredTeams.length / teamPageSize))}</div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setTeamPage((p) => Math.max(1, p - 1))} disabled={teamPage === 1}>Prev</Button>
                <Button variant="outline" size="sm" onClick={() => setTeamPage((p) => p + 1)} disabled={teamPage >= Math.ceil(filteredTeams.length / teamPageSize)}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Assign players to teams</CardTitle>
            <CardDescription>Select a player, a destination team, and optional jersey number.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {assignMessage && (
              <div className="text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded-md px-3 py-2">
                {assignMessage}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="text-xs text-muted-foreground">Player</label>
                <Select value={assignPlayerId} onValueChange={setAssignPlayerId}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Choose player" /></SelectTrigger>
                  <SelectContent>
                    {unassignedPlayers.map((p) => (
                      <SelectItem key={p.user_ID} value={p.user_ID}>
                        {p.user_name} (No contract)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Team</label>
                <Select value={assignTeamId} onValueChange={setAssignTeamId}>
                  <SelectTrigger className="h-11"><SelectValue placeholder="Choose team" /></SelectTrigger>
                  <SelectContent>
                    {teams.map((t) => (
                      <SelectItem key={t.team_ID} value={t.team_ID}>{t.team_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Jersey (optional)</label>
                <Input className="h-11" value={assignJersey} onChange={(e) => setAssignJersey(e.target.value)} placeholder="e.g., 10" />
              </div>
              <div />
              <div>
                <label className="text-xs text-muted-foreground">Contract start</label>
                <Input className="h-11" type="date" value={assignContractStart} onChange={(e) => setAssignContractStart(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Contract end</label>
                <Input className="h-11" type="date" value={assignContractEnd} onChange={(e) => setAssignContractEnd(e.target.value)} />
              </div>
              <div className="flex justify-end">
                <Button className="h-11" onClick={handleAssign}>Assign</Button>
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              Unassigned players: {unassignedPlayers.length}
            </div>
          </CardContent>
        </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Roster</CardTitle>
          <CardDescription>
            {role === "admin" ? "Players across all teams (FR-4.2)." : "Players assigned to your team (FR-4.6)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-3 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Name</div>
              <div className="flex items-center gap-2">
                <Search className="w-4 h-4 text-muted-foreground" />
                <Input
                  className="h-11"
                  placeholder="Search name"
                  value={rosterFilters.name}
                  onChange={(e) => { setRosterFilters({ ...rosterFilters, name: e.target.value }); setRosterPage(1); }}
                />
              </div>
            </div>
            <div className="md:col-span-2 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Jersey</div>
              <Input
                className="h-11"
                placeholder="Jersey"
                value={rosterFilters.jersey}
                onChange={(e) => { setRosterFilters({ ...rosterFilters, jersey: e.target.value }); setRosterPage(1); }}
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Position</div>
              <Select value={rosterFilters.position} onValueChange={(v) => { setRosterFilters({ ...rosterFilters, position: v }); setRosterPage(1); }}>
                <SelectTrigger className="h-11"><SelectValue placeholder="All positions" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All positions</SelectItem>
                  {[...new Set(squad.map((p) => p.position).filter(Boolean))].map((pos) => (
                    <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Team</div>
              <Select value={rosterFilters.team} onValueChange={(v) => { setRosterFilters({ ...rosterFilters, team: v }); setRosterPage(1); }}>
                <SelectTrigger className="h-11"><SelectValue placeholder="All teams" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All teams</SelectItem>
                  {[...new Set(squad.map((p: any) => p.team_name).filter(Boolean))].map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-3 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Status</div>
              <Select value={rosterFilters.status} onValueChange={(v) => { setRosterFilters({ ...rosterFilters, status: v }); setRosterPage(1); }}>
                <SelectTrigger className="h-11"><SelectValue placeholder="All statuses" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="unavailable">Unavailable</SelectItem>
                  <SelectItem value="injured">Injured</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-3 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Contract start</div>
              <Input
                className="h-11"
                type="date"
                value={rosterFilters.contractStart}
                onChange={(e) => { setRosterFilters({ ...rosterFilters, contractStart: e.target.value }); setRosterPage(1); }}
              />
            </div>
            <div className="md:col-span-3 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Contract end</div>
              <Input
                className="h-11"
                type="date"
                value={rosterFilters.contractEnd}
                onChange={(e) => { setRosterFilters({ ...rosterFilters, contractEnd: e.target.value }); setRosterPage(1); }}
              />
            </div>
            <div className="md:col-span-2 space-y-1">
              <div className="text-[11px] uppercase text-muted-foreground tracking-wide">Per page</div>
              <Select value={String(rosterPageSize)} onValueChange={(v) => { setRosterPageSize(Number(v)); setRosterPage(1); }}>
                <SelectTrigger className="w-full h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5</SelectItem>
                  <SelectItem value="8">8</SelectItem>
                  <SelectItem value="12">12</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="p-0 overflow-x-auto">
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
                {pagedRoster.length > 0 ? (
                  pagedRoster.map((p) => (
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
          </div>
          <div className="flex justify-between text-sm text-muted-foreground">
            <div>Page {rosterPage} of {Math.max(1, Math.ceil(filteredRoster.length / rosterPageSize))}</div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setRosterPage((p) => Math.max(1, p - 1))} disabled={rosterPage === 1}>Prev</Button>
              <Button variant="outline" size="sm" onClick={() => setRosterPage((p) => p + 1)} disabled={rosterPage >= Math.ceil(filteredRoster.length / rosterPageSize)}>Next</Button>
            </div>
          </div>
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
