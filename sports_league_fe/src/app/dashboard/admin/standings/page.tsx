'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trophy, Medal, Calendar } from 'lucide-react';
import { adminApi } from '@/lib/api-helpers';

interface TeamStanding {
  position: number;
  team_ID: string;
  team_name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
  form?: string[];
}

interface League {
  league_ID: string;
  name: string;
  season: string;
  current_week: number;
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

export default function AdminStandingsPage() {
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>('');
  const [selectedSeason, setSelectedSeason] = useState<Season | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeagues();
  }, []);

  const loadSeasons = useCallback(async () => {
    if (!selectedLeague) return;
    try {
      setLoading(true);
      const data = await adminApi.getSeasons(selectedLeague);
      setSeasons(data.seasons || []);
      // Auto-select first season (most recent)
      if (data.seasons?.length > 0) {
        setSelectedSeason(data.seasons[0]);
      } else {
        setSelectedSeason(null);
      }
      // Reset standings
      setStandings([]);
    } catch (err) {
      console.error('Failed to load seasons:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedLeague]);

  useEffect(() => {
    if (selectedLeague) {
      loadSeasons();
    }
  }, [selectedLeague, loadSeasons]);

  const loadStandings = useCallback(async () => {
    if (!selectedLeague || !selectedSeason) return;
    try {
      setLoading(true);
      const data = await adminApi.getStandingsBySeason(selectedLeague, selectedSeason.season_ID);
      setStandings(data.standings || []);
    } catch (err) {
      console.error('Failed to load standings:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedLeague, selectedSeason]);

  useEffect(() => {
    if (selectedSeason) {
      loadStandings();
    }
  }, [selectedSeason, loadStandings]);

  const loadLeagues = async () => {
    try {
      const data = await adminApi.getLeagues();
      setLeagues(data.leagues || []);
      if (data.leagues?.length > 0) {
        setSelectedLeague(data.leagues[0].league_ID);
      }
    } catch (err) {
      console.error('Failed to load leagues:', err);
    }
  };

  const handleLeagueChange = (leagueId: string) => {
    setSelectedLeague(leagueId);
    setSelectedSeason(null);
    setSeasons([]);
    setStandings([]);
  };

  const handleSeasonChange = (seasonId: string) => {
    const season = seasons.find(s => s.season_ID === seasonId);
    setSelectedSeason(season || null);
    // Don't reset standings here - let loadStandings handle it to avoid flicker
  };

  const selectedLeagueData = leagues.find(l => l.league_ID === selectedLeague);

  const getPositionBadge = (position: number) => {
    if (position === 1) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-yellow-100 rounded-full">
          <Medal className="w-5 h-5 text-yellow-600" />
        </div>
      );
    }
    if (position === 2) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-gray-200 rounded-full">
          <Medal className="w-5 h-5 text-gray-500" />
        </div>
      );
    }
    if (position === 3) {
      return (
        <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
          <Medal className="w-5 h-5 text-orange-500" />
        </div>
      );
    }
    return (
      <div className="flex items-center justify-center w-8 h-8 bg-gray-50 rounded-full font-bold text-gray-600">
        {position}
      </div>
    );
  };

  const getFormIcon = (result: string) => {
    switch (result.toUpperCase()) {
      case 'W':
        return <div className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">W</div>;
      case 'D':
        return <div className="w-6 h-6 bg-gray-400 text-white rounded-full flex items-center justify-center text-xs font-bold">D</div>;
      case 'L':
        return <div className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold">L</div>;
      default:
        return null;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">League Standings</h1>
        <p className="text-gray-600 mt-1">Current league table and statistics</p>
      </div>

      {/* League Selector */}
      <Card className="mb-6">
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
                variant={selectedLeague === league.league_ID ? 'default' : 'outline'}
                onClick={() => handleLeagueChange(league.league_ID)}
              >
                {league.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Season Selector */}
      {selectedLeague && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Select Season
            </CardTitle>
            <CardDescription>Choose a season to view standings</CardDescription>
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

      {selectedLeagueData && selectedSeason && (
        <Card className="mb-6">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-3">
              <Trophy className="w-8 h-8 text-yellow-500" />
              <div>
                <CardTitle>{selectedLeagueData.name}</CardTitle>
                <CardDescription>
                  Season {selectedSeason.season_number}
                  {selectedSeason.is_started && !selectedSeason.is_finished && ' (Active)'}
                  {selectedSeason.is_finished && ' (Finished)'}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Standings Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : !selectedSeason ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>Please select a season to view standings</p>
          </CardContent>
        </Card>
      ) : standings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No standings available yet</p>
            <p className="text-sm mt-1">Standings will appear after matches are played</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">
                      Pos
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Team
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">
                      P
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">
                      W
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">
                      D
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">
                      L
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">
                      GF
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">
                      GA
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">
                      GD
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider w-16">
                      Pts
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Form
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {standings.map((team, index) => (
                    <tr
                      key={team.team_ID}
                      className={`hover:bg-gray-50 ${
                        index < 1 ? 'bg-green-50' : 
                        index >= standings.length - 1 ? 'bg-red-50' : ''
                      }`}
                    >
                      <td className="px-4 py-4">
                        {getPositionBadge(index + 1)}
                      </td>
                      <td className="px-4 py-4">
                        <span className="font-semibold text-gray-900">{team.team_name}</span>
                      </td>
                      <td className="px-4 py-4 text-center text-gray-600">{team.played}</td>
                      <td className="px-4 py-4 text-center text-green-600 font-medium">{team.wins}</td>
                      <td className="px-4 py-4 text-center text-gray-500">{team.draws}</td>
                      <td className="px-4 py-4 text-center text-red-600 font-medium">{team.losses}</td>
                      <td className="px-4 py-4 text-center text-gray-600">{team.goals_for}</td>
                      <td className="px-4 py-4 text-center text-gray-600">{team.goals_against}</td>
                      <td className="px-4 py-4 text-center font-medium">
                        <span className={Number(team.goals_for) - Number(team.goals_against) > 0 ? 'text-green-600' : Number(team.goals_for) - Number(team.goals_against) < 0 ? 'text-red-600' : 'text-gray-500'}>
                          {Number(team.goals_for) - Number(team.goals_against) > 0 ? '+' : ''}{Number(team.goals_for) - Number(team.goals_against)}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className="text-xl font-bold text-blue-600">{team.points}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex gap-1 justify-center">
                          {team.form?.slice(-5).map((result, i) => (
                            <React.Fragment key={i}>
                              {getFormIcon(result)}
                            </React.Fragment>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Legend */}
      <div className="mt-4 flex gap-6 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-100 border border-green-300 rounded"></div>
          <span>Champions League Qualification</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-red-100 border border-red-300 rounded"></div>
          <span>Relegation Zone</span>
        </div>
        <div className="flex items-center gap-4 ml-4">
          <span className="font-medium">Form:</span>
          <div className="flex items-center gap-1">
            <div className="w-5 h-5 bg-green-500 text-white rounded-full flex items-center justify-center text-xs font-bold">W</div>
            <span>Win</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-5 h-5 bg-gray-400 text-white rounded-full flex items-center justify-center text-xs font-bold">D</div>
            <span>Draw</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold">L</div>
            <span>Loss</span>
          </div>
        </div>
      </div>
    </div>
  );
}
