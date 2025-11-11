"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { MOCK_PLAYER_STATS } from "@/lib/mock-data";
import { Star, Trophy } from "lucide-react";

export default function TopPlayersPage() {
  // This page implements (FR-4.11.3) and (FR-4.12.1)
  // for top-performing players.
  // Use the mocked player stats as the single source of truth for this UI.
  const players = MOCK_PLAYER_STATS;

  const scorers = React.useMemo(() =>
    [...players].sort((a, b) => b.goals - a.goals).slice(0, 5),
    [players]
  );

  const assisters = React.useMemo(() =>
    [...players].sort((a, b) => b.assists - a.assists).slice(0, 5),
    [players]
  );

  const topScorerIds = React.useMemo(() => new Set(scorers.map((s) => s.playerId)), [scorers]);
  const topAssisterIds = React.useMemo(() => new Set(assisters.map((s) => s.playerId)), [assisters]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Players Stats</CardTitle>
        <CardDescription>
          League leaders in goals and assists.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="all">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all">All Players</TabsTrigger>
            <TabsTrigger value="scorers">
              <Trophy className="w-4 h-4 mr-2" />
              Top Scorers
            </TabsTrigger>
            <TabsTrigger value="assists">
              <Star className="w-4 h-4 mr-2" />
              Top Assists
            </TabsTrigger>
            <TabsTrigger value="cards">Cards</TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Apps</TableHead>
                  <TableHead className="text-right">Minutes</TableHead>
                  <TableHead className="text-right">G</TableHead>
                  <TableHead className="text-right">A</TableHead>
                  <TableHead className="text-right">Y</TableHead>
                  <TableHead className="text-right">R</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {players.map((p, idx) => {
                  const isTopScorer = topScorerIds.has(p.playerId);
                  const isTopAssister = topAssisterIds.has(p.playerId);
                  const rowClass = isTopScorer && isTopAssister
                    ? "bg-emerald-50"
                    : isTopScorer
                    ? "bg-yellow-50"
                    : isTopAssister
                    ? "bg-sky-50"
                    : "";

                  return (
                    <TableRow key={p.playerId} className={rowClass}>
                      <TableCell className="font-medium">{idx + 1}</TableCell>
                      <TableCell className="font-semibold">{p.name}</TableCell>
                      <TableCell>{p.team}</TableCell>
                      <TableCell className="text-right">{p.appearances}</TableCell>
                      <TableCell className="text-right">{p.minutes}</TableCell>
                      <TableCell className="text-right font-bold">{p.goals}</TableCell>
                      <TableCell className="text-right">{p.assists}</TableCell>
                      <TableCell className="text-right">{p.yellowCards}</TableCell>
                      <TableCell className="text-right">{p.redCards}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="scorers">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Goals</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scorers.map((player, i) => (
                  <TableRow key={player.playerId} className={i < 5 ? "bg-yellow-50" : ""}>
                    <TableCell className="font-medium">{i + 1}</TableCell>
                    <TableCell className="font-semibold">{player.name}</TableCell>
                    <TableCell>{player.team}</TableCell>
                    <TableCell className="text-right font-bold">{player.goals}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="assists">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Assists</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assisters.map((player, i) => (
                  <TableRow key={player.playerId} className={i < 5 ? "bg-sky-50" : ""}>
                    <TableCell className="font-medium">{i + 1}</TableCell>
                    <TableCell className="font-semibold">{player.name}</TableCell>
                    <TableCell>{player.team}</TableCell>
                    <TableCell className="text-right font-bold">{player.assists}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="cards">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Yellow</TableHead>
                  <TableHead className="text-right">Red</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {players
                  .filter((p) => p.yellowCards > 0 || p.redCards > 0)
                  .sort((a, b) => (b.yellowCards + b.redCards * 3) - (a.yellowCards + a.redCards * 3))
                  .map((p, i) => (
                    <TableRow key={p.playerId}>
                      <TableCell className="font-medium">{i + 1}</TableCell>
                      <TableCell className="font-semibold">{p.name}</TableCell>
                      <TableCell>{p.team}</TableCell>
                      <TableCell className="text-right">{p.yellowCards}</TableCell>
                      <TableCell className="text-right">{p.redCards}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TabsContent>

        </Tabs>
      </CardContent>
    </Card>
  );
}