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
import { MOCK_STANDINGS } from "@/lib/mock-data";

export default function LeagueStandingsPage() {
  // In the final application, MOCK_STANDINGS will be replaced by an
  // API fetch call to your Django backend, which retrieves the computed
  // league standings data (FR-4.11.2, FR-4.12.1).
  const standings = MOCK_STANDINGS;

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
                  <TableCell className="font-medium">{team.rank}</TableCell>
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