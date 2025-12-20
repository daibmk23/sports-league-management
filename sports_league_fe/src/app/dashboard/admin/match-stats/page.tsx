'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trophy, TrendingUp, Calendar, Search } from 'lucide-react';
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

interface Match {
  match_ID: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  match_week: number;
  home_score: number;
  away_score: number;
  status: string;
  referee_name: string | null;
  season_number: number;
}

export default function MatchStatsPage() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [matchStats, setMatchStats] = useState<any>(null);
  const [selectedMatchForStats, setSelectedMatchForStats] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [seasonSearch, setSeasonSearch] = useState<string>('');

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
      // Reset matches and stats
      setMatches([]);
      setMatchStats(null);
      setSelectedMatchForStats('');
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

  const loadMatches = useCallback(async () => {
    if (!selectedLeague || !selectedSeason) return;
    try {
      setLoading(true);
      const data = await adminApi.getMatches(selectedLeague.league_ID, selectedSeason.season_ID);
      setMatches(data.matches || []);
      // Reset match stats when loading new matches
      setMatchStats(null);
      setSelectedMatchForStats('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  }, [selectedLeague, selectedSeason]);

  useEffect(() => {
    if (selectedSeason) {
      loadMatches();
    }
  }, [selectedSeason, loadMatches]);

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

  const handleOpenMatchStats = async (matchId: string) => {
    if (!matchId) {
      setMatchStats(null);
      setSelectedMatchForStats('');
      return;
    }
    
    try {
      setLoading(true);
      const result = await adminApi.getMatchStatistics(matchId);
      setMatchStats(result);
      setSelectedMatchForStats(matchId);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load match statistics');
    } finally {
      setLoading(false);
    }
  };

  const handleLeagueChange = (league: League) => {
    setSelectedLeague(league);
    setSelectedSeason(null);
    setSeasons([]);
    setMatches([]);
    setMatchStats(null);
    setSelectedMatchForStats('');
  };

  const handleSeasonChange = (seasonId: string) => {
    const season = seasons.find(s => s.season_ID === seasonId);
    setSelectedSeason(season || null);
    // Don't reset matches here - let loadMatches handle it to avoid flicker
    setMatchStats(null);
    setSelectedMatchForStats('');
    setSeasonSearch(''); // Clear search when season is selected
  };

  // Filter seasons based on search
  const filteredSeasons = seasons.filter(season => {
    if (!seasonSearch) return true;
    const searchLower = seasonSearch.toLowerCase();
    
    // Build searchable text from all season info
    const searchableText = [
      `season ${season.season_number}`,
      season.season_number.toString(),
      season.is_started && !season.is_finished ? 'active' : '',
      season.is_finished ? 'finished' : '',
      !season.is_started ? 'not started' : '',
      `${season.completed_matches}/${season.total_matches}`,
      `${season.completed_matches}`,
      `${season.total_matches}`,
    ].join(' ').toLowerCase();
    
    return searchableText.includes(searchLower);
  });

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
            <CardDescription>Choose a season to view matches</CardDescription>
          </CardHeader>
          <CardContent>
            {seasons.length === 0 ? (
              <p className="text-gray-500">No seasons available for this league</p>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Label>Search Seasons</Label>
                  <div className="relative mt-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search by season number or status..."
                      className="w-full border rounded px-10 py-2"
                      value={seasonSearch}
                      onChange={(e) => setSeasonSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Season</Label>
                  <select
                    className="w-full border rounded px-3 py-2"
                    value={selectedSeason?.season_ID || ''}
                    onChange={(e) => handleSeasonChange(e.target.value)}
                  >
                    <option value="">-- Select a season --</option>
                    {filteredSeasons.length === 0 ? (
                      <option disabled>No seasons match your search</option>
                    ) : (
                      filteredSeasons.map((season) => (
                        <option key={season.season_ID} value={season.season_ID}>
                          Season {season.season_number}
                          {season.is_started && !season.is_finished ? ' (Active)' : ''}
                          {season.is_finished ? ' (Finished)' : ''}
                          {' - '}{season.completed_matches}/{season.total_matches} matches
                        </option>
                      ))
                    )}
                  </select>
                </div>
                {selectedSeason && (
                  <div className="flex gap-2 mt-2">
                    <Badge variant={selectedSeason.is_started && !selectedSeason.is_finished ? 'default' : 'outline'}>
                      {selectedSeason.is_started && !selectedSeason.is_finished ? 'Active' : selectedSeason.is_finished ? 'Finished' : 'Not Started'}
                    </Badge>
                    <Badge variant="secondary">
                      {selectedSeason.completed_matches}/{selectedSeason.total_matches} matches completed
                    </Badge>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Match Stats */}
      {selectedLeague && selectedSeason && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Match Statistics
            </CardTitle>
            <CardDescription>
              Select a match to view detailed statistics - {selectedLeague.name} Season {selectedSeason.season_number}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {matches.length === 0 ? (
              <p className="text-gray-500">No matches available for this season</p>
            ) : (
              <>
                <div className="mb-4">
                  <Label>Select Match</Label>
                  <select
                    className="w-full border rounded px-3 py-2"
                    value={selectedMatchForStats}
                    onChange={(e) => handleOpenMatchStats(e.target.value)}
                  >
                    <option value="">-- Select a match --</option>
                    {matches.filter(m => m.status === 'completed').map((match) => (
                      <option key={match.match_ID} value={match.match_ID}>
                        Week {match.match_week}: {match.home_team_name} {match.home_score}-{match.away_score} {match.away_team_name} ({match.match_day}/{match.match_month}/{match.match_year})
                      </option>
                    ))}
                  </select>
                  {matches.filter(m => m.status === 'completed').length === 0 && (
                    <p className="text-sm text-gray-500 mt-2">No completed matches in this season yet</p>
                  )}
                </div>

                {matchStats && (
                  <div className="space-y-6 mt-6">
                    {/* Match Score Display */}
                    <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                      <div className="text-center">
                        <div className="text-2xl font-bold">{matchStats.match.home_team_name}</div>
                        <div className="text-sm text-gray-500">Home</div>
                      </div>
                      <div className="text-center">
                        <div className="text-4xl font-bold my-2">
                          {matchStats.match.home_score || 0} - {matchStats.match.away_score || 0}
                        </div>
                        <div className="text-sm text-gray-500">
                          {matchStats.match.match_day}/{matchStats.match.match_month}/{matchStats.match.match_year}
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold">{matchStats.match.away_team_name}</div>
                        <div className="text-sm text-gray-500">Away</div>
                      </div>
                    </div>

                    {/* Match Events */}
                    {matchStats.events && matchStats.events.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Match Events</h3>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Minute</TableHead>
                              <TableHead>Event</TableHead>
                              <TableHead>Player</TableHead>
                              <TableHead>Team</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {matchStats.events.map((event: any, idx: number) => (
                              <TableRow key={idx}>
                                <TableCell>{event.event_minute}&apos;</TableCell>
                                <TableCell>
                                  <Badge variant={
                                    event.event_type === 'goal' ? 'default' :
                                    event.event_type === 'yellow_card' ? 'secondary' :
                                    event.event_type === 'red_card' ? 'destructive' :
                                    'outline'
                                  }>
                                    {event.event_type}
                                  </Badge>
                                </TableCell>
                                <TableCell>{event.player_name}</TableCell>
                                <TableCell>{event.team_name}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* Player Performances */}
                    {matchStats.player_stats && matchStats.player_stats.length > 0 && (
                      <div>
                        <h3 className="text-lg font-semibold mb-3">Player Performances</h3>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Player</TableHead>
                              <TableHead>Team</TableHead>
                              <TableHead>Goals</TableHead>
                              <TableHead>Assists</TableHead>
                              <TableHead>Yellow</TableHead>
                              <TableHead>Red</TableHead>
                              <TableHead>Rating</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {matchStats.player_stats.map((stat: any) => (
                              <TableRow key={stat.player_ID}>
                                <TableCell className="font-medium">{stat.player_name}</TableCell>
                                <TableCell>{stat.team_name}</TableCell>
                                <TableCell>{stat.goals || 0}</TableCell>
                                <TableCell>{stat.assists || 0}</TableCell>
                                <TableCell>{stat.yellow_card || 0}</TableCell>
                                <TableCell>{stat.red_card || 0}</TableCell>
                                <TableCell>{stat.rating ? stat.rating.toFixed(1) : 'N/A'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}

                    {/* No events/stats message */}
                    {(!matchStats.events || matchStats.events.length === 0) && 
                     (!matchStats.player_stats || matchStats.player_stats.length === 0) && (
                      <p className="text-gray-500 text-center py-4">No detailed statistics available for this match</p>
                    )}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
