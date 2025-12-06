"use client";

import React, { useEffect, useState } from "react";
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
import api from "@/lib/api";

export default function LeagueStandingsPage() {
  const [standings, setStandings] = useState<any[]>([]);

  useEffect(() => {
    const fetchStandings = async () => {
      try {
        const response = await api.get('/statistics/standings/');
        // Backend returns: { standings: [...] }
        setStandings(response.data.standings || []);
      } catch (error) {
        console.error("Failed to fetch standings", error);
      }
    };
    fetchStandings();
  }, []);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>League Standings</CardTitle>
          <CardDescription>
            Current standings for the main league, updated based on match results.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead>Team</TableHead>
                <TableHead className="text-right">P</TableHead>
                <TableHead className="text-right">W</TableHead>
                <TableHead className="text-right">D</TableHead>
                <TableHead className="text-right">L</TableHead>
                <TableHead className="text-right">GF</TableHead>
                <TableHead className="text-right">GA</TableHead>
                <TableHead className="text-right">GD</TableHead>
                <TableHead className="text-right font-bold">Pts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {standings.map((team) => (
                <TableRow key={team.team}>
                  <TableCell className="font-medium">{team.rank_no || team.rank}</TableCell>
                  <TableCell className="font-semibold">{team.team}</TableCell>
                  <TableCell className="text-right">{team.played}</TableCell>
                  <TableCell className="text-right">{team.w}</TableCell>
                  <TableCell className="text-right">{team.d}</TableCell>
                  <TableCell className="text-right">{team.l}</TableCell>
                  <TableCell className="text-right">{team.gf}</TableCell>
                  <TableCell className="text-right">{team.ga}</TableCell>
                  <TableCell className="text-right">{team.gd}</TableCell>
                  <TableCell className="text-right font-bold">
                    {team.pts}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}