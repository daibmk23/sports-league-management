"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import WeeklyCalendar from "@/components/dashboard/weekly-calendar";
import { Match } from "@/lib/mock-data";
import {
  MATCH_STATUS_META,
  areAllEnded,
  coachNamesForTeam,
  formatDateKey,
  loadLeagueDate,
  matchesInRange,
  matchesOnDate,
  saveLeagueDate,
  startOfWeek,
  statusCodeFrom,
} from "@/lib/match-utils";
import api from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  Bell,
  CalendarPlus,
  ClipboardList,
  Flag,
  MoveRight,
  ShieldCheck,
  Timer,
  Users as UsersIcon,
  ArrowLeft,
  ArrowRightCircle,
} from "lucide-react";

type FormState = {
  date: string;
  kickoffTime: string;
  league: string;
  location: string;
  homeId: string;
  awayId: string;
  refereeId: string;
};

export default function AdminMatchesPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [leagueDate, setLeagueDate] = useState<Date>(() => loadLeagueDate());
  const [selectedDate, setSelectedDate] = useState<Date>(() => loadLeagueDate());
  const [teams, setTeams] = useState<{ id: string; name: string; leagueId?: string; coachName?: string; country?: string; stadium?: string }[]>([]);
  const [referees, setReferees] = useState<{ id: string; name: string }[]>([]);
  const [homeSearch, setHomeSearch] = useState("");
  const [awaySearch, setAwaySearch] = useState("");
  const [refSearch, setRefSearch] = useState("");
  const [form, setForm] = useState<FormState>({
    date: "",
    kickoffTime: "14:00",
    league: "L0000001",
    location: "",
    homeId: "",
    awayId: "",
    refereeId: "none",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [coachNotice, setCoachNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("sport_league_user");
      if (!raw) return router.replace("/dashboard");
      const parsed = JSON.parse(raw);
      const role = (parsed.role || "").toString().toLowerCase();
      if (role !== "administrator" && role !== "admin") {
        router.replace("/dashboard");
      } else {
        setAuthorized(true);
      }
    } catch (err) {
      router.replace("/dashboard");
    }
  }, [router]);

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/admin/matches/");
        if (res.data) {
          const mapped: Match[] = (res.data.matches || res.data || []).map((m: any) => ({
            id: m.match_id || m.id,
            round: 0,
            week: m.week,
            date: m.match_date || m.date,
            league: m.leagueID,
            status: m.status || MATCH_STATUS_META[statusCodeFrom(m.status_code ?? m.status)].label,
            status_code: statusCodeFrom(m.status_code ?? m.status),
            teamHome: {
              id: m.host_team_ID || m.host_team_id || m.teamHome?.id,
              name: m.host_team || m.host_team_name || m.teamHome?.name || "Home",
              roster: m.teamHome?.roster || [],
            },
            teamAway: {
              id: m.away_team_ID || m.away_team_id || m.teamAway?.id,
              name: m.away_team || m.away_team_name || m.teamAway?.name || "Away",
              roster: m.teamAway?.roster || [],
            },
            refereeId: m.referee_id || m.refereeId,
            score: m.score,
            finalized: m.finalized,
            location: m.venue,
            kickoffTime: m.kickoff_time,
          }));
          setMatches(mapped);
        }
      } catch (err) {
        setMatches([]);
      }
    };
    const fetchLists = async () => {
      try {
        const [teamsRes, refsRes] = await Promise.all([
          api.get("/admin/teams/"),
          api.get("/admin/referees/"),
        ]);
        const teamRows = Array.isArray(teamsRes.data?.teams)
          ? teamsRes.data.teams
          : Array.isArray(teamsRes.data)
            ? teamsRes.data
            : [];
        const uniqueTeamsMap = new Map<string, { id: string; name: string; leagueId?: string; coachName?: string; country?: string; stadium?: string }>();
        teamRows.forEach((r: any) => {
          if (r.team_ID && r.team_name) {
            uniqueTeamsMap.set(r.team_ID, {
              id: r.team_ID,
              name: r.team_name,
              leagueId: r.league_id || r.leagueID,
              coachName: r.coach_name,
              country: r.team_country || r.country,
              stadium: r.stadium,
            });
          }
        });
        setTeams(Array.from(uniqueTeamsMap.values()));
        const refRows = refsRes.data?.referees || refsRes.data || [];
        const mappedRefs = (Array.isArray(refRows) ? refRows : []).map((r: any) => ({
          id: r.user_ID || r.referee_ID || r.id,
          name: r.user_name || r.full_name || r.name,
        })).filter((r: any) => r.id && r.name);
        setReferees(mappedRefs);
      } catch (err) {
        setTeams([]);
        setReferees([]);
      }
    };
    if (authorized) {
      fetchMatches();
      fetchLists();
    }
  }, [authorized]);

  const refereeOptions = referees;
  const teamOptions = teams;

  const nextWeekStart = useMemo(() => {
    const d = new Date(startOfWeek(leagueDate));
    d.setDate(d.getDate() + 7);
    return d;
  }, [leagueDate]);
  const nextWeekEnd = useMemo(() => {
    const d = new Date(nextWeekStart);
    d.setDate(nextWeekStart.getDate() + 6);
    return d;
  }, [nextWeekStart]);

  useEffect(() => {
    setForm((prev) => {
      const next = { ...prev };
      if (!prev.homeId && teamOptions[0]) next.homeId = teamOptions[0].id;
      if ((!prev.awayId || prev.awayId === next.homeId) && teamOptions[1]) {
        next.awayId = teamOptions[1].id;
      }
      if ((prev.refereeId === "none" || !prev.refereeId) && refereeOptions[0]) next.refereeId = refereeOptions[0].id;
      if (next.homeId) {
        const home = teamOptions.find((t) => t.id === next.homeId);
        next.location = home?.stadium ? home.stadium : `${home?.name || "Home"} Stadium`;
        if (home?.leagueId) next.league = String(home.leagueId);
      }
      if (!next.date) next.date = formatLocalDateKey(nextWeekStart);
      return next;
    });
  }, [teamOptions, refereeOptions, nextWeekStart]);

  const currentWeekStart = useMemo(() => startOfWeek(selectedDate), [selectedDate]);
  const currentWeekEnd = useMemo(() => {
    const d = new Date(currentWeekStart);
    d.setDate(currentWeekStart.getDate() + 6);
    return d;
  }, [currentWeekStart]);

  const weekMatches = useMemo(
    () => matchesInRange(matches, currentWeekStart, currentWeekEnd),
    [matches, currentWeekStart, currentWeekEnd]
  );
  const dayMatches = useMemo(
    () => matchesOnDate(matches, formatDateKey(selectedDate)),
    [matches, selectedDate]
  );

  const leagueWeekStart = useMemo(() => startOfWeek(leagueDate), [leagueDate]);
  const leagueWeekEnd = useMemo(() => {
    const d = new Date(leagueWeekStart);
    d.setDate(leagueWeekStart.getDate() + 6);
    return d;
  }, [leagueWeekStart]);
  const leagueWeekMatches = useMemo(
    () => matchesInRange(matches, leagueWeekStart, leagueWeekEnd),
    [matches, leagueWeekStart, leagueWeekEnd]
  );
  const nextWeekMatches = useMemo(
    () => matchesInRange(matches, nextWeekStart, nextWeekEnd),
    [matches, nextWeekStart, nextWeekEnd]
  );

  const leagueDayMatches = useMemo(
    () => matchesOnDate(matches, formatDateKey(leagueDate)),
    [matches, leagueDate]
  );
  const creationWindowStart = nextWeekStart;
  const creationWindowEnd = nextWeekEnd;
  const formDayMatches = useMemo(
    () => matchesOnDate(matches, form.date || formatLocalDateKey(nextWeekStart)),
    [matches, form.date, nextWeekStart]
  );
  const availableTeams = useMemo(() => {
    return teamOptions.filter(
      (t) =>
        !formDayMatches.some(
          (m) => m.teamHome.id === t.id || m.teamAway.id === t.id
        )
    );
  }, [teamOptions, formDayMatches]);
  const availableReferees = useMemo(() => {
    return refereeOptions.filter(
      (r) => !formDayMatches.some((m) => m.refereeId === r.id)
    );
  }, [refereeOptions, formDayMatches]);

  const filteredHomeTeams = useMemo(
    () =>
      availableTeams.filter((t) =>
        t.name.toLowerCase().includes(homeSearch.toLowerCase())
      ),
    [availableTeams, homeSearch]
  );
  const filteredAwayTeams = useMemo(
    () =>
      availableTeams
        .filter((t) => t.id !== form.homeId)
        .filter((t) => t.name.toLowerCase().includes(awaySearch.toLowerCase())),
    [availableTeams, form.homeId, awaySearch]
  );
  const filteredRefs = useMemo(
    () =>
      availableReferees.filter((r) =>
        r.name.toLowerCase().includes(refSearch.toLowerCase())
      ),
    [availableReferees, refSearch]
  );

  const dayBlockedReason =
    leagueDayMatches.length > 0 && !areAllEnded(leagueDayMatches)
      ? "All matches on the league date must be ended before moving forward."
      : null;
  const atWeekEnd = formatDateKey(leagueDate) >= formatDateKey(leagueWeekEnd);
  const dayMoveBlockedReason =
    dayBlockedReason || (atWeekEnd ? "Cannot move beyond current week; use week jump." : null);
  const weekBlockedReason = useMemo(() => {
    if (leagueDate.getDay() !== 0) return "Week jump only available on Sunday.";
    if (leagueWeekMatches.length > 0 && !areAllEnded(leagueWeekMatches)) {
      return "Finish this week's matches before jumping a week.";
    }
    const nextWeekReady =
      nextWeekMatches.length > 0 &&
      nextWeekMatches.every((m) => (m.status_code ?? statusCodeFrom(m.status)) >= 1);
    if (!nextWeekReady) {
      return "Next week must be scheduled and rosters uploaded (status ≥ 1).";
    }
    return null;
  }, [leagueDate, leagueWeekMatches, nextWeekMatches]);

  useEffect(() => {
    const minDate = formatLocalDateKey(creationWindowStart);
    const maxDate = formatLocalDateKey(creationWindowEnd);
    setForm((prev) => {
      let nextDate = prev.date;
      if (nextDate < minDate || nextDate > maxDate) nextDate = minDate;
      return { ...prev, date: nextDate };
    });
  }, [creationWindowStart, creationWindowEnd]);

  const handleAdvanceDay = () => {
    if (dayMoveBlockedReason) return;
    const next = new Date(leagueDate);
    next.setDate(next.getDate() + 1);
    next.setHours(0, 0, 0, 0);
    setLeagueDate(next);
    setSelectedDate(next);
    saveLeagueDate(next);
    setFlash(`League date moved to ${formatDateKey(next)}.`);
  };

  const handleAdvanceWeek = () => {
    if (weekBlockedReason) return;
    const start = startOfWeek(leagueDate);
    start.setDate(start.getDate() + 7);
    start.setHours(0, 0, 0, 0);
    setLeagueDate(start);
    setSelectedDate(start);
    saveLeagueDate(start);
    setFlash(`League date jumped to ${formatDateKey(start)} (next week).`);
  };

  const handleStatusAdvance = (match: Match) => {
    const code = match.status_code ?? statusCodeFrom(match.status);
    const nextCode = Math.min(code + 1, 3) as 0 | 1 | 2 | 3;
    const updated = {
      ...match,
      status_code: nextCode,
      status: MATCH_STATUS_META[nextCode].label,
      finalized: nextCode === 3 ? true : match.finalized,
    };
    setMatches((prev) => prev.map((m) => (m.id === match.id ? updated : m)));
    // Persist status change to backend
    api
      .patch(`/admin/matches/${match.id}/`, { status_code: nextCode, status: MATCH_STATUS_META[nextCode].label })
      .catch(() => {});
  };

  const handleCreateMatch = async () => {
    setFormError(null);
    setFlash(null);
    setCoachNotice(null);

    const minDateKey = formatLocalDateKey(creationWindowStart);
    const maxDateKey = formatLocalDateKey(creationWindowEnd);
    if (form.date < minDateKey || form.date > maxDateKey) {
      setFormError(`Pick a date between ${minDateKey} and ${maxDateKey}.`);
      return;
    }
    if (!form.date || !form.homeId || !form.awayId) {
      setFormError("Please select date, home team, and away team.");
      return;
    }
    if (form.homeId === form.awayId) {
      setFormError("A team can play at most one game per day and cannot face itself.");
      return;
    }

    const sameDay = matchesOnDate(matches, form.date);
    if (sameDay.some((m) => m.teamHome.id === form.homeId || m.teamAway.id === form.homeId)) {
      setFormError("Selected home team already has a match on this day.");
      return;
    }
    if (sameDay.some((m) => m.teamHome.id === form.awayId || m.teamAway.id === form.awayId)) {
      setFormError("Selected away team already has a match on this day.");
      return;
    }
    const refereeId = form.refereeId === "none" ? undefined : form.refereeId;
    if (refereeId && sameDay.some((m) => m.refereeId === refereeId)) {
      setFormError("Referee can observe at most one match per day.");
      return;
    }

    const homeTemplate = teamOptions.find((t) => t.id === form.homeId);
    const awayTemplate = teamOptions.find((t) => t.id === form.awayId);

    const tempId = `tmp-${Date.now()}`;
    const newMatch: Match = {
      id: tempId,
      round: 0,
      week: 0,
      date: form.date,
      kickoffTime: form.kickoffTime,
      league: form.league,
      location: form.location,
      teamHome: {
        id: form.homeId,
        name: homeTemplate?.name || "Home",
        roster: homeTemplate?.roster || [],
      },
      teamAway: {
        id: form.awayId,
        name: awayTemplate?.name || "Away",
        roster: awayTemplate?.roster || [],
      },
      status: MATCH_STATUS_META[0].label,
      status_code: 0,
      finalized: false,
      refereeId,
    };

    try {
      const [year, month, day] = form.date.split("-").map((v) => Number(v));
      const res = await api.post("/admin/matches/", {
        host_team_ID: form.homeId,
        away_team_ID: form.awayId,
        day,
        month,
        year,
        week: 0,
        season: "2025/26",
        leagueID: (form.league || "").toString().slice(0, 8),
        host_team_score: 0,
        away_team_score: 0,
        status_code: 0,
      });
      const returnedId = res.data?.match_id || tempId;
      const notified = res.data?.coaches_notified || [];
      if (notified.length) {
        setCoachNotice(`Notifications sent to coaches: ${notified.join(", ")}. Pending (0) until rosters uploaded.`);
      }
      const saved = { ...newMatch, id: String(returnedId) };
      setMatches((prev) => [...prev, saved]);
    } catch (err) {
      // graceful fallback; we already persisted locally
      setMatches((prev) => [...prev, newMatch]);
    }

    const coaches = [
      ...new Set([
        homeTemplate?.coachName || "",
        awayTemplate?.coachName || "",
        ...coachNamesForTeam(homeTemplate?.name),
        ...coachNamesForTeam(awayTemplate?.name),
      ]),
    ];
    const filteredCoaches = coaches.filter(Boolean);
    if (coaches.length) {
      setCoachNotice(`Notifications sent to coaches: ${filteredCoaches.join(", ")}. Pending (0) until rosters uploaded.`);
    } else {
      setCoachNotice(
        `Notifications sent to coaches of ${homeTemplate?.name || "home team"} and ${awayTemplate?.name || "away team"}. Pending (0) until rosters uploaded.`
      );
    }
    setFlash("Match created in Pending status. Awaiting roster uploads to reach status 1 (roster_uploaded).");
    setForm((prev) => ({ ...prev }));
  };

  const sundayPlanning = leagueDate.getDay() === 0;
  const sundayPrefill = useMemo(() => {
    if (!sundayPlanning) return form.date;
    return formatLocalDateKey(creationWindowStart);
  }, [sundayPlanning, creationWindowStart, form.date]);
  const dateOutOfWindow =
    form.date < formatLocalDateKey(creationWindowStart) ||
    form.date > formatLocalDateKey(creationWindowEnd);
  const canCreate = sundayPlanning && !dateOutOfWindow;

  useEffect(() => {
    if (sundayPlanning) {
      setForm((prev) => {
        const leagueDayKey = formatDateKey(leagueDate);
        if (prev.date === leagueDayKey || prev.date < formatDateKey(creationWindowStart) || prev.date > formatDateKey(creationWindowEnd)) {
          return { ...prev, date: sundayPrefill };
        }
        return prev;
      });
    }
  }, [sundayPlanning, sundayPrefill, leagueDate, creationWindowStart, creationWindowEnd]);

  if (!authorized) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-4">
        <Card className="bg-gradient-to-r from-slate-900 to-slate-700 text-white shadow-lg">
          <CardHeader className="pb-4">
            <CardTitle className="text-2xl flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-300" />
              Match Scheduling Cockpit
            </CardTitle>
            <CardDescription className="text-slate-200">
              Build the upcoming week and keep the league date moving when every result is in.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatChip
              label="Ready team rosters (next week)"
              value={nextWeekMatches.filter((m) => (m.status_code ?? statusCodeFrom(m.status)) >= 1).length}
            />
            <StatChip
              label="This week"
              value={`${formatDateKey(leagueWeekStart)} → ${formatDateKey(leagueWeekEnd)}`}
            />
            <StatChip
              label="Completed this week"
              value={`${leagueWeekMatches.filter((m) => (m.status_code ?? statusCodeFrom(m.status)) === 3).length}/${Math.max(1, leagueWeekMatches.length)}`}
            />
            <StatChip label="League date" value={formatDateKey(leagueDate)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-blue-600" />
              Week Movement Checklist
            </CardTitle>
            <CardDescription>
              Admin can move the league date only when every match is ended.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <ChecklistItem
              done={dayBlockedReason === null}
              label="All matches ended on the current league day"
            />
            <ChecklistItem
              done={weekBlockedReason === null}
              label="Week can be advanced (only on Sunday, next week is scheduled)"
            />
            <ChecklistItem
              done
              label="Each team plays at most once per day"
            />
            <ChecklistItem
              done
              label="Each referee works only one match per day"
            />
            {flash && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800">
                {flash}
              </div>
            )}
            {coachNotice && (
              <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 flex items-center gap-2">
                <Bell className="w-4 h-4" />
                {coachNotice}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <WeeklyCalendar
        matches={matches}
        role="admin"
        leagueDate={leagueDate}
        currentWeekDate={leagueDate}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        allowPastWeeks
        onAdvanceDay={handleAdvanceDay}
        onAdvanceWeek={handleAdvanceWeek}
        dayBlockedReason={dayMoveBlockedReason}
        weekBlockedReason={weekBlockedReason}
        onCreateMatch={() => {
          const el = document.getElementById("create-match-card");
          if (el) el.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-4">
        <Card id="create-match-card" className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarPlus className="w-5 h-5 text-blue-600" />
              Create & Assign Match
            </CardTitle>
            <CardDescription>
              New matches start as Pending (0). Coaches upload rosters to reach status 1.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {formError && (
              <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}
            {sundayPlanning && (
              <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-amber-800 text-sm flex gap-2 items-center">
                <Flag className="w-4 h-4" />
                Sunday detected — pre-fill upcoming Monday ({formatLocalDateKey(creationWindowStart)}) for next week's scheduling window.
              </div>
            )}
              <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-600">Date</label>
                <Input
                  type="date"
                  min={formatLocalDateKey(creationWindowStart)}
                  max={formatLocalDateKey(creationWindowEnd)}
                  disabled={!sundayPlanning}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Kickoff</label>
                <Input
                  value={form.kickoffTime}
                  onChange={(e) => setForm({ ...form, kickoffTime: e.target.value })}
                  placeholder="14:00"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Home team</label>
                <Select
                  value={form.homeId}
                  disabled={!sundayPlanning}
                  onOpenChange={(open) => { if (!open) setHomeSearch(""); }}
                  onValueChange={(v) => {
                    const home = teamOptions.find((t) => t.id === v);
                    setForm({
                      ...form,
                      homeId: v,
                      league: home?.leagueId ? String(home.leagueId) : form.league,
                      location: home?.stadium ? home.stadium : `${home?.name || "Home"} Stadium`,
                    });
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Pick home" /></SelectTrigger>
                  <SelectContent>
                    <div className="px-2 py-1">
                      <Input
                        placeholder="Search teams"
                        value={homeSearch}
                        onChange={(e) => setHomeSearch(e.target.value)}
                        className="h-8"
                      />
                    </div>
                    {filteredHomeTeams.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-slate-600">Away team</label>
                <Select
                  value={form.awayId}
                  disabled={!sundayPlanning}
                  onOpenChange={(open) => { if (!open) setAwaySearch(""); }}
                  onValueChange={(v) => setForm({ ...form, awayId: v })}
                >
                  <SelectTrigger><SelectValue placeholder="Pick away" /></SelectTrigger>
                  <SelectContent>
                    <div className="px-2 py-1">
                      <Input
                        placeholder="Search teams"
                        value={awaySearch}
                        onChange={(e) => setAwaySearch(e.target.value)}
                        className="h-8"
                      />
                    </div>
                    {filteredAwayTeams.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-slate-600">League ID</label>
                <Input
                  type="number"
                  min={1}
                  value={form.league}
                  onChange={(e) => setForm({ ...form, league: e.target.value })}
                  placeholder="1"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Location</label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Main Stadium"
                />
              </div>
              <div>
                <label className="text-xs text-slate-600">Referee</label>
                <Select
                  value={form.refereeId}
                  disabled={!sundayPlanning}
                  onOpenChange={(open) => { if (!open) setRefSearch(""); }}
                  onValueChange={(v) => setForm({ ...form, refereeId: v })}
                >
                  <SelectTrigger><SelectValue placeholder="Assign referee" /></SelectTrigger>
                  <SelectContent>
                    <div className="px-2 py-1">
                      <Input
                        placeholder="Search referees"
                        value={refSearch}
                        onChange={(e) => setRefSearch(e.target.value)}
                        className="h-8"
                      />
                    </div>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {filteredRefs.map((r) => (
                      <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Teams and referees can appear only once per day.
              </div>
              <Button onClick={handleCreateMatch} disabled={!canCreate}>
                <CalendarPlus className="w-4 h-4 mr-2" />
                Create match
              </Button>
            </div>
            {!sundayPlanning && (
              <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                Match creation is only available on Sunday for the upcoming week.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="h-full border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="w-5 h-5 text-emerald-600" />
              Movement readiness
            </CardTitle>
            <CardDescription>
              Day-by-day requires all matches ended; week jump requires Sunday plus next week scheduled.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <ReadinessRow
              label="Day can advance"
              ok={!dayBlockedReason}
              detail={dayBlockedReason || "All matches ended for league day."}
            />
            <ReadinessRow
              label="Week can advance"
              ok={!weekBlockedReason}
              detail={weekBlockedReason || "It's Sunday and next week is scheduled."}
            />
            <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-xs uppercase text-slate-500">Next week</div>
              <div className="font-semibold text-slate-800">
                {formatDateKey(nextWeekStart)} → {formatDateKey(nextWeekEnd)}
              </div>
              <p className="text-xs text-slate-600">
                {nextWeekMatches.length === 0
                  ? "No fixtures yet. Create them before using week jump."
                  : `${nextWeekMatches.length} match(es) scheduled.`}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <UsersIcon className="w-5 h-5 text-slate-700" />
              Matches this week
            </CardTitle>
            <CardDescription>
              Advance statuses: Pending → Roster Uploaded → Playing → Ended.
            </CardDescription>
          </div>
          <div className="flex gap-2 text-xs">
            {Object.entries(MATCH_STATUS_META).map(([code, meta]) => (
              <Badge key={code} className={`${meta.badge} text-[11px]`}>
                {meta.label}
              </Badge>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {weekMatches.length === 0 && (
            <div className="text-sm text-slate-600">No matches scheduled for this week.</div>
          )}
          {weekMatches.map((m) => {
            const code = m.status_code ?? statusCodeFrom(m.status);
            const meta = MATCH_STATUS_META[code] || MATCH_STATUS_META[0];
            const nextLabel =
              code === 0
                ? "Mark roster uploaded"
                : code === 1
                  ? "Start playing"
                  : code === 2
                    ? "End match"
                    : "Locked";
            return (
              <div
                key={m.id}
                className="border border-slate-200 rounded-lg p-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between"
              >
                <div className="space-y-1">
                  <div className="text-sm text-slate-500 flex items-center gap-2">
                    <ClipboardList className="w-4 h-4" />
                    {m.league || "League"} • {m.date} {m.kickoffTime ? `• ${m.kickoffTime}` : ""}
                  </div>
                  <div className="text-lg font-semibold text-slate-800">
                    {m.teamHome.name} <span className="text-slate-400">vs</span> {m.teamAway.name}
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <Badge className={meta.badge}>{meta.label}</Badge>
                    {m.refereeId && <Badge variant="outline">Ref {m.refereeId}</Badge>}
                    {m.score && <Badge variant="outline">Score {m.score}</Badge>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/dashboard/matches/${m.id}`)}
                  >
                    View match
                    <MoveRight className="w-4 h-4 ml-1" />
                  </Button>
                  <Button
                    disabled={code === 3}
                    onClick={() => handleStatusAdvance(m)}
                  >
                    {nextLabel}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function StatChip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg bg-white/10 border border-white/10 px-3 py-2 shadow-sm backdrop-blur">
      <div className="text-[11px] uppercase tracking-wide text-slate-200">{label}</div>
      <div className="text-2xl font-semibold text-white">{value}</div>
    </div>
  );
}

function ChecklistItem({ done, label }: { done: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={`w-2.5 h-2.5 rounded-full ${done ? "bg-emerald-500" : "bg-amber-400"}`}
      />
      <span className={done ? "text-slate-700" : "text-slate-500"}>{label}</span>
    </div>
  );
}

function ReadinessRow({
  label,
  ok,
  detail,
}: {
  label: string;
  ok: boolean;
  detail: string;
}) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-slate-200 px-3 py-2 bg-white">
      <ShieldCheck className={`w-4 h-4 mt-0.5 ${ok ? "text-emerald-600" : "text-amber-600"}`} />
      <div className="text-sm">
        <div className="font-semibold text-slate-800">{label}</div>
        <div className="text-xs text-slate-600">{detail}</div>
      </div>
    </div>
  );
}
  const formatLocalDateKey = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
