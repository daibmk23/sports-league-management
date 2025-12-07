"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { MOCK_MATCHES, MOCK_USERS } from "@/lib/mock-data";
import api from "@/lib/api";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Player } from "@/lib/mock-data";

type EditableMatch = {
  id: string;
  round: number;
  date: string;
  league?: string;
  teamHomeName: string;
  teamAwayName: string;
  status: string;
  homeScore?: number;
  awayScore?: number;
  finalized?: boolean;
  refereeId?: string;
  events?: any[];
};

function deriveUniqueTeams() {
  const set = new Map<string, string>();
  MOCK_MATCHES.forEach((m) => {
    if (m.teamHome) set.set(m.teamHome.id, m.teamHome.name);
    if (m.teamAway) set.set(m.teamAway.id, m.teamAway.name);
  });
  return Array.from(set.entries()).map(([id, name]) => ({ id, name }));
}

export default function AdminMatchesPage() {
  const router = useRouter();
  const [error, setError] = React.useState<string | null>(null);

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
  const [matches, setMatches] = React.useState(() => MOCK_MATCHES.map((m) => ({ ...m })));

  React.useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/match/list/");
        if (res.data?.matches) {
          setMatches(res.data.matches);
        }
      } catch (err) {
        setError("Backend fetch failed. Showing mock data.");
      }
    };
    fetchMatches();
  }, []);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [form, setForm] = React.useState<Partial<EditableMatch>>({});

  const referees = MOCK_USERS.filter((u) => u.role === "Referee");
  const teams = deriveUniqueTeams();
  const currentMatch = editingId ? matches.find((m) => m.id === editingId) ?? null : null;

  const getPlayersForSide = (side: "home" | "away") => {
    // Prefer currentMatch rosters when editing
    let team: any = null;
    if (currentMatch) team = side === "home" ? currentMatch.teamHome : currentMatch.teamAway;
    // If user changed the team name in the form (create or edit), try to find a matching team elsewhere
    const formTeamName = side === "home" ? form.teamHomeName : form.teamAwayName;
    if ((!team || team.name !== formTeamName) && formTeamName) {
      for (const m of MOCK_MATCHES) {
        if (m.teamHome?.name === formTeamName) { team = m.teamHome; break; }
        if (m.teamAway?.name === formTeamName) { team = m.teamAway; break; }
      }
    }
    if (!team) return [] as Player[];
    const roster: Player[] = team?.roster ? [...team.roster] : [];
    if (team?.bench) roster.push(...team.bench);
    return roster;
  };

  function startEdit(mId: string) {
    const m = matches.find((x) => x.id === mId);
    if (!m) return;
    setForm({
      id: m.id,
      round: m.round,
      date: m.date,
      league: m.league,
      teamHomeName: m.teamHome.name,
      teamAwayName: m.teamAway.name,
      status: m.status,
      homeScore: m.score ? Number((m.score.split("-")[0] || "0").trim()) : undefined,
      awayScore: m.score ? Number((m.score.split("-")[1] || "0").trim()) : undefined,
      finalized: !!m.finalized,
      refereeId: m.refereeId,
      events: m.events ?? [],
    });
    setEditingId(mId);
    setCreating(false);
  }

  function startCreate() {
    setForm({
      round: 1,
      date: new Date().toISOString().split("T")[0],
      league: "",
      teamHomeName: teams[0]?.name ?? "",
      teamAwayName: teams[1]?.name ?? "",
      status: "Pending",
      finalized: false,
      events: [],
    });
    setCreating(true);
    setEditingId(null);
  }

  async function save() {
    // Minimal validation
    if (!form.date || !form.teamHomeName || !form.teamAwayName) return;
    setError(null);

    // Map team names to ids if available
    const teamIdByName = new Map<string, string>();
    matches.forEach((m) => {
      if (m.teamHome?.name) teamIdByName.set(m.teamHome.name, m.teamHome.id);
      if (m.teamAway?.name) teamIdByName.set(m.teamAway.name, m.teamAway.id);
    });
    teams.forEach((t) => teamIdByName.set(t.name, t.id));

    const hostId = teamIdByName.get(form.teamHomeName || "");
    const awayId = teamIdByName.get(form.teamAwayName || "");

    const dateParts = form.date.split("-");
    const day = Number(dateParts[2] || 1);
    const month = Number(dateParts[1] || 1);
    const year = Number(dateParts[0] || 2025);
    const week = form.round ?? 1;
    const season = "2025/26";

    if (creating) {
      const newId = `m${matches.length + 1}`;
      const newMatch: any = {
        id: newId,
        round: form.round ?? 1,
        date: form.date,
        league: form.league,
        teamHome: { id: `auto-${form.teamHomeName}`, name: form.teamHomeName, roster: [] },
        teamAway: { id: `auto-${form.teamAwayName}`, name: form.teamAwayName, roster: [] },
        status: form.status ?? "Pending",
  score: typeof form.homeScore !== "undefined" || typeof form.awayScore !== "undefined" ? `${form.homeScore ?? 0} - ${form.awayScore ?? 0}` : undefined,
        finalized: !!form.finalized,
        refereeId: form.refereeId,
        events: form.events ?? [],
      };
      try {
        if (hostId && awayId) {
          await api.post("/admin/matches/", {
            match_id: newId,
            host_team_ID: hostId,
            away_team_ID: awayId,
            day,
            month,
            year,
            week,
            season,
            leagueID: form.league || null,
            host_team_score: form.homeScore ?? 0,
            away_team_score: form.awayScore ?? 0,
          });
        }
      } catch (err: any) {
        setError(err?.response?.data?.error || "Backend create failed; using mock only.");
      }
      const updatedList = matches.concat(newMatch);
      setMatches(updatedList);
      setCreating(false);
      setForm({});
      return;
    }

    if (editingId) {
      const idx = matches.findIndex((m) => m.id === editingId);
      if (idx === -1) return;
      const updated: any = {
        ...matches[idx],
        round: form.round ?? matches[idx].round,
        date: form.date ?? matches[idx].date,
        league: form.league,
        teamHome: { ...matches[idx].teamHome, name: form.teamHomeName ?? matches[idx].teamHome.name },
        teamAway: { ...matches[idx].teamAway, name: form.teamAwayName ?? matches[idx].teamAway.name },
        status: form.status ?? matches[idx].status,
        score: typeof form.homeScore !== "undefined" || typeof form.awayScore !== "undefined" ? `${form.homeScore ?? 0} - ${form.awayScore ?? 0}` : matches[idx].score,
        finalized: !!form.finalized,
        refereeId: form.refereeId,
        events: form.events ?? matches[idx].events,
      };
      try {
        await api.put(`/admin/matches/${editingId}/`, {
          host_team_score: form.homeScore,
          away_team_score: form.awayScore,
          day,
          month,
          year,
          week,
          season,
          leagueID: form.league,
          host_team_ID: hostId,
          away_team_ID: awayId,
        });
      } catch (err: any) {
        setError(err?.response?.data?.error || "Backend update failed; mock updated locally.");
      }
      const copy = matches.slice();
      copy[idx] = updated;
      setMatches(copy);
      setEditingId(null);
      setForm({});
    }
  }

  async function remove(id: string) {
    // Optional: not implemented in backend; just remove locally for now.
    const idx = matches.findIndex((m) => m.id === id);
    if (idx === -1) return;
    const copy = matches.slice();
    copy.splice(idx, 1);
    setMatches(copy);
    setEditingId(null);
  }

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Manage Matches</CardTitle>
          <CardDescription>Create and edit matches, assign referees, and correct finalized results.</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="mb-4 flex justify-between">
            <div />
            <div className="flex gap-2">
              <Button onClick={() => startCreate()}>Create Match</Button>
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Match</TableHead>
                <TableHead>League</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Referee</TableHead>
                <TableHead>Finalized</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.map((m) => (
                <TableRow key={m.id}>
                  <TableCell>{m.teamHome.name} vs {m.teamAway.name}</TableCell>
                  <TableCell>{m.league ?? "-"}</TableCell>
                  <TableCell>{m.date}</TableCell>
                  <TableCell>{m.status}</TableCell>
                  <TableCell>{MOCK_USERS.find((u) => u.id === m.refereeId)?.name ?? "-"}</TableCell>
                  <TableCell>{m.finalized ? "Yes" : "No"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" onClick={() => startEdit(m.id)}>Edit</Button>
                      <Button size="sm" variant="destructive" onClick={() => remove(m.id)}>Delete</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {(editingId || creating) && (
            <div className="mt-6 p-4 border rounded-md bg-white">
              <h3 className="text-lg font-semibold mb-2">{creating ? "Create Match" : `Edit ${editingId}`}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600">Round</label>
                  <Input value={form.round ?? ""} onChange={(e) => setForm({ ...form, round: Number(e.target.value) })} type="number" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Date</label>
                  <Input value={form.date ?? ""} onChange={(e) => setForm({ ...form, date: e.target.value })} type="date" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600">League</label>
                  <Input value={form.league ?? ""} onChange={(e) => setForm({ ...form, league: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Status</label>
                  <Select onValueChange={(v) => setForm({ ...form, status: v })} defaultValue={form.status ?? "Pending"}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pending">Pending</SelectItem>
                      <SelectItem value="Completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Home Team</label>
                  <Select onValueChange={(v) => setForm({ ...form, teamHomeName: v })} defaultValue={form.teamHomeName ?? ""}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select home team" />
                    </SelectTrigger>
                    <SelectContent>
                      {teams.map((t) => (
                        <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm text-gray-600">Away Team</label>
                  <Select onValueChange={(v) => setForm({ ...form, teamAwayName: v })} defaultValue={form.teamAwayName ?? ""}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select away team" />
                    </SelectTrigger>
                    <SelectContent>
                      {teams.map((t) => (
                        <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-gray-600">Home Score</label>
                    <Input value={String(typeof form.homeScore === 'number' ? form.homeScore : '')} onChange={(e) => setForm({ ...form, homeScore: e.target.value === '' ? undefined : Number(e.target.value) })} type="number" />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600">Away Score</label>
                    <Input value={String(typeof form.awayScore === 'number' ? form.awayScore : '')} onChange={(e) => setForm({ ...form, awayScore: e.target.value === '' ? undefined : Number(e.target.value) })} type="number" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-gray-600">Referee</label>
                  <Select onValueChange={(v) => setForm({ ...form, refereeId: v })} defaultValue={form.refereeId ?? ""}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Assign referee" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="d">-</SelectItem>
                      {referees.map((r) => (
                        <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm text-gray-600">Finalized</label>
                  <Select onValueChange={(v) => setForm({ ...form, finalized: v === "true" })} defaultValue={String(!!form.finalized)}>
                    <SelectTrigger className="w-full"><SelectValue placeholder="Finalized" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2">
                  <label className="block text-sm text-gray-600 mb-2">Goals</label>
                  <div className="space-y-2 mb-4">
                    {(form.events ?? []).filter((ev: any) => ev.type === "goal").map((ev: any, idx: number) => {
                      const players = getPlayersForSide(ev.team || "home");
                      return (
                        <div key={idx} className="flex gap-2 items-center">
                          <Select
                            onValueChange={(v) => {
                              const copyRaw = (form.events ?? []).slice();
                              const copy = copyRaw.map((e: any) => ({ ...e }));
                              const goals = copy.filter((e: any) => e.type === "goal");
                              const goal = goals[idx];
                              if (goal) goal.team = v as any;
                              setForm({ ...form, events: copy });
                            }}
                            defaultValue={ev.team ?? "home"}
                          >
                            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="home">Home</SelectItem>
                              <SelectItem value="away">Away</SelectItem>
                            </SelectContent>
                          </Select>

                          <Select
                            onValueChange={(v) => {
                              const copyRaw = (form.events ?? []).slice();
                              const copy = copyRaw.map((e: any) => ({ ...e }));
                              const goals = copy.filter((e: any) => e.type === "goal");
                              const goal = goals[idx];
                              if (goal) goal.playerId = v;
                              setForm({ ...form, events: copy });
                            }}
                            defaultValue={ev.playerId ?? ""}
                          >
                            <SelectTrigger className="w-64"><SelectValue placeholder="Scorer" /></SelectTrigger>
                            <SelectContent>
                              {players.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
                            </SelectContent>
                          </Select>

                          <Select
                            onValueChange={(v) => {
                              const copyRaw = (form.events ?? []).slice();
                              const copy = copyRaw.map((e: any) => ({ ...e }));
                              const goals = copy.filter((e: any) => e.type === "goal");
                              const goal = goals[idx];
                              if (goal) goal.assistId = v || undefined;
                              setForm({ ...form, events: copy });
                            }}
                            defaultValue={ev.assistId ?? ""}
                          >
                            <SelectTrigger className="w-64"><SelectValue placeholder="Assist (optional)" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="d">-</SelectItem>
                              {players.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
                            </SelectContent>
                          </Select>

                          <Button size="sm" variant="destructive" onClick={() => {
                            const copyRaw = (form.events ?? []).slice();
                            const copy = copyRaw.map((e: any) => ({ ...e }));
                            const goals = copy.filter((e: any) => e.type === "goal");
                            const goal = goals[idx];
                            const goalIndex = goal ? copy.findIndex((e: any) => e === goal) : -1;
                            if (goalIndex > -1) copy.splice(goalIndex, 1);
                            setForm({ ...form, events: copy });
                          }}>Remove</Button>
                        </div>
                      );
                    })}

                    <Button size="sm" onClick={() => {
                      const copyRaw = (form.events ?? []).slice();
                      const copy = copyRaw.map((e: any) => ({ ...e }));
                      copy.push({ type: 'goal', team: 'home', playerId: '', assistId: undefined });
                      setForm({ ...form, events: copy });
                    }}>Add Goal</Button>
                  </div>

                  <label className="block text-sm text-gray-600 mb-2">Cards</label>
                  <div className="space-y-2">
                    {(form.events ?? []).filter((ev: any) => ev.type === "card").map((ev: any, idx: number) => {
                      const players = getPlayersForSide(ev.team || 'home');
                      const copyRaw = (form.events ?? []).slice();
                      const copy = copyRaw.map((e: any) => ({ ...e }));
                      const cards = copy.filter((e: any) => e.type === 'card');
                      const card = cards[idx];
                      return (
                        <div key={idx} className="flex gap-2 items-center">
                          <Select onValueChange={(v) => {
                            if (!card) return;
                            card.team = v as any;
                            setForm({ ...form, events: copy });
                          }} defaultValue={ev.team ?? 'home'}>
                            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="home">Home</SelectItem>
                              <SelectItem value="away">Away</SelectItem>
                            </SelectContent>
                          </Select>

                          <Select onValueChange={(v) => {
                            if (!card) return;
                            card.playerId = v;
                            setForm({ ...form, events: copy });
                          }} defaultValue={ev.playerId ?? ''}>
                            <SelectTrigger className="w-64"><SelectValue placeholder="Player" /></SelectTrigger>
                            <SelectContent>
                              {players.map((p) => (<SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>))}
                            </SelectContent>
                          </Select>

                          <Select onValueChange={(v) => {
                            if (!card) return;
                            card.card = v as any;
                            setForm({ ...form, events: copy });
                          }} defaultValue={ev.card ?? 'yellow'}>
                            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="yellow">Yellow</SelectItem>
                              <SelectItem value="red">Red</SelectItem>
                            </SelectContent>
                          </Select>

                          <Button size="sm" variant="destructive" onClick={() => {
                            const idxToRemove = copy.findIndex((e: any) => e === card);
                            if (idxToRemove > -1) copy.splice(idxToRemove, 1);
                            setForm({ ...form, events: copy });
                          }}>Remove</Button>
                        </div>
                      );
                    })}

                    <Button size="sm" onClick={() => {
                      const copyRaw = (form.events ?? []).slice();
                      const copy = copyRaw.map((e: any) => ({ ...e }));
                      copy.push({ type: 'card', team: 'home', playerId: '', card: 'yellow' });
                      setForm({ ...form, events: copy });
                    }}>Add Card</Button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex gap-2 justify-end">
                <Button variant="secondary" onClick={() => { setEditingId(null); setCreating(false); setForm({}); }}>Cancel</Button>
                <Button onClick={() => save()}>Save</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
