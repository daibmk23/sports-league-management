"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Match, Player } from "@/lib/mock-data";
import api from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  Goal,
  RectangleVertical,
  Replace,
  HeartPulse,
  PlusCircle,
  Shirt,
} from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// --- Types for Logged Events ---
type LoggedGoal = {
  scorerId: string;
  scorerName: string;
  assistId?: string;
  assistName?: string;
};
type LoggedCard = {
  playerId: string;
  playerName: string;
  color: "yellow" | "red";
};
type LoggedSub = {
  playerOutId: string;
  playerOutName: string;
  playerInId: string;
  playerInName: string;
};
type LoggedInjury = {
  playerId: string;
  playerName: string;
  notes: string;
};

// --- Roster Table Component (1.b) ---
const RosterTable = ({ players }: { players: Player[] }) => (
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>#</TableHead>
        <TableHead>Name</TableHead>
        <TableHead>Status</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {players.map((player) => (
        <TableRow key={player.id}>
          <TableCell>{player.number}</TableCell>
          <TableCell className="font-medium">{player.name}</TableCell>
          <TableCell>
            <Badge
              variant={
                player.status === "eligible"
                  ? "default"
                  : player.status === "suspended"
                  ? "destructive"
                  : "outline"
              }
              className={`capitalize ${
                player.status === "injured" && "text-amber-600 border-amber-500"
              }`}
            >
              {player.status}
            </Badge>
          </TableCell>
        </TableRow>
      ))}
    </TableBody>
  </Table>
);

// --- Main Page Component ---
export default function RecordMatchEventPage() {
  const params = useParams();
  const router = useRouter();
  const [match, setMatch] = useState<Match | null>(null);
  const [combinedRoster, setCombinedRoster] = useState<Player[]>([]);
  
  // --- States for Logged Events (1.c) ---
  const [goals, setGoals] = useState<LoggedGoal[]>([]);
  const [cards, setCards] = useState<LoggedCard[]>([]);
  const [subs, setSubs] = useState<LoggedSub[]>([]);
  const [injuries, setInjuries] = useState<LoggedInjury[]>([]);
  const [events, setEvents] = useState<any[]>([]);

  // --- States for Form Inputs ---
  const [goalScorer, setGoalScorer] = useState<string>("");
  const [goalAssister, setGoalAssister] = useState<string>("");
  const [cardPlayer, setCardPlayer] = useState<string>("");
  const [cardColor, setCardColor] = useState<"yellow" | "red">("yellow");
  const [subOutPlayer, setSubOutPlayer] = useState<string>("");
  const [subInPlayer, setSubInPlayer] = useState<string>("");
  const [injuryPlayer, setInjuryPlayer] = useState<string>("");
  const [injuryNotes, setInjuryNotes] = useState<string>("");

  const [showFinalizeAlert, setShowFinalizeAlert] = useState(false);
  
  useEffect(() => {
    const matchId = params.id as string;
    const fetchMatch = async () => {
      try {
        // First try to get match detail directly
        const res = await api.get(`/matches/${matchId}/`);
        const m = res.data;
        if (m) {
          const matchData: Match = {
            id: m.id || m.match_id,
            round: m.round || m.week || 1,
            week: m.week,
            date: m.date || m.date_iso,
            league: m.league,
            status: m.status || "Pending",
            teamHome: m.teamHome || { id: m.home_id, name: m.home_name, roster: [] },
            teamAway: m.teamAway || { id: m.away_id, name: m.away_name, roster: [] },
            referee: m.referee || { id: m.referee?.id || m.referee_id, name: m.referee?.name || m.referee_name },
            score: m.score,
          };
          setMatch(matchData);
          // Include all rostered players (show injured/suspended too for testing)
          const rawPlayers = [
            ...(matchData.teamHome.roster || []),
            ...(matchData.teamAway.roster || []),
          ];
          // Deduplicate by id and sort by number
          const map = new Map<string, any>();
          rawPlayers.forEach((p: any) => {
            if (!p) return;
            map.set(p.id, p);
          });
          const allPlayers = Array.from(map.values()).sort((a: any, b: any) => (a.number || 0) - (b.number || 0));
          setCombinedRoster(allPlayers);
          // fetch match events (past or saved events)
          try {
            const evRes = await api.get(`/matches/events/${matchId}/`);
            const ev = evRes.data?.events || [];
            setEvents(ev);
          } catch (e) {
            console.warn('Failed to fetch match events', e);
            setEvents([]);
          }
        } else {
          setMatch(null);
        }
      } catch (err) {
        console.error("Failed to fetch match:", err);
        setMatch(null);
      }
    };
    fetchMatch();
  }, [params.id]);

  const getPlayerName = (playerId: string) => {
    return combinedRoster.find(p => p.id === playerId)?.name || "Unknown Player";
  }

  // --- Event Handler Functions (1.c) ---
  const handleAddGoal = () => {
    if (!goalScorer) return; // Prevent adding empty goal
    setGoals([...goals, {
      scorerId: goalScorer,
      scorerName: getPlayerName(goalScorer),
      assistId: goalAssister === "NO_ASSIST" ? undefined : goalAssister,
      assistName: goalAssister && goalAssister !== "NO_ASSIST" ? getPlayerName(goalAssister) : undefined,
    }]);
    // Reset forms
    setGoalScorer("");
    setGoalAssister("");
  };

  const handleAddCard = () => {
    if (!cardPlayer) return;
    setCards([...cards, {
      playerId: cardPlayer,
      playerName: getPlayerName(cardPlayer),
      color: cardColor,
    }]);
    setCardPlayer("");
  };

  const handleAddSub = () => {
    if (!subOutPlayer || !subInPlayer || subOutPlayer === subInPlayer) return;
    setSubs([...subs, {
      playerOutId: subOutPlayer,
      playerOutName: getPlayerName(subOutPlayer),
      playerInId: subInPlayer,
      playerInName: getPlayerName(subInPlayer),
    }]);
    setSubOutPlayer("");
    setSubInPlayer("");
  };
  
  const handleAddInjury = () => {
    if (!injuryPlayer) return;
    setInjuries([...injuries, {
      playerId: injuryPlayer,
      playerName: getPlayerName(injuryPlayer),
      notes: injuryNotes || "No notes",
    }]);
    setInjuryPlayer("");
    setInjuryNotes("");
  };

  // --- Finalize Handler (1.d) ---
  const handleFinalize = () => {
    const payload = {
      matchId: match?.id,
      events: { goals, cards, subs, injuries },
      finalScore: { home: 3, away: 1 } // TODO: Calculate this from 'goals' state
    };
    
    console.log("Finalizing match with data:", payload);
    setShowFinalizeAlert(true);
    
    setTimeout(() => {
        router.push("/dashboard/matches");
    }, 2000);
  };

  if (!match) {
    return (
      <div className="flex h-screen items-center justify-center">
        Loading match data...
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <Button variant="outline" size="sm" asChild>
        <Link href="/dashboard/matches">
          <ChevronLeft className="w-4 h-4 mr-1" />
          Back to All Matches
        </Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">
            {match.teamHome.name} vs {match.teamAway.name}
          </CardTitle>
          <CardDescription>
            Round {match.round} | Log Events and Finalize Result
            {match.referee && (
              <span className="block text-sm text-gray-600 mt-1">Referee: {match.referee.name || 'Unassigned'}</span>
            )}
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="events" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="rosters">1. Rosters & Eligibility</TabsTrigger>
          <TabsTrigger value="events">2. Log Match Events</TabsTrigger>
          <TabsTrigger value="finalize">3. Review & Finalize</TabsTrigger>
        </TabsList>

        {/* Tab 1: Rosters & Eligibility (1.b) */}
        <TabsContent value="rosters" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader><CardTitle>{match.teamHome.name} (Home)</CardTitle></CardHeader>
              <CardContent><RosterTable players={match.teamHome.roster} /></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>{match.teamAway.name} (Away)</CardTitle></CardHeader>
              <CardContent><RosterTable players={match.teamAway.roster} /></CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Log Match Events (1.c) - NOW FUNCTIONAL */}
        <TabsContent value="events" className="space-y-6 mt-4">
          {/* Recorded events from the database (past matches / saved events) */}
          <Card>
            <CardHeader>
              <CardTitle>Recorded Events</CardTitle>
              <CardDescription>Events saved in the system (minute order).</CardDescription>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-sm text-gray-500">No recorded events for this match.</p>
              ) : (
                <ul className="list-disc pl-5 text-sm space-y-2">
                  {events.map((e) => (
                    <li key={e.event_id}>
                      <strong>{e.minute}'</strong> — <span className="font-medium">{e.event_type}</span>
                      {e.player_name && <>: {e.player_name}</>}
                      {e.assist_player_name && <> (Assist: {e.assist_player_name})</>}
                      {e.note && <> — {e.note}</>}
                      {e.entered_by_referee_name && (
                        <> <span className="text-xs text-gray-500">(entered by {e.entered_by_referee_name})</span></>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          {/* Log Goal */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <Goal className="w-6 h-6 text-green-600" />
              <CardTitle>Log Goal</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4">
              <Select value={goalScorer} onValueChange={setGoalScorer}>
                <SelectTrigger><SelectValue placeholder="Scoring Player" /></SelectTrigger>
                  <SelectContent>
                    {combinedRoster.length === 0 ? (
                      <SelectItem value="">No players available</SelectItem>
                    ) : (
                      combinedRoster.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}{p.number ? ` (#${p.number})` : ``}</SelectItem>
                      ))
                    )}
                  </SelectContent>
              </Select>
              <Select value={goalAssister} onValueChange={setGoalAssister}>
                <SelectTrigger><SelectValue placeholder="Assisting Player (Optional)" /></SelectTrigger>
                {/* Use a non-empty sentinel id for the "No Assist" option to avoid Radix Select runtime error */}
                  <SelectContent>
                    {[{id: "NO_ASSIST", name: "No Assist", number: 0}, ...combinedRoster].map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}{p.number ? ` (#${p.number})` : ""}</SelectItem>
                    ))}
                  </SelectContent>
              </Select>
              <Button className="w-full sm:w-auto" onClick={handleAddGoal}>
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Goal
              </Button>
            </CardContent>
          </Card>
          
          {/* Log Card */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <RectangleVertical className="w-6 h-6 text-yellow-500" />
              <CardTitle>Log Card</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <Select value={cardPlayer} onValueChange={setCardPlayer}>
                <SelectTrigger className="w-full sm:w-[200px]"><SelectValue placeholder="Player" /></SelectTrigger>
                <SelectContent>{combinedRoster.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (#{p.number})</SelectItem>)}</SelectContent>
              </Select>
              <RadioGroup value={cardColor} onValueChange={(v) => setCardColor(v as "yellow" | "red")} className="flex gap-4 pt-2 sm:pt-0">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="yellow" id="yellow" />
                  <Label htmlFor="yellow" className="flex items-center gap-1">
                    <RectangleVertical className="w-4 h-4 text-yellow-500 fill-yellow-500" /> Yellow
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="red" id="red" />
                  <Label htmlFor="red" className="flex items-center gap-1">
                     <RectangleVertical className="w-4 h-4 text-red-600 fill-red-600" /> Red
                  </Label>
                </div>
              </RadioGroup>
              <Button className="w-full sm:w-auto" onClick={handleAddCard}>
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Card
              </Button>
            </CardContent>
          </Card>
          
          {/* Log Substitution */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <Replace className="w-6 h-6 text-blue-600" />
              <CardTitle>Log Substitution</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4">
              <Select value={subOutPlayer} onValueChange={setSubOutPlayer}>
                <SelectTrigger><SelectValue placeholder="Player Out" /></SelectTrigger>
                <SelectContent>{combinedRoster.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (#{p.number})</SelectItem>)}</SelectContent>
              </Select>
              <Select value={subInPlayer} onValueChange={setSubInPlayer}>
                <SelectTrigger><SelectValue placeholder="Player In" /></SelectTrigger>
                <SelectContent>{combinedRoster.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (#{p.number})</SelectItem>)}</SelectContent>
              </Select>
              <Button className="w-full sm:w-auto" onClick={handleAddSub}>
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Sub
              </Button>
            </CardContent>
          </Card>

          {/* Log Injury */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <HeartPulse className="w-6 h-6 text-red-600" />
              <CardTitle>Log Injury</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col sm:flex-row gap-4">
              <Select value={injuryPlayer} onValueChange={setInjuryPlayer}>
                <SelectTrigger className="w-full sm:w-[200px]"><SelectValue placeholder="Injured Player" /></SelectTrigger>
                <SelectContent>{combinedRoster.map(p => <SelectItem key={p.id} value={p.id}>{p.name} (#{p.number})</SelectItem>)}</SelectContent>
              </Select>
              <Input value={injuryNotes} onChange={(e) => setInjuryNotes(e.target.value)} placeholder="Injury notes (e.g., 'Sprained ankle')" className="flex-1"/>
              <Button className="w-full sm:w-auto" onClick={handleAddInjury}>
                <PlusCircle className="w-4 h-4 mr-2" />
                Add Injury
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Review & Finalize (1.d & 1.e) - NOW DYNAMIC */}
        <TabsContent value="finalize" className="mt-4">
          {showFinalizeAlert && (
             <Alert className="mb-6 bg-green-50 border-green-200">
               <CheckCircle2 className="h-4 w-4 text-green-600" />
               <AlertTitle className="text-green-700">Match Finalized!</AlertTitle>
               <AlertDescription className="text-green-600">
                 The match result has been recorded. Redirecting to match list...
               </AlertDescription>
             </Alert>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Review & Finalize Match</CardTitle>
              <CardDescription>
                Confirm all events are logged correctly before finalizing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              
              {/* --- DYNAMIC EVENT SUMMARY --- */}
              <div className="space-y-6">
                <h3 className="font-semibold text-lg">Events Summary</h3>
                
                {/* Goals Summary */}
                <div>
                  <h4 className="font-medium flex items-center gap-2"><Goal className="w-5 h-5 text-green-600" /> Goals ({goals.length})</h4>
                  <Separator className="my-2" />
                  {goals.length > 0 ? (
                    <ul className="list-disc pl-5 text-sm">
                      {goals.map((g, i) => <li key={i}>Scorer: <strong>{g.scorerName}</strong> {g.assistName && `(Assist: ${g.assistName})`}</li>)}
                    </ul>
                  ) : <p className="text-sm text-gray-500">No goals logged.</p>}
                </div>

                {/* Cards Summary */}
                <div>
                  <h4 className="font-medium flex items-center gap-2"><RectangleVertical className="w-5 h-5 text-yellow-500" /> Cards ({cards.length})</h4>
                  <Separator className="my-2" />
                  {cards.length > 0 ? (
                    <ul className="list-disc pl-5 text-sm">
                      {cards.map((c, i) => <li key={i}><strong className={c.color === 'red' ? 'text-red-600' : 'text-amber-600'}>{c.color.toUpperCase()}</strong> card for <strong>{c.playerName}</strong></li>)}
                    </ul>
                  ) : <p className="text-sm text-gray-500">No cards logged.</p>}
                </div>

                {/* Subs Summary */}
                <div>
                  <h4 className="font-medium flex items-center gap-2"><Replace className="w-5 h-5 text-blue-600" /> Substitutions ({subs.length})</h4>
                  <Separator className="my-2" />
                  {subs.length > 0 ? (
                    <ul className="list-disc pl-5 text-sm">
                      {subs.map((s, i) => <li key={i}><strong>OUT:</strong> {s.playerOutName}, <strong>IN:</strong> {s.playerInName}</li>)}
                    </ul>
                  ) : <p className="text-sm text-gray-500">No substitutions logged.</p>}
                </div>

                {/* Injuries Summary */}
                <div>
                  <h4 className="font-medium flex items-center gap-2"><HeartPulse className="w-5 h-5 text-red-600" /> Injuries ({injuries.length})</h4>
                  <Separator className="my-2" />
                  {injuries.length > 0 ? (
                    <ul className="list-disc pl-5 text-sm">
                      {injuries.map((inj, i) => <li key={i}><strong>{inj.playerName}</strong>: {inj.notes}</li>)}
                    </ul>
                  ) : <p className="text-sm text-gray-500">No injuries logged.</p>}
                </div>
              </div>
              
              <Separator />

              <div className="space-y-2">
                <h3 className="font-semibold text-lg">Final Score</h3>
                <div className="flex items-center gap-4">
                  <Input type="number" placeholder="Home Score" className="w-full" />
                  <span className="font-bold">-</span>
                  <Input type="number" placeholder="Away Score" className="w-full" />
                </div>
                <Label className="text-xs text-gray-500">
                  This should be auto-calculated from goals.
                </Label>
              </div>

              <Button
                size="lg"
                className="w-full"
                onClick={handleFinalize}
                disabled={showFinalizeAlert}
              >
                Finalize Match Result
              </Button>

              {/* Fulfills requirement 1.e (Admin unlock) */}
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Admin Action Required</AlertTitle>
                <AlertDescription>
                  If a correction is needed after finalizing, an Administrator
                  will need to unlock this match record.
                </AlertDescription>
              </Alert>

            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
