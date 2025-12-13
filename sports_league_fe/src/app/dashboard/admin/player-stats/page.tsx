'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trophy, Users, Calendar } from 'lucide-react';
import { adminApi } from '@/lib/api-helpers';

interface League {
  league_ID: string;
  name: string;
  country: string;
}

interface Season {
  season_ID: string;
  league_ID: string;
  season_number: number;
  is_started: boolean;
  is_finished: boolean;
  start_day: number | null;
  start_month: number | null;
  start_year: number | null;
  league_name: string;
  total_matches: number;
  completed_matches: number;
}

export default function PlayerStatsPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [playerStats, setPlayerStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    loadLeagues();
  }, []);

  const loadSeasons = useCallback(async () => {
    if (!selectedLeague) return;
    try {
      setLoading(true);
      const data = await adminApi.getSeasons(selectedLeague.league_ID);
      setSeasons(data.seasons || []);
      // Auto-select first season (most recent)
      if (data.seasons?.length > 0) {
        setSelectedSeason(data.seasons[0]);
      } else {
        setSelectedSeason(null);
      }
      // Reset player stats
      setPlayerStats([]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load seasons');
    } finally {
      setLoading(false);
    }
  }, [selectedLeague]);

  useEffect(() => {
    if (selectedLeague) {
      loadSeasons();
    }
  }, [selectedLeague, loadSeasons]);

  const loadPlayerStats = useCallback(async () => {
    if (!selectedLeague || !selectedSeason) return;
    try {
      setLoading(true);
      const result = await adminApi.getSeasonPlayerStatistics(selectedLeague.league_ID, selectedSeason.season_ID);
      setPlayerStats(result.statistics || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load player statistics');
    } finally {
      setLoading(false);
    }
  }, [selectedLeague, selectedSeason]);

  useEffect(() => {
    if (selectedSeason) {
      loadPlayerStats();
    }
  }, [selectedSeason, loadPlayerStats]);

  const loadLeagues = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getLeagues();
      setLeagues(data.leagues || []);
      if (data.leagues?.length > 0) {
        setSelectedLeague(data.leagues[0]);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load leagues');
    } finally {
      setLoading(false);
    }
  };

  const handleLeagueChange = (league: League) => {
    setSelectedLeague(league);
    setSelectedSeason(null);
    setSeasons([]);
    setPlayerStats([]);
  };

  const handleSeasonChange = (seasonId: string) => {
    const season = seasons.find(s => s.season_ID === seasonId);
    setSelectedSeason(season || null);
    // Don't reset playerStats here - let loadPlayerStats handle it to avoid flicker
  };

  if (loading && leagues.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded">
          {error}
          <button onClick={() => setError('')} className="ml-2 text-red-800 font-bold">×</button>
        </div>
      )}

      {/* League Selection */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Trophy className="h-5 w-5 mr-2" />
            Select League
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 flex-wrap">
            {leagues.map((league) => (
              <Button
                key={league.league_ID}
                variant={selectedLeague?.league_ID === league.league_ID ? 'default' : 'outline'}
                onClick={() => handleLeagueChange(league)}
              >
                {league.name} ({league.country})
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Season Selection */}
      {selectedLeague && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Select Season
            </CardTitle>
            <CardDescription>Choose a season to view player statistics</CardDescription>
          </CardHeader>
          <CardContent>
            {seasons.length === 0 ? (
              <p className="text-gray-500">No seasons available for this league</p>
            ) : (
              <div className="flex gap-2 flex-wrap">
                {seasons.map((season) => (
                  <Button
                    key={season.season_ID}
                    variant={selectedSeason?.season_ID === season.season_ID ? 'default' : 'outline'}
                    onClick={() => handleSeasonChange(season.season_ID)}
                  >
                    Season {season.season_number}
                    {season.is_started && !season.is_finished && (
                      <Badge variant="secondary" className="ml-2">Active</Badge>
                    )}
                    {season.is_finished && (
                      <Badge variant="outline" className="ml-2">Finished</Badge>
                    )}
                    <span className="text-xs ml-2 text-gray-500">
                      ({season.completed_matches}/{season.total_matches} matches)
                    </span>
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Player Stats */}
      {selectedLeague && selectedSeason && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="h-5 w-5 mr-2" />
              Season Player Statistics
            </CardTitle>
            <CardDescription>
              All player performances - {selectedLeague.name} Season {selectedSeason.season_number}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-gray-500">Loading statistics...</div>
              </div>
            ) : playerStats.length === 0 ? (
              <p className="text-gray-500">No statistics available for this season</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Matches</TableHead>
                    <TableHead>Goals</TableHead>
                    <TableHead>Assists</TableHead>
                    <TableHead>Yellow Cards</TableHead>
                    <TableHead>Red Cards</TableHead>
                    <TableHead>Avg Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {playerStats.map((stat: any) => (
                    <TableRow key={stat.player_ID}>
                      <TableCell className="font-medium">{stat.player_name}</TableCell>
                      <TableCell>{stat.team_name}</TableCell>
                      <TableCell>{stat.position}</TableCell>
                      <TableCell>{stat.matches_played}</TableCell>
                      <TableCell className="font-bold">{stat.total_goals}</TableCell>
                      <TableCell>{stat.total_assists}</TableCell>
                      <TableCell>{stat.yellow_cards}</TableCell>
                      <TableCell>{stat.red_cards}</TableCell>
                      <TableCell>{stat.avg_rating > 0 ? stat.avg_rating.toFixed(2) : 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
