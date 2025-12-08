"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Match } from "@/lib/mock-data";
import {
  areAllEnded,
  formatDateKey,
  getWeekDays,
  MATCH_STATUS_META,
  normalizeMatches,
  statusLabelFrom,
  startOfWeek,
} from "@/lib/match-utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarDays, Clock, Shield, ShieldCheck, AlertTriangle, ArrowLeft, ArrowRightCircle } from "lucide-react";

type WeeklyCalendarProps = {
  matches: Match[];
  role: "admin" | "coach" | "referee" | "player" | "medical_staff";
  selectedDate: Date;
  onSelectDate: (d: Date) => void;
  leagueDate?: Date;
  focusTeam?: string;
  focusRefereeId?: string;
  onViewMatch?: (match: Match) => void;
  onRosterUpload?: (match: Match) => void;
  onAdvanceDay?: () => void;
  onAdvanceWeek?: () => void;
  dayBlockedReason?: string | null;
  weekBlockedReason?: string | null;
  onCreateMatch?: () => void;
  allowPastWeeks?: boolean;
  currentWeekDate?: Date;
};

const dayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function statusBadge(match: Match) {
  const code = match.status_code ?? 0;
  const meta = MATCH_STATUS_META[code] || MATCH_STATUS_META[0];
  return (
    <Badge className={`${meta.badge} flex items-center gap-1`}>
      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
      {statusLabelFrom(code, match.status)}
    </Badge>
  );
}

function keyForDate(d: Date) {
  return formatDateKey(d);
}

export default function WeeklyCalendar({
  matches,
  role,
  selectedDate,
  onSelectDate,
  leagueDate,
  focusTeam,
  focusRefereeId,
  onViewMatch,
  onRosterUpload,
  onAdvanceDay,
  onAdvanceWeek,
  dayBlockedReason,
  weekBlockedReason,
  onCreateMatch,
  allowPastWeeks = false,
  currentWeekDate,
}: WeeklyCalendarProps) {
  const router = useRouter();
  const normalized = React.useMemo(() => {
    return normalizeMatches(matches).filter((m) => {
      if (focusTeam) {
        return m.teamHome.name === focusTeam || m.teamAway.name === focusTeam;
      }
      if (focusRefereeId) {
        return m.refereeId === focusRefereeId;
      }
      return true;
    });
  }, [matches, focusTeam, focusRefereeId]);

  const grouped = React.useMemo(() => {
    const map: Record<string, Match[]> = {};
    normalized.forEach((m) => {
      if (!map[m.date]) map[m.date] = [];
      map[m.date].push(m);
    });
    return map;
  }, [normalized]);

  const baseDate = React.useMemo(
    () => currentWeekDate || leagueDate || new Date(),
    [currentWeekDate, leagueDate]
  );
  const baseWeekStart = React.useMemo(() => startOfWeek(baseDate), [baseDate]);
  const [weekOffset, setWeekOffset] = React.useState(0);

  React.useEffect(() => {
    // Reset viewing offset when the anchor week changes.
    setWeekOffset(0);
  }, [formatDateKey(baseWeekStart)]);

  const viewWeekStart = React.useMemo(() => {
    const d = new Date(baseWeekStart);
    d.setDate(baseWeekStart.getDate() + weekOffset * 7);
    return d;
  }, [baseWeekStart, weekOffset]);

  const viewWeekEnd = React.useMemo(() => {
    const d = new Date(viewWeekStart);
    d.setDate(viewWeekStart.getDate() + 6);
    return d;
  }, [viewWeekStart]);

  React.useEffect(() => {
    // Keep the selected day within the visible week.
    if (selectedDate < viewWeekStart || selectedDate > viewWeekEnd) {
      onSelectDate(viewWeekStart);
    }
  }, [viewWeekStart, viewWeekEnd, selectedDate, onSelectDate]);

  const weekDays = React.useMemo(() => getWeekDays(viewWeekStart), [viewWeekStart]);
  const selectedDayKey = keyForDate(selectedDate);
  const selectedMatches = grouped[selectedDayKey] || [];

  const atCurrentWeek = formatDateKey(viewWeekStart) === formatDateKey(baseWeekStart);
  const handlePrevWeekView = () => {
    if (!allowPastWeeks) return;
    setWeekOffset((o) => o - 1);
  };
  const handleNextWeekView = () => {
    if (!allowPastWeeks) return;
    setWeekOffset((o) => Math.min(0, o + 1));
  };

  const renderActions = (match: Match) => {
    const isCoachMatch = focusTeam
      ? match.teamHome.name === focusTeam || match.teamAway.name === focusTeam
      : false;
    const isCoachEligible = role === "coach" && isCoachMatch && (match.status_code ?? 0) === 0;

    return (
      <div className="flex gap-2">
        {isCoachEligible && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onRosterUpload?.(match)}
          >
            Upload Roster
          </Button>
        )}
        <Button
          size="sm"
          onClick={() =>
            onViewMatch
              ? onViewMatch(match)
              : router.push(`/dashboard/matches/${match.id}`)
          }
        >
          View Match
          <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    );
  };

  return (
    <Card className="border-slate-200 shadow-sm">
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarDays className="w-5 h-5 text-blue-600" />
            Weekly Match Calendar
          </CardTitle>
          <p className="text-sm text-slate-500">
            Tap a day to see fixtures. Admin controls are only available to administrators.
          </p>
        </div>
        {(allowPastWeeks || (onAdvanceDay && onAdvanceWeek)) && (
          <div className="flex flex-wrap gap-2">
            {allowPastWeeks && (
              <>
                <Button size="sm" variant="outline" onClick={handlePrevWeekView}>
                  <ArrowLeft className="w-4 h-4 mr-1" /> Prev week
                </Button>
                {!atCurrentWeek && (
                  <Button size="sm" variant="outline" onClick={handleNextWeekView}>
                    Next week <ArrowRightCircle className="w-4 h-4 ml-1" />
                  </Button>
                )}
              </>
            )}
            {onAdvanceDay && onAdvanceWeek && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onAdvanceDay}
                  disabled={!!dayBlockedReason}
                >
                  Move One Day
                </Button>
                <Button
                  size="sm"
                  className="bg-blue-600"
                  onClick={onAdvanceWeek}
                  disabled={!!weekBlockedReason}
                >
                  Move One Week
                </Button>
              </>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const key = keyForDate(day);
            const dayMatches = grouped[key] || [];
            const isSelected = key === selectedDayKey;
            const isLeagueDay = leagueDate && key === formatDateKey(leagueDate);
            const ended = areAllEnded(dayMatches);
            return (
              <button
                key={key}
                onClick={() => onSelectDate(day)}
                className={`rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? "border-blue-500 ring-2 ring-blue-100 bg-blue-50"
                    : "border-slate-200 hover:border-blue-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase text-slate-500 font-semibold">
                    {dayFormatter.format(day)}
                  </span>
                  {isLeagueDay && (
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  )}
                </div>
                <div className="text-lg font-bold text-slate-800">
                  {dateFormatter.format(day)}
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="w-4 h-4" />
                  <span>{dayMatches.length} match{dayMatches.length === 1 ? "" : "es"}</span>
                </div>
                <div className="mt-2 flex items-center gap-1">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      ended && dayMatches.length > 0 ? "bg-emerald-500" : "bg-slate-300"
                    }`}
                  />
                  <span className="text-[11px] text-slate-600">
                    {dayMatches.length === 0
                      ? "No fixtures"
                      : ended
                        ? "All ended"
                        : "In progress"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-3 items-center text-xs text-slate-600">
          <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-slate-100 text-slate-700">
            <Shield className="w-4 h-4" />
            League day: {leagueDate ? formatDateKey(leagueDate) : "not set"}
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-slate-100 text-slate-700">
            <CalendarDays className="w-4 h-4" />
            Viewing: {formatDateKey(viewWeekStart)} → {formatDateKey(viewWeekEnd)}
          </div>
          {dayBlockedReason && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-amber-100 text-amber-800">
              <AlertTriangle className="w-4 h-4" />
              {dayBlockedReason}
            </div>
          )}
          {weekBlockedReason && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-amber-100 text-amber-800">
              <AlertTriangle className="w-4 h-4" />
              {weekBlockedReason}
            </div>
          )}
          {onCreateMatch && role === "admin" && (
            <Button size="sm" variant="outline" onClick={onCreateMatch}>
              Schedule new match
            </Button>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-inner">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="text-sm text-slate-500">Matches on</div>
              <div className="text-xl font-semibold text-slate-800">
                {dateFormatter.format(selectedDate)}
              </div>
            </div>
            <div className="flex gap-2">
              {Object.entries(MATCH_STATUS_META).map(([code, meta]) => (
                <Badge key={code} className={`${meta.badge} text-[11px]`}>
                  {meta.label}
                </Badge>
              ))}
            </div>
          </div>

          {selectedMatches.length === 0 ? (
            <div className="text-sm text-slate-500">No matches scheduled for this day.</div>
          ) : (
            <div className="space-y-3">
              {selectedMatches.map((match) => (
                <div
                  key={match.id}
                  className="rounded-lg border border-slate-200 p-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays className="w-4 h-4" />
                      <span>{match.league || "League TBD"}</span>
                      {match.kickoffTime && (
                        <>
                          <span>•</span>
                          <span>{match.kickoffTime}</span>
                        </>
                      )}
                      {match.location && (
                        <>
                          <span>•</span>
                          <span>{match.location}</span>
                        </>
                      )}
                    </div>
                    <div className="text-lg font-semibold text-slate-800">
                      {match.teamHome.name} <span className="text-slate-400">vs</span> {match.teamAway.name}
                    </div>
                    <div className="flex items-center gap-2">
                      {statusBadge(match)}
                      {match.refereeId && (
                        <Badge variant="outline">Referee {match.refereeId}</Badge>
                      )}
                    </div>
                  </div>
                  {renderActions(match)}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
