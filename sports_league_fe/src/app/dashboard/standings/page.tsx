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

interface Standing {
  team_ID?: string;
  team_name?: string;
  team?: string;
  played?: number;
  wins?: number;
  draws?: number;
  losses?: number;
  goals_for?: number;
  goals_against?: number;
  points?: number;
  rank?: number;
  rank_no?: number;
  w?: number;
  d?: number;
  l?: number;
  gf?: number;
  ga?: number;
  gd?: number;
  pts?: number;
}

export default function LeagueStandingsPage() {
  const [standings, setStandings] = useState<Standing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStandings = async () => {
      try {
        setLoading(true);
        setError('');
        // Get user role from localStorage to determine which endpoint to use
        const userJson = localStorage.getItem('sport_league_user');
        let endpoint = '/coach/standings'; // default
        let roleData: any = {};
        
        if (userJson) {
          const user = JSON.parse(userJson);
          const role = (user.role || '').toLowerCase();
          roleData = user.role_data || {};

          if (role === 'player') {
            // Players without a team/league should not request standings
            if (!roleData.team_ID || !roleData.league_ID) {
              setStandings([]);
              setError('You are not assigned to a team yet, so league standings are unavailable.');
              return;
            }
            endpoint = '/player/standings';
          } else if (role === 'medical_staff' || role === 'medical staff') {
            endpoint = '/medical/standings';
          } else if (role === 'referee') {
            endpoint = '/referee/standings';
          } else if (role === 'coach') {
            endpoint = '/coach/standings';
          }
        }
        
        const response = await api.get(endpoint);
        // Backend may return standings in different formats
        const data = response.data.standings || response.data || [];
        setStandings(data);
      } catch (err: unknown) {
        console.error("Failed to fetch standings", err);
        setError('Failed to load standings. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchStandings();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-lg">Loading standings...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
          {error}
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle>League Standings</CardTitle>
          <CardDescription>
            Current standings for the league, updated based on match results.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {standings.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No standings available. Season may not have started yet.</p>
          ) : (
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
              {standings.map((team, index) => (
                <TableRow key={team.team_ID || team.team || index}>
                  <TableCell className="font-medium">{team.rank_no || team.rank || index + 1}</TableCell>
                  <TableCell className="font-semibold">{team.team_name || team.team}</TableCell>
                  <TableCell className="text-right">{team.played || 0}</TableCell>
                  <TableCell className="text-right">{team.wins ?? team.w ?? 0}</TableCell>
                  <TableCell className="text-right">{team.draws ?? team.d ?? 0}</TableCell>
                  <TableCell className="text-right">{team.losses ?? team.l ?? 0}</TableCell>
                  <TableCell className="text-right">{team.goals_for ?? team.gf ?? 0}</TableCell>
                  <TableCell className="text-right">{team.goals_against ?? team.ga ?? 0}</TableCell>
                  <TableCell className="text-right">{(team.goals_for ?? team.gf ?? 0) - (team.goals_against ?? team.ga ?? 0)}</TableCell>
                  <TableCell className="text-right font-bold">
                    {team.points ?? team.pts ?? 0}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
