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
import { ArrowLeft, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// --- TYPES ---
type EventType = "goal" | "assist" | "card" | "substitution" | "injury" | "throw in" | "corner";
type TeamSide = "home" | "away";

interface BaseEvent {
  id: string;
  time: number;
  type: EventType;
  teamSide: TeamSide;
}

interface MatchEvent extends BaseEvent {
  playerId?: string;         // For goal, card, injury, throw, corner
  assistingPlayerId?: string;// For assist
  targetPlayerId?: string;   // For assist
  outPlayerId?: string;      // For sub
  inPlayerId?: string;       // For sub
  cardType?: "yellow" | "red" | "second-yellow";
}

export default function RefereeMatchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const matchId = searchParams.get("matchId") || "";

  // 1. Fetch Match Data
  const match = useMemo(() => MOCK_MATCHES.find((m) => m.id === matchId), [matchId]);

  // 2. State
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const lastTime = events.length ? events[events.length - 1].time : 0;
  
  // Squad State (Calculated)
  const [homeActive, setHomeActive] = useState<Player[]>([]);
  const [homeBench, setHomeBench] = useState<Player[]>([]);
  const [awayActive, setAwayActive] = useState<Player[]>([]);
  const [awayBench, setAwayBench] = useState<Player[]>([]);

  // Modal / Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formTime, setFormTime] = useState<string>("");
  const [formType, setFormType] = useState<EventType>("goal");
  const [formTeamSide, setFormTeamSide] = useState<TeamSide>("home");
  
  // Generic Form Fields
  const [primaryPlayerId, setPrimaryPlayerId] = useState("");
  const [secondaryPlayerId, setSecondaryPlayerId] = useState("");
  const [cardType, setCardType] = useState<"yellow" | "red" | "second-yellow">("yellow");

  // 3. Initialize / Calculate Squads
  useEffect(() => {
    if (!match) return;

    // Helper to calculate squads based on current event history
    const calculateSquads = () => {
        const hRoster = match.teamHome.roster || [];
        const aRoster = match.teamAway.roster || [];

        // Initial state (first 11 active, rest bench)
        let hActive = hRoster.slice(0, 11);
        let hBench = match.teamHome.bench?.length ? [...match.teamHome.bench] : hRoster.slice(11);
        
        let aActive = aRoster.slice(0, 11);
        let aBench = match.teamAway.bench?.length ? [...match.teamAway.bench] : aRoster.slice(11);

        // Replay events
        events.forEach(ev => {
            if (ev.type === "substitution") {
                if (ev.teamSide === "home") {
                    const outIdx = hActive.findIndex(p => p.id === ev.outPlayerId);
                    const inIdx = hBench.findIndex(p => p.id === ev.inPlayerId);
                    if (outIdx !== -1 && inIdx !== -1) {
                        const outP = hActive[outIdx];
                        hActive[outIdx] = hBench[inIdx]; // Swap in
                        hBench.splice(inIdx, 1);         // Remove from bench
                        hBench.push(outP);               // Add out-player to bench
                    }
                } else {
                    const outIdx = aActive.findIndex(p => p.id === ev.outPlayerId);
                    const inIdx = aBench.findIndex(p => p.id === ev.inPlayerId);
                    if (outIdx !== -1 && inIdx !== -1) {
                        const outP = aActive[outIdx];
                        aActive[outIdx] = aBench[inIdx];
                        aBench.splice(inIdx, 1);
                        aBench.push(outP);
                    }
                }
            }
        });

        setHomeActive([...hActive]);
        setHomeBench([...hBench]);
        setAwayActive([...aActive]);
        setAwayBench([...aBench]);
    };

    calculateSquads();
  }, [match, events]);

  // 4. Helpers
  const getTeamPlayers = (side: TeamSide) => {
    return side === "home" 
        ? { active: homeActive, bench: homeBench, name: match?.teamHome.name }
        : { active: awayActive, bench: awayBench, name: match?.teamAway.name };
  };

  const getPlayerName = (side: TeamSide, id?: string) => {
    if (!id) return "-";
    const { active, bench } = getTeamPlayers(side);
    const p = [...active, ...bench].find(p => p.id === id);
    return p ? `#${p.number} ${p.name}` : id;
  };

  // 5. Handlers
  const handleAddEvent = () => {
    if (!match) return;
    const timeNum = Number(formTime);
    
    // Validation
    if (isNaN(timeNum) || timeNum < 0) { alert("Invalid time"); return; }
    if (timeNum < lastTime) { alert(`Time cannot be earlier than last event (${lastTime}')`); return; }

    const newEvent: MatchEvent = {
        id: `evt-${Date.now()}`,
        time: timeNum,
        type: formType,
        teamSide: formTeamSide,
        // Map generic state fields to specific event fields
        playerId: ["goal", "card", "injury", "throw in", "corner"].includes(formType) ? primaryPlayerId : undefined,
        assistingPlayerId: formType === "assist" ? primaryPlayerId : undefined, // Primary is assister
        targetPlayerId: formType === "assist" ? secondaryPlayerId : undefined, // Secondary is scorer
        outPlayerId: formType === "substitution" ? primaryPlayerId : undefined, // Primary is OUT (Active)
        inPlayerId: formType === "substitution" ? secondaryPlayerId : undefined, // Secondary is IN (Bench)
        cardType: formType === "card" ? cardType : undefined
    };

    // Basic required field checks
    if (formType === "goal" && !newEvent.playerId) { alert("Select scorer"); return; }
    if (formType === "card" && !newEvent.playerId) { alert("Select player"); return; }
    if (formType === "substitution" && (!newEvent.outPlayerId || !newEvent.inPlayerId)) { alert("Select both players"); return; }

    // Update Local State
    setEvents([...events, newEvent]);

    // Side Effects (Mock DB updates)
    if (formType === "injury" && newEvent.playerId) {
        addInjury({
            id: `inj-${Date.now()}`,
            playerId: newEvent.playerId,
            name: getPlayerName(formTeamSide, newEvent.playerId),
            team: getTeamPlayers(formTeamSide).name || "",
            severity: "moderate",
            date: new Date().toISOString().split("T")[0],
            matchId: match.id
        });
    }

    if (formType === "card" && (cardType === "red" || cardType === "second-yellow") && newEvent.playerId) {
        addSuspension({
            id: `sus-${Date.now()}`,
            playerId: newEvent.playerId,
            name: getPlayerName(formTeamSide, newEvent.playerId),
            team: getTeamPlayers(formTeamSide).name || "",
            reason: "card",
            startDate: new Date().toISOString().split("T")[0],
            endDate: null,
            notes: `Auto-suspension: ${cardType}`
        });
    }

    // Reset Form
    setIsModalOpen(false);
    setPrimaryPlayerId("");
    setSecondaryPlayerId("");
  };

  const handleDeleteLast = () => {
    setEvents(prev => prev.slice(0, -1));
  };

  if (!match) return <div className="p-8">Match not found.</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => router.back()} className="gap-2">
              <ArrowLeft className="w-4 h-4" /> Back to List
          </Button>
          <div className="flex gap-2">
              <Button variant="destructive" onClick={handleDeleteLast} disabled={!events.length}>Undo Last</Button>
              <Button onClick={() => alert("Simulated: Data sent to backend.")} className="bg-green-600 hover:bg-green-700">Finalize Match</Button>
          </div>
      </div>

      {/* Scoreboard Card */}
      <Card className="bg-slate-900 text-white border-none">
          <CardContent className="p-6">
              <div className="flex justify-between items-center text-center">
                  <div className="flex-1">
                      <h2 className="text-2xl font-bold">{match.teamHome.name}</h2>
                      <div className="text-sm text-slate-400">Home</div>
                  </div>
                  <div className="bg-slate-800 px-6 py-3 rounded-lg text-3xl font-mono font-bold tracking-widest">
                      {events.filter(e => e.type === "goal" && e.teamSide === "home").length} 
                      {" - "}
                      {events.filter(e => e.type === "goal" && e.teamSide === "away").length}
                  </div>
                  <div className="flex-1">
                      <h2 className="text-2xl font-bold">{match.teamAway.name}</h2>
                      <div className="text-sm text-slate-400">Away</div>
                  </div>
              </div>
          </CardContent>
      </Card>

      {/* Events Table */}
      <Card>
          <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Match Events Log</CardTitle>
                <CardDescription>Chronological list of all recorded incidents.</CardDescription>
              </div>
              <Button onClick={() => setIsModalOpen(true)} className="gap-2">
                  <Plus className="w-4 h-4" /> Add Event
              </Button>
          </CardHeader>
          <CardContent>
              <Table>
                  <TableHeader>
                      <TableRow>
                          <TableHead className="w-[80px]">Time</TableHead>
                          <TableHead className="w-[120px]">Type</TableHead>
                          <TableHead>Team</TableHead>
                          <TableHead>Description</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {events.map((ev) => (
                          <TableRow key={ev.id}>
                              <TableCell className="font-mono font-medium">{ev.time}'</TableCell>
                              <TableCell className="capitalize">
                                  <Badge variant="outline">{ev.type}</Badge>
                              </TableCell>
                              <TableCell>{ev.teamSide === "home" ? match.teamHome.name : match.teamAway.name}</TableCell>
                              <TableCell>
                                  {ev.type === "goal" && `Goal by ${getPlayerName(ev.teamSide, ev.playerId)}`}
                                  {ev.type === "card" && `${ev.cardType} Card: ${getPlayerName(ev.teamSide, ev.playerId)}`}
                                  {ev.type === "substitution" && `OUT: ${getPlayerName(ev.teamSide, ev.outPlayerId)} | IN: ${getPlayerName(ev.teamSide, ev.inPlayerId)}`}
                                  {ev.type === "injury" && `Injury: ${getPlayerName(ev.teamSide, ev.playerId)}`}
                                  {ev.type === "assist" && `Assist: ${getPlayerName(ev.teamSide, ev.assistingPlayerId)} -> ${getPlayerName(ev.teamSide, ev.targetPlayerId)}`}
                                  {(ev.type === "corner" || ev.type === "throw in") && `${ev.type} by ${getPlayerName(ev.teamSide, ev.playerId)}`}
                              </TableCell>
                          </TableRow>
                      ))}
                      {events.length === 0 && (
                          <TableRow>
                              <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No events recorded yet.</TableCell>
                          </TableRow>
                      )}
                  </TableBody>
              </Table>
          </CardContent>
      </Card>

      {/* Add Event Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <Card className="w-full max-w-lg shadow-2xl">
                <CardHeader>
                    <CardTitle>Record New Event</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Time (min)</label>
                            <Input type="number" value={formTime} onChange={e => setFormTime(e.target.value)} placeholder="e.g. 45" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Team</label>
                            <Select value={formTeamSide} onValueChange={(v) => setFormTeamSide(v as TeamSide)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="home">{match.teamHome.name} (Home)</SelectItem>
                                    <SelectItem value="away">{match.teamAway.name} (Away)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Event Type</label>
                        <Select value={formType} onValueChange={(v) => setFormType(v as EventType)}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="goal">Goal</SelectItem>
                                <SelectItem value="card">Card</SelectItem>
                                <SelectItem value="substitution">Substitution</SelectItem>
                                <SelectItem value="assist">Assist</SelectItem>
                                <SelectItem value="injury">Injury</SelectItem>
                                <SelectItem value="corner">Corner</SelectItem>
                                <SelectItem value="throw in">Throw In</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {/* DYNAMIC FIELDS BASED ON TYPE */}
                    <div className="p-4 bg-slate-50 rounded-lg space-y-4 border">
                        
                        {/* Primary Player Selection (Scorer, Carded, Injured, Sub Out, Assister) */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                {formType === "goal" ? "Scorer" : 
                                 formType === "substitution" ? "Player OUT (Active)" : 
                                 formType === "assist" ? "Assisting Player" :
                                 "Player"}
                            </label>
                            <Select value={primaryPlayerId} onValueChange={setPrimaryPlayerId}>
                                <SelectTrigger><SelectValue placeholder="Select Player" /></SelectTrigger>
                                <SelectContent>
                                    {getTeamPlayers(formTeamSide).active.map(p => (
                                        <SelectItem key={p.id} value={p.id}>#{p.number} {p.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Secondary Player Selection (Sub In, Target of Assist) */}
                        {["substitution", "assist"].includes(formType) && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    {formType === "substitution" ? "Player IN (Bench)" : "Goal Scorer (Target)"}
                                </label>
                                <Select value={secondaryPlayerId} onValueChange={setSecondaryPlayerId}>
                                    <SelectTrigger><SelectValue placeholder="Select Player" /></SelectTrigger>
                                    <SelectContent>
                                        {(formType === "substitution" 
                                            ? getTeamPlayers(formTeamSide).bench 
                                            : getTeamPlayers(formTeamSide).active // Target of assist must be on field
                                        ).map(p => (
                                            <SelectItem key={p.id} value={p.id}>#{p.number} {p.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {/* Card Specifics */}
                        {formType === "card" && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Card Color</label>
                                <Select value={cardType} onValueChange={(v: any) => setCardType(v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="yellow">Yellow</SelectItem>
                                        <SelectItem value="second-yellow">Second Yellow (Red)</SelectItem>
                                        <SelectItem value="red">Straight Red</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                        <Button variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                        <Button onClick={handleAddEvent}>Confirm Event</Button>
                    </div>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}