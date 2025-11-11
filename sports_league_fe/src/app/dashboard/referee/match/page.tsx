"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { MOCK_MATCHES, type Match, type Player, addInjury, addSuspension } from "@/lib/mock-data";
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

type EventType =
  | "goal"
  | "assist"
  | "card"
  | "substitution"
  | "injury"
  | "throw in"
  | "corner";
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

  // helper: start squads from match data
  const initSquadsFromMatch = (m: Match) => {
    const homeRoster = m.teamHome.roster || [];
    const awayRoster = m.teamAway.roster || [];

    // 👇 THIS is the important part: use bench from mock-data if exists
    const initialHomeActive = homeRoster.slice(0, 11);
    const initialHomeBench =
      m.teamHome.bench && m.teamHome.bench.length > 0
        ? [...m.teamHome.bench]
        : homeRoster.slice(11);

    const initialAwayActive = awayRoster.slice(0, 11);
    const initialAwayBench =
      m.teamAway.bench && m.teamAway.bench.length > 0
        ? [...m.teamAway.bench]
        : awayRoster.slice(11);

    setHomeActive(initialHomeActive);
    setHomeBench(initialHomeBench);
    setAwayActive(initialAwayActive);
    setAwayBench(initialAwayBench);
  };

  // re-apply substitutions over a base squad
  const applyEventsToSquads = (
    m: Match,
    evs: MatchEvent[]
  ): {
    homeActive: Player[];
    homeBench: Player[];
    awayActive: Player[];
    awayBench: Player[];
  } => {
    const homeRoster = m.teamHome.roster || [];
    const awayRoster = m.teamAway.roster || [];

    let homeActive = homeRoster.slice(0, 11);
    let homeBench =
      m.teamHome.bench && m.teamHome.bench.length > 0
        ? [...m.teamHome.bench]
        : homeRoster.slice(11);

    let awayActive = awayRoster.slice(0, 11);
    let awayBench =
      m.teamAway.bench && m.teamAway.bench.length > 0
        ? [...m.teamAway.bench]
        : awayRoster.slice(11);

    // only substitutions change squad
    for (const ev of evs) {
      if (ev.type === "substitution") {
        if (ev.teamSide === "home") {
          const outIdx = homeActive.findIndex((p) => p.id === ev.outPlayerId);
          const inIdx = homeBench.findIndex((p) => p.id === ev.inPlayerId);
          if (outIdx !== -1 && inIdx !== -1) {
            const outPlayer = homeActive[outIdx];
            const inPlayer = homeBench[inIdx];
            homeActive[outIdx] = inPlayer;
            homeBench.splice(inIdx, 1);
            homeBench.push(outPlayer);
          }
        } else {
          const outIdx = awayActive.findIndex((p) => p.id === ev.outPlayerId);
          const inIdx = awayBench.findIndex((p) => p.id === ev.inPlayerId);
          if (outIdx !== -1 && inIdx !== -1) {
            const outPlayer = awayActive[outIdx];
            const inPlayer = awayBench[inIdx];
            awayActive[outIdx] = inPlayer;
            awayBench.splice(inIdx, 1);
            awayBench.push(outPlayer);
          }
        }
      }
    }

    return { homeActive, homeBench, awayActive, awayBench };
  };

  // re-init when match changes
  useEffect(() => {
    if (match) {
      initSquadsFromMatch(match);
    } else {
      setHomeActive([]);
      setHomeBench([]);
      setAwayActive([]);
      setAwayBench([]);
    }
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
  const [cardType, setCardType] = useState<
    "yellow" | "red" | "second-yellow"
  >("yellow");
  const [subOut, setSubOut] = useState<string>("");
  const [subIn, setSubIn] = useState<string>("");
  const [injuryPlayer, setInjuryPlayer] = useState<string>("");

  const getTeamPlayers = (side: TeamSide) => {
    if (side === "home") {
      return { active: homeActive, bench: homeBench };
    }
    return { active: awayActive, bench: awayBench };
  };

  // show real names in table
  const getPlayerLabel = (side: TeamSide, playerId: string) => {
    const { active, bench } = getTeamPlayers(side);
    const all = [...active, ...(bench || [])];
    const p = all.find((pl) => pl.id === playerId);
    if (!p) return playerId;
    return `#${p.number} ${p.name}`;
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

    let newEvent: MatchEvent | null = null;

    if (formType === "goal") {
      if (!goalPlayer) {
        alert("Select player who scored.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "goal",
        teamSide: formTeamSide,
        playerId: goalPlayer,
      };
    } else if (formType === "assist") {
      if (!assistPlayer || !assistTarget) {
        alert("Select assisting and target players.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "assist",
        teamSide: formTeamSide,
        assistingPlayerId: assistPlayer,
        targetPlayerId: assistTarget,
      };
    } else if (formType === "card") {
      if (!cardPlayer) {
        alert("Select player for the card.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "card",
        teamSide: formTeamSide,
        playerId: cardPlayer,
        cardType,
      };
    } else if (formType === "substitution") {
      if (!subOut || !subIn) {
        alert("Select both players.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "substitution",
        teamSide: formTeamSide,
        outPlayerId: subOut,
        inPlayerId: subIn,
      };
    } else if (formType === "injury") {
      if (!injuryPlayer) {
        alert("Select injured player.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "injury",
        teamSide: formTeamSide,
        playerId: injuryPlayer,
      };
    } else if (formType === "throw in") {
      if (!throwInPlayer) {
        alert("Select player who threw in.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "throw in",
        teamSide: formTeamSide,
        playerId: throwInPlayer,
      };
    } else if (formType === "corner") {
      if (!cornerPlayer) {
        alert("Select player who made corner.");
        return;
      }
      newEvent = {
        id,
        time: timeNum,
        type: "corner",
        teamSide: formTeamSide,
        playerId: cornerPlayer,
      };
    }

    if (!newEvent) return;

    // add event, then recompute squads if needed
    const newEvents = [...events, newEvent];
    setEvents(newEvents);

    // Persist injury / suspension records to the runtime mock store so the
    // incidents dashboard can display them. These helpers also update
    // MOCK_PLAYER_STATS.status where applicable.
    if (newEvent.type === "injury") {
      try {
        const today = new Date().toISOString().split("T")[0];
        const playerLabel = getPlayerLabel(newEvent.teamSide, newEvent.playerId);
        addInjury({
          id: `inj-${Date.now()}`,
          playerId: newEvent.playerId,
          name: playerLabel,
          team: newEvent.teamSide === "home" ? match.teamHome.name : match.teamAway.name,
          severity: "moderate",
          date: today,
          matchId: match.id,
        });
      } catch (err) {
        // don't block UI on mock persistence failures
        console.warn("failed to record injury", err);
      }
    }

    if (newEvent.type === "card") {
      // auto-create a suspension record for red cards / second-yellow
      if (newEvent.cardType === "red" || newEvent.cardType === "second-yellow") {
        try {
          const today = new Date().toISOString().split("T")[0];
          const playerLabel = getPlayerLabel(newEvent.teamSide, newEvent.playerId);
          addSuspension({
            id: `sus-${Date.now()}`,
            playerId: newEvent.playerId,
            name: playerLabel,
            team: newEvent.teamSide === "home" ? match.teamHome.name : match.teamAway.name,
            reason: "card",
            startDate: today,
            endDate: null,
            notes: `Auto suspension due to ${newEvent.cardType}`,
          });
        } catch (err) {
          console.warn("failed to record suspension", err);
        }
      }
    }

    // if it was substitution, rebuild squads from all events
    if (newEvent.type === "substitution") {
      const squads = applyEventsToSquads(match, newEvents);
      setHomeActive(squads.homeActive);
      setHomeBench(squads.homeBench);
      setAwayActive(squads.awayActive);
      setAwayBench(squads.awayBench);
    }

    setFormTime(String(timeNum));
  };

  // delete last event and rebuild squads so bench stays correct
  const handleDeleteLastEvent = () => {
    if (!events.length || !match) return;
    const newEvents = events.slice(0, -1);
    setEvents(newEvents);

    // rebuild squads from scratch based on remaining events
    const squads = applyEventsToSquads(match, newEvents);
    setHomeActive(squads.homeActive);
    setHomeBench(squads.homeBench);
    setAwayActive(squads.awayActive);
    setAwayBench(squads.awayBench);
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
                Open as <code>/referee/match?matchId=m1</code> from your
                dashboard.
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
              <CardHeader className="flex items-center justify-between gap-4">
                <div>
                  <CardTitle>Recorded events</CardTitle>
                  <CardDescription>
                    These will be sent to backend after finalization.
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={handleDeleteLastEvent}
                    disabled={!events.length}
                  >
                    Delete last
                  </Button>
                  <Button onClick={handleSubmitAll} disabled={!events.length}>
                    Submit all to backend
                  </Button>
                </div>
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
                            {ev.type === "goal" && (
                              <>scorer: {getPlayerLabel(ev.teamSide, ev.playerId)}</>
                            )}
                            {ev.type === "assist" && (
                              <>
                                assister:{" "}
                                {getPlayerLabel(ev.teamSide, ev.assistingPlayerId)} → scorer:{" "}
                                {getPlayerLabel(ev.teamSide, ev.targetPlayerId)}
                              </>
                            )}
                            {ev.type === "card" && (
                              <>
                                player: {getPlayerLabel(ev.teamSide, ev.playerId)} (
                                {ev.cardType})
                              </>
                            )}
                            {ev.type === "substitution" && (
                              <>
                                out: {getPlayerLabel(ev.teamSide, ev.outPlayerId)} in:{" "}
                                {getPlayerLabel(ev.teamSide, ev.inPlayerId)}
                              </>
                            )}
                            {ev.type === "injury" && (
                              <>player: {getPlayerLabel(ev.teamSide, ev.playerId)}</>
                            )}
                            {ev.type === "throw in" && (
                              <>player: {getPlayerLabel(ev.teamSide, ev.playerId)}</>
                            )}
                            {ev.type === "corner" && (
                              <>player: {getPlayerLabel(ev.teamSide, ev.playerId)}</>
                            )}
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

            {/* dynamic fields — still only show actives where it makes sense */}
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
                      {/* if you later want to allow cards to bench, you can map bench here too */}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Card type</label>
                  <Select
                    value={cardType}
                    onValueChange={(v) => setCardType(v as any)}
                  >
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
                <Select value={throwInPlayer} onValueChange={setThrowInPlayer}>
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
                <Select value={cornerPlayer} onValueChange={setCornerPlayer}>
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
