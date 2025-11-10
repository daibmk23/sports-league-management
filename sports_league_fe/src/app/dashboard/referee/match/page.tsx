// src/app/referee/match/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { MOCK_MATCHES, type Match, type Player } from "@/lib/mock-data";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";

type EventType = "goal" | "assist" | "card" | "substitution" | "injury" | "throw in" | "corner";
type TeamSide = "home" | "away";

type BaseEvent = {
  id: string;
  time: number;
  type: EventType;
};

type GoalEvent = BaseEvent & {
  type: "goal";
  teamSide: TeamSide;
  playerId: string;
};

type ThrowInEvent = BaseEvent & {
  type: "throw in";
  teamSide: TeamSide;
  playerId: string;
};

type CornerEvent = BaseEvent & {
  type: "corner";
  teamSide: TeamSide;
  playerId: string;
};

type AssistEvent = BaseEvent & {
  type: "assist";
  teamSide: TeamSide;
  assistingPlayerId: string;
  targetPlayerId: string;
};

type CardEvent = BaseEvent & {
  type: "card";
  teamSide: TeamSide;
  playerId: string;
  cardType: "yellow" | "red" | "second-yellow";
};

type SubEvent = BaseEvent & {
  type: "substitution";
  teamSide: TeamSide;
  outPlayerId: string;
  inPlayerId: string;
};

type InjuryEvent = BaseEvent & {
  type: "injury";
  teamSide: TeamSide;
  playerId: string;
};

type MatchEvent =
  | GoalEvent
  | AssistEvent
  | CardEvent
  | SubEvent
  | InjuryEvent
  | ThrowInEvent
  | CornerEvent;

export default function RefereeMatchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const matchId = searchParams.get("matchId") || "";

  const match = useMemo<Match | undefined>(() => {
    return MOCK_MATCHES.find((m) => m.id === matchId);
  }, [matchId]);

  // events
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const lastTime = events.length ? events[events.length - 1].time : 0;

  // active/bench per team
  const [homeActive, setHomeActive] = useState<Player[]>([]);
  const [homeBench, setHomeBench] = useState<Player[]>([]);
  const [awayActive, setAwayActive] = useState<Player[]>([]);
  const [awayBench, setAwayBench] = useState<Player[]>([]);

  // re-init when match changes
  useEffect(() => {
    if (match) {
      const homeRoster = match.teamHome.roster || [];
      const awayRoster = match.teamAway.roster || [];
      setHomeActive(homeRoster.slice(0, 11));
      setHomeBench(homeRoster.slice(11));
      setAwayActive(awayRoster.slice(0, 11));
      setAwayBench(awayRoster.slice(11));
    } else {
      setHomeActive([]);
      setHomeBench([]);
      setAwayActive([]);
      setAwayBench([]);
    }
    // also clear events when changing match
    setEvents([]);
  }, [match]);

  // modal open only if we have match
  const [open, setOpen] = useState(false);

  // form
  const [formTime, setFormTime] = useState<string>("");
  const [formType, setFormType] = useState<EventType>("goal");
  const [formTeamSide, setFormTeamSide] = useState<TeamSide>("home");

  const [goalPlayer, setGoalPlayer] = useState<string>("");
  const [throwInPlayer, setThrowInPlayer] = useState<string>("");
  const [cornerPlayer, setCornerPlayer] = useState<string>("");
  const [assistPlayer, setAssistPlayer] = useState<string>("");
  const [assistTarget, setAssistTarget] = useState<string>("");
  const [cardPlayer, setCardPlayer] = useState<string>("");
  const [cardType, setCardType] = useState<"yellow" | "red" | "second-yellow">(
    "yellow"
  );
  const [subOut, setSubOut] = useState<string>("");
  const [subIn, setSubIn] = useState<string>("");
  const [injuryPlayer, setInjuryPlayer] = useState<string>("");

  const getTeamPlayers = (side: TeamSide) => {
    if (side === "home") {
      return { active: homeActive, bench: homeBench };
    }
    return { active: awayActive, bench: awayBench };
  };

  const handleAddEvent = () => {
    if (!match) return;
    const timeNum = Number(formTime);
    if (Number.isNaN(timeNum) || timeNum < 0) {
      alert("Time must be a non-negative number.");
      return;
    }
    if (timeNum < lastTime) {
      alert(`Time must be ≥ previous event time (${lastTime}).`);
      return;
    }
    const id = `e-${events.length + 1}`;

    if (formType === "goal") {
      if (!goalPlayer) {
        alert("Select player who scored.");
        return;
      }
      const ev: GoalEvent = {
        id,
        time: timeNum,
        type: "goal",
        teamSide: formTeamSide,
        playerId: goalPlayer,
      };
      setEvents((prev) => [...prev, ev]);
    } else if (formType === "assist") {
      if (!assistPlayer || !assistTarget) {
        alert("Select assisting and target players.");
        return;
      }
      const ev: AssistEvent = {
        id,
        time: timeNum,
        type: "assist",
        teamSide: formTeamSide,
        assistingPlayerId: assistPlayer,
        targetPlayerId: assistTarget,
      };
      setEvents((prev) => [...prev, ev]);
    } else if (formType === "card") {
      if (!cardPlayer) {
        alert("Select player for the card.");
        return;
      }
      const ev: CardEvent = {
        id,
        time: timeNum,
        type: "card",
        teamSide: formTeamSide,
        playerId: cardPlayer,
        cardType,
      };
      setEvents((prev) => [...prev, ev]);
    } else if (formType === "substitution") {
      if (!subOut || !subIn) {
        alert("Select both players.");
        return;
      }
      const ev: SubEvent = {
        id,
        time: timeNum,
        type: "substitution",
        teamSide: formTeamSide,
        outPlayerId: subOut,
        inPlayerId: subIn,
      };
      setEvents((prev) => [...prev, ev]);

      // swap in state
      if (formTeamSide === "home") {
        setHomeActive((prev) =>
          prev.map((p) =>
            p.id === subOut ? (homeBench.find((b) => b.id === subIn) as Player) : p
          )
        );
        setHomeBench((prev) => {
          const filtered = prev.filter((p) => p.id !== subIn);
          const outPlayer = homeActive.find((p) => p.id === subOut);
          return outPlayer ? [...filtered, outPlayer] : filtered;
        });
      } else {
        setAwayActive((prev) =>
          prev.map((p) =>
            p.id === subOut ? (awayBench.find((b) => b.id === subIn) as Player) : p
          )
        );
        setAwayBench((prev) => {
          const filtered = prev.filter((p) => p.id !== subIn);
          const outPlayer = awayActive.find((p) => p.id === subOut);
          return outPlayer ? [...filtered, outPlayer] : filtered;
        });
      }
    } else if (formType === "injury") {
      if (!injuryPlayer) {
        alert("Select injured player.");
        return;
      }
      const ev: InjuryEvent = {
        id,
        time: timeNum,
        type: "injury",
        teamSide: formTeamSide,
        playerId: injuryPlayer,
      };
      setEvents((prev) => [...prev, ev]);
    } else if (formType === "throw in"){
      if (!throwInPlayer) {
        alert("Select player who threw in.");
        return;
      }
      const ev: ThrowInEvent = {
        id,
        time: timeNum,
        type: "throw in",
        teamSide: formTeamSide,
        playerId: throwInPlayer,
      };
      setEvents((prev) => [...prev, ev]);
    } else if (formType === "corner"){
      if (!cornerPlayer) {
        alert("Select player who made corner.");
        return;
      }
      const ev: CornerEvent = {
        id,
        time: timeNum,
        type: "corner",
        teamSide: formTeamSide,
        playerId: throwInPlayer,
      };
      setEvents((prev) => [...prev, ev]);
    }

    // keep current minute as default for next
    setFormTime(String(timeNum));
  };

  const handleSubmitAll = () => {
    if (!match) return;
    console.log("Submitting events for match:", match.id, events);
    alert("Events ready to send to backend. Check console.");
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => router.push("/dashboard/referee")}>
          ← Back to referee dashboard
        </Button>

        {!match ? (
          <Card>
            <CardHeader>
              <CardTitle>No match selected</CardTitle>
              <CardDescription>
                Open as <code>/referee/match?matchId=m1</code> from your dashboard.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>
                    {match.teamHome.name} vs {match.teamAway.name}
                  </CardTitle>
                  <CardDescription>
                    Match ID: {match.id} • Date: {match.date} • Status:{" "}
                    {match.status}
                  </CardDescription>
                </div>
                <Button onClick={() => setOpen(true)}>Add event</Button>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recorded events</CardTitle>
                <CardDescription>
                  These will be sent to backend after finalization.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Time</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Team</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {events.map((ev) => {
                      const teamName =
                        ev.teamSide === "home"
                          ? match.teamHome.name
                          : match.teamAway.name;
                      return (
                        <TableRow key={ev.id}>
                          <TableCell>{ev.time}'</TableCell>
                          <TableCell>{ev.type}</TableCell>
                          <TableCell>{teamName}</TableCell>
                          <TableCell>
                            {ev.type === "goal" && <>scorer: {ev.playerId}</>}
                            {ev.type === "assist" && (
                              <>
                                assister: {ev.assistingPlayerId} → scorer:{" "}
                                {ev.targetPlayerId}
                              </>
                            )}
                            {ev.type === "card" && (
                              <>
                                player: {ev.playerId} ({ev.cardType})
                              </>
                            )}
                            {ev.type === "substitution" && (
                              <>
                                out: {ev.outPlayerId} in: {ev.inPlayerId}
                              </>
                            )}
                            {ev.type === "injury" && <>player: {ev.playerId}</>}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                    {events.length === 0 && (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-center py-6 text-muted-foreground"
                        >
                          No events yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <Button
                  className="mt-4"
                  onClick={handleSubmitAll}
                  disabled={!events.length}
                >
                  Submit all to backend
                </Button>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {open && match && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add match event</h2>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
                ✕
              </Button>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                Time (minute) — must be ≥ {lastTime}
              </label>
              <Input
                type="number"
                min={0}
                value={formTime}
                onChange={(e) => setFormTime(e.target.value)}
                placeholder="e.g. 23"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Event type</label>
              <Select
                value={formType}
                onValueChange={(val) => setFormType(val as EventType)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="goal">Goal</SelectItem>
                  <SelectItem value="throw in">Throw in</SelectItem>
                  <SelectItem value="corner">Corner</SelectItem>
                  <SelectItem value="assist">Assist</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="substitution">Substitution</SelectItem>
                  <SelectItem value="injury">Injury</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Team</label>
              <Select
                value={formTeamSide}
                onValueChange={(val) => setFormTeamSide(val as TeamSide)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="home">{match.teamHome.name}</SelectItem>
                  <SelectItem value="away">{match.teamAway.name}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* dynamic */}
            {formType === "goal" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Player who scored</label>
                <Select value={goalPlayer} onValueChange={setGoalPlayer}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select player" />
                  </SelectTrigger>
                  <SelectContent>
                    {getTeamPlayers(formTeamSide).active.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        #{p.number} {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {formType === "assist" && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Assisting player</label>
                  <Select value={assistPlayer} onValueChange={setAssistPlayer}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select assisting player" />
                    </SelectTrigger>
                    <SelectContent>
                      {getTeamPlayers(formTeamSide).active.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          #{p.number} {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Player to whom was assisted
                  </label>
                  <Select value={assistTarget} onValueChange={setAssistTarget}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select target player" />
                    </SelectTrigger>
                    <SelectContent>
                      {getTeamPlayers(formTeamSide).active.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          #{p.number} {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {formType === "card" && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Player</label>
                  <Select value={cardPlayer} onValueChange={setCardPlayer}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select player" />
                    </SelectTrigger>
                    <SelectContent>
                      {getTeamPlayers(formTeamSide).active.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          #{p.number} {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Card type</label>
                  <Select value={cardType} onValueChange={(v) => setCardType(v as any)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="yellow">Yellow</SelectItem>
                      <SelectItem value="second-yellow">Second yellow</SelectItem>
                      <SelectItem value="red">Red</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {formType === "substitution" && (
              <>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Player out (active)</label>
                  <Select value={subOut} onValueChange={setSubOut}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select player to change" />
                    </SelectTrigger>
                    <SelectContent>
                      {getTeamPlayers(formTeamSide).active.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          #{p.number} {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Player in (bench)</label>
                  <Select value={subIn} onValueChange={setSubIn}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select player from bench" />
                    </SelectTrigger>
                    <SelectContent>
                      {getTeamPlayers(formTeamSide).bench.length === 0 && (
                        <SelectItem value="__none" disabled>
                          No bench players
                        </SelectItem>
                      )}
                      {getTeamPlayers(formTeamSide).bench.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          #{p.number} {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {formType === "injury" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Injured player</label>
                <Select value={injuryPlayer} onValueChange={setInjuryPlayer}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select player" />
                  </SelectTrigger>
                  <SelectContent>
                    {getTeamPlayers(formTeamSide).active.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        #{p.number} {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {formType === "throw in" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Player who threw in</label>
                <Select value={goalPlayer} onValueChange={setThrowInPlayer}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select player" />
                  </SelectTrigger>
                  <SelectContent>
                    {getTeamPlayers(formTeamSide).active.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        #{p.number} {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {formType === "corner" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Player who cornored</label>
                <Select value={goalPlayer} onValueChange={setCornerPlayer}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select player" />
                  </SelectTrigger>
                  <SelectContent>
                    {getTeamPlayers(formTeamSide).active.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        #{p.number} {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddEvent}>Add event</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
