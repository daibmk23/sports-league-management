"use client";

import React, { useMemo, useState, useEffect } from "react";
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
import { Trophy, Star, AlertCircle } from "lucide-react";
import api from "@/lib/api";

export default function LeagueStatsPage() {
  const [players, setPlayers] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get('/statistics/player-stats/');
        setPlayers(response.data.stats || []);
      } catch (error) {
        console.error("Failed to fetch player stats", error);
      }
    };
    fetchStats();
  }, []);

  // 1. Sort ALL players by Goals (Do not slice)
  const sortedByGoals = useMemo(() =>
    [...players].sort((a, b) => b.goals - a.goals || b.minutes - a.minutes),
    [players]);

  // 2. Sort ALL players by Assists (Do not slice)
  const sortedByAssists = useMemo(() =>
    [...players].sort((a, b) => b.assists - a.assists || b.minutes - a.minutes),
    [players]);

  // 3. Sort ALL players by Cards (Do not slice)
  const sortedByCards = useMemo(() =>
    [...players]
      .filter((p) => p.yellowCards > 0 || p.redCards > 0)
      .sort((a, b) => (b.yellowCards + b.redCards * 3) - (a.yellowCards + a.redCards * 3)),
    [players]);

  // IDs for highlighting in the main table
  const topScorerIds = useMemo(() => new Set(sortedByGoals.slice(0, 5).map((s) => s.playerId)), [sortedByGoals]);
  const topAssisterIds = useMemo(() => new Set(sortedByAssists.slice(0, 5).map((s) => s.playerId)), [sortedByAssists]);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-500" />
          League Player Statistics
        </CardTitle>
        <CardDescription>
          Current season leaders in goals, assists, and disciplinary records.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="all">All Players</TabsTrigger>
            <TabsTrigger value="scorers">Top Scorers</TabsTrigger>
            <TabsTrigger value="assists">Top Assists</TabsTrigger>
            <TabsTrigger value="cards">Discipline</TabsTrigger>
          </TabsList>

          {/* TAB 1: ALL PLAYERS */}
          <TabsContent value="all">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Apps</TableHead>
                    <TableHead className="text-right">Mins</TableHead>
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

                    // Highlight logic for the main table
                    const rowClass = isTopScorer && isTopAssister ? "bg-emerald-50"
                      : isTopScorer ? "bg-yellow-50"
                        : isTopAssister ? "bg-sky-50"
                          : "";

                    return (
                      <TableRow key={p.playerId} className={rowClass}>
                        <TableCell className="font-medium">{idx + 1}</TableCell>
                        <TableCell className="font-semibold">{p.name}</TableCell>
                        <TableCell className="text-gray-600">{p.team}</TableCell>
                        <TableCell className="text-right">{p.appearances}</TableCell>
                        <TableCell className="text-right">{p.minutes}</TableCell>
                        <TableCell className="text-right font-bold text-gray-900">{p.goals}</TableCell>
                        <TableCell className="text-right">{p.assists}</TableCell>
                        <TableCell className="text-right text-yellow-600 font-medium">{p.yellowCards}</TableCell>
                        <TableCell className="text-right text-red-600 font-medium">{p.redCards}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* TAB 2: TOP SCORERS (FULL LIST SORTED) */}
          <TabsContent value="scorers">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">Rank</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Goals</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedByGoals.map((player, i) => {
                    // Highlight ONLY the top 5
                    const isTop5 = i < 5;
                    return (
                      <TableRow key={player.playerId} className={isTop5 ? "bg-yellow-50" : ""}>
                        <TableCell className="font-medium">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-yellow-500 text-white" : i < 3 ? "bg-gray-200" : "bg-transparent"}`}>
                            {i + 1}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">{player.name}</TableCell>
                        <TableCell>{player.team}</TableCell>
                        <TableCell className="text-right font-bold text-lg">{player.goals}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* TAB 3: TOP ASSISTS (FULL LIST SORTED) */}
          <TabsContent value="assists">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[60px]">Rank</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Assists</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedByAssists.map((player, i) => {
                    // Highlight ONLY the top 5
                    const isTop5 = i < 5;
                    return (
                      <TableRow key={player.playerId} className={isTop5 ? "bg-blue-50" : ""}>
                        <TableCell className="font-medium">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-blue-500 text-white" : i < 3 ? "bg-gray-200" : "bg-transparent"}`}>
                            {i + 1}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">{player.name}</TableCell>
                        <TableCell>{player.team}</TableCell>
                        <TableCell className="text-right font-bold text-lg">{player.assists}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* TAB 4: DISCIPLINE */}
          <TabsContent value="cards">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Yellow</TableHead>
                    <TableHead className="text-right">Red</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedByCards.map((p) => (
                    <TableRow key={p.playerId}>
                      <TableCell className="font-semibold">{p.name}</TableCell>
                      <TableCell>{p.team}</TableCell>
                      <TableCell className="text-right">
                        <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded text-xs font-bold">{p.yellowCards}</span>
                      </TableCell>
                      <TableCell className="text-right">
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">{p.redCards}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

        </Tabs>
      </CardContent>
    </Card>
  );
}