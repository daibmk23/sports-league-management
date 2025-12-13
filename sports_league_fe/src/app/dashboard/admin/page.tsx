'use client';

import React, { useState, useEffect } from 'react';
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
import {
  Trophy, Users, Calendar, Play, RefreshCw, LogOut, AlertCircle, CheckCircle
} from 'lucide-react';
import { adminApi } from '@/lib/api-helpers';

interface League {
  league_ID: string;
  name: string;
  country: string;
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
}

interface Referee {
  referee_ID: string;
  user_name: string;
  licence_no: string;
  years_of_experience: number;
}

interface SeasonCheck {
  can_start: boolean;
  teams_ready: boolean;
  team_count: number;
  min_teams: number;
  teams_without_coach: string[];
  teams_without_medical: string[];
}

export default function AdminDashboard() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [referees, setReferees] = useState<Referee[]>([]);
  const [seasonCheck, setSeasonCheck] = useState<SeasonCheck | null>(null);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'fixtures' | 'referees'>('overview');

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedLeague) {
      loadLeagueData(selectedLeague.league_ID);
    }
  }, [selectedLeague]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const stateRes = await adminApi.getAppState();
      setSystemDate(stateRes);

      const leaguesRes = await adminApi.getLeagues();
      setLeagues(leaguesRes.leagues || []);
      
      if (leaguesRes.leagues && leaguesRes.leagues.length > 0) {
        setSelectedLeague(leaguesRes.leagues[0]);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadLeagueData = async (leagueId: string) => {
    try {
      const fixturesRes = await adminApi.getFixtures(leagueId);
      setMatches(fixturesRes.matches || []);

      const refereesRes = await adminApi.getReferees(leagueId);
      setReferees(refereesRes.referees || []);

      const checkRes = await adminApi.checkSeasonConditions(leagueId);
      setSeasonCheck(checkRes);
    } catch (err: any) {
      console.error('Failed to load league data:', err);
    }
  };

  const handleStartSeason = async () => {
    if (!selectedLeague) return;
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.startSeason(selectedLeague.league_ID);
      setSuccess(`Season started! ${res.total_matches} matches created.`);
      loadLeagueData(selectedLeague.league_ID);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start season');
    }
  };

  const handleAdvanceDay = async () => {
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.advanceDay();
      setSystemDate(res.new_date);
      setSuccess(`Day advanced to ${res.new_date.day}/${res.new_date.month}/${res.new_date.year}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to advance day');
    }
  };

  const handleAssignReferee = async (matchId: string, refereeId: string) => {
    setError('');
    setSuccess('');
    try {
      await adminApi.assignReferee(matchId, refereeId);
      setSuccess('Referee assigned successfully');
      if (selectedLeague) {
        loadLeagueData(selectedLeague.league_ID);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to assign referee');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sport_league_user');
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            {systemDate && (
              <p className="text-sm text-gray-500">
                System Date: {systemDate.day}/{systemDate.month}/{systemDate.year}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleAdvanceDay}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Advance Day
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700">{error}</span>
          </div>
        )}
        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            <span className="text-green-700">{success}</span>
          </div>
        )}

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Trophy className="h-5 w-5 mr-2" />
              Leagues
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2 flex-wrap">
              {leagues.map((league) => (
                <Button
                  key={league.league_ID}
                  variant={selectedLeague?.league_ID === league.league_ID ? 'default' : 'outline'}
                  onClick={() => setSelectedLeague(league)}
                >
                  {league.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {selectedLeague && (
          <>
            {seasonCheck && (
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Season Status - {selectedLeague.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-500">Teams</div>
                      <div className="text-2xl font-bold">{seasonCheck.team_count}</div>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-500">Matches</div>
                      <div className="text-2xl font-bold">{matches.length}</div>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-500">Can Start</div>
                      <Badge variant={seasonCheck.can_start ? 'default' : 'destructive'}>
                        {seasonCheck.can_start ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      {matches.length === 0 && seasonCheck.can_start && (
                        <Button onClick={handleStartSeason} className="w-full">
                          <Play className="h-4 w-4 mr-2" />
                          Start Season
                        </Button>
                      )}
                      {matches.length > 0 && (
                        <Badge variant="outline">Season Active</Badge>
                      )}
                    </div>
                  </div>
                  
                  {!seasonCheck.can_start && (
                    <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
                      <p className="font-medium text-yellow-800">Cannot start season:</p>
                      <ul className="list-disc list-inside text-sm text-yellow-700 mt-2">
                        {!seasonCheck.teams_ready && (
                          <li>Need at least {seasonCheck.min_teams} teams (have {seasonCheck.team_count})</li>
                        )}
                        {seasonCheck.teams_without_coach?.length > 0 && (
                          <li>Teams without coach: {seasonCheck.teams_without_coach.join(', ')}</li>
                        )}
                        {seasonCheck.teams_without_medical?.length > 0 && (
                          <li>Teams without medical staff: {seasonCheck.teams_without_medical.join(', ')}</li>
                        )}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="flex gap-2 mb-4">
              <Button
                variant={activeTab === 'overview' ? 'default' : 'outline'}
                onClick={() => setActiveTab('overview')}
              >
                Overview
              </Button>
              <Button
                variant={activeTab === 'fixtures' ? 'default' : 'outline'}
                onClick={() => setActiveTab('fixtures')}
              >
                Fixtures
              </Button>
              <Button
                variant={activeTab === 'referees' ? 'default' : 'outline'}
                onClick={() => setActiveTab('referees')}
              >
                Referees
              </Button>
            </div>

            {activeTab === 'fixtures' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Fixtures
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {matches.length === 0 ? (
                    <p className="text-gray-500">No fixtures yet. Start the season to generate fixtures.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Week</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Home</TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Away</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Referee</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {matches.map((match) => (
                          <TableRow key={match.match_ID}>
                            <TableCell>Week {match.match_week}</TableCell>
                            <TableCell>
                              {match.match_day}/{match.match_month}/{match.match_year}
                            </TableCell>
                            <TableCell className="font-medium">{match.home_team_name}</TableCell>
                            <TableCell>
                              {match.status === 'completed' 
                                ? `${match.home_score} - ${match.away_score}`
                                : '-'
                              }
                            </TableCell>
                            <TableCell className="font-medium">{match.away_team_name}</TableCell>
                            <TableCell>
                              <Badge variant={
                                match.status === 'completed' ? 'default' :
                                match.status === 'in_progress' ? 'destructive' :
                                'secondary'
                              }>
                                {match.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {match.referee_name || (
                                <span className="text-red-500">Not assigned</span>
                              )}
                            </TableCell>
                            <TableCell>
                              {!match.referee_name && (
                                <select
                                  className="border rounded px-2 py-1 text-sm"
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      handleAssignReferee(match.match_ID, e.target.value);
                                    }
                                  }}
                                  defaultValue=""
                                >
                                  <option value="">Assign Referee</option>
                                  {referees.map((ref) => (
                                    <option key={ref.referee_ID} value={ref.referee_ID}>
                                      {ref.user_name}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'referees' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Referees
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>License No</TableHead>
                        <TableHead>Experience</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {referees.map((referee) => (
                        <TableRow key={referee.referee_ID}>
                          <TableCell className="font-medium">{referee.user_name}</TableCell>
                          <TableCell>{referee.licence_no}</TableCell>
                          <TableCell>{referee.years_of_experience} years</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Upcoming Matches</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {matches
                      .filter(m => m.status !== 'completed')
                      .slice(0, 5)
                      .map((match) => (
                        <div key={match.match_ID} className="flex justify-between items-center py-2 border-b last:border-0">
                          <div>
                            <span className="font-medium">{match.home_team_name}</span>
                            <span className="text-gray-400 mx-2">vs</span>
                            <span className="font-medium">{match.away_team_name}</span>
                          </div>
                          <div className="text-sm text-gray-500">
                            {match.match_day}/{match.match_month}
                          </div>
                        </div>
                      ))}
                    {matches.filter(m => m.status !== 'completed').length === 0 && (
                      <p className="text-gray-500">No upcoming matches</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Quick Stats</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total Matches</span>
                        <span className="font-bold">{matches.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Completed</span>
                        <span className="font-bold">
                          {matches.filter(m => m.status === 'completed').length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Without Referee</span>
                        <span className="font-bold text-red-500">
                          {matches.filter(m => !m.referee_name).length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Referees Available</span>
                        <span className="font-bold">{referees.length}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
