'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Trophy, Users, Calendar, Play, RefreshCw, LogOut, AlertCircle, CheckCircle,
  Plus, RotateCcw, TrendingUp, Award, UserCheck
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
  total_matches: number;
}

interface SeasonCheck {
  can_start: boolean;
  teams_ready: boolean;
  team_count: number;
  min_teams: number;
  teams_without_coach: string[];
  teams_without_medical: string[];
}

interface Standing {
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  points: number;
}

interface TopScorer {
  player_name: string;
  team_name: string;
  goals: number;
  assists: number;
}

interface Team {
  team_ID: string;
  league_ID: string;
  name: string;
  budget: number;
  stadium_name: string;
  coach_name?: string;
  medical_staff_name?: string;
  player_count: number;
}

export default function AdminDashboard() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [referees, setReferees] = useState<Referee[]>([]);
  const [seasonCheck, setSeasonCheck] = useState<SeasonCheck | null>(null);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [topScorers, setTopScorers] = useState<TopScorer[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'fixtures' | 'referees' | 'standings' | 'teams' | 'create' | 'match-stats' | 'player-stats'>('overview');
  const [playerStats, setPlayerStats] = useState<any[]>([]);
  const [selectedMatchForStats, setSelectedMatchForStats] = useState<string>('');
  const [matchStats, setMatchStats] = useState<any>(null);

  // Create league form
  const [newLeagueName, setNewLeagueName] = useState('');
  const [newLeagueCountry, setNewLeagueCountry] = useState('');

  // Create team form
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamLeague, setNewTeamLeague] = useState('');
  const [newTeamBudget, setNewTeamBudget] = useState('10000000');
  const [newTeamStadium, setNewTeamStadium] = useState('');
  const [newTeamStadiumCity, setNewTeamStadiumCity] = useState('');
  const [newTeamStadiumCapacity, setNewTeamStadiumCapacity] = useState('50000');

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

      const teamsRes = await adminApi.getTeams();
      setTeams(teamsRes.teams || []);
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

      const standingsRes = await adminApi.getStandings(leagueId);
      setStandings(standingsRes.standings || []);

      const scorersRes = await adminApi.getTopScorers(leagueId);
      setTopScorers(scorersRes.top_scorers || []);
      
      // Load player statistics if on that tab
      if (activeTab === 'player-stats') {
        const statsRes = await adminApi.getSeasonPlayerStatistics(leagueId);
        setPlayerStats(statsRes.statistics || []);
      }
    } catch (err: any) {
      console.error('Failed to load league data:', err);
    }
  };

  const handleCreateSeason = async () => {
    if (!selectedLeague) return;
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.startSeason(selectedLeague.league_ID);
      setSuccess(`New season created! ${res.total_matches} matches created across ${res.total_weeks} weeks.`);
      loadLeagueData(selectedLeague.league_ID);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create season');
    }
  };



  const handleCancelSeason = async () => {
    if (!selectedLeague) return;
    if (!confirm('Cancel the started season? This will remove the season if allowed.')) return;
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.cancelSeason(selectedLeague.league_ID);
      setSuccess(res.message || 'Season cancelled successfully');
      // After cancellation, refresh leagues and league data
      await loadData();
      setSelectedLeague(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to cancel season');
    }
  };

  const handleDeleteLeague = async () => {
    if (!selectedLeague) return;
    if (!confirm(`Delete league ${selectedLeague.name}? This will permanently remove teams, staff, matches and the league.`)) return;
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.deleteLeague(selectedLeague.league_ID);
      setSuccess(res.message || 'League deleted successfully');
      await loadData();
      setSelectedLeague(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete league');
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

  const handleAssignReferee = async (matchId: string, refereeId: string | null) => {
    setError('');
    setSuccess('');
    try {
      await adminApi.assignReferee(matchId, refereeId);
      setSuccess(refereeId ? 'Referee assigned successfully' : 'Referee unassigned successfully');
      if (selectedLeague) {
        loadLeagueData(selectedLeague.league_ID);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to assign referee');
    }
  };

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const result = await adminApi.createLeague({
        name: newLeagueName,
        country: newLeagueCountry,
        season: '1',
        start_day: systemDate?.day || 1,
        start_month: systemDate?.month || 1,
        start_year: systemDate?.year || 2025,
      });
      setSuccess('League created successfully!');
      setNewLeagueName('');
      setNewLeagueCountry('');
      
      // Reload data and auto-select new league
      await loadData();
      
      // Find and select the newly created league
      const leaguesRes = await adminApi.getLeagues();
      const newLeague = leaguesRes.leagues?.find((l: League) => l.name === result.league.name);
      if (newLeague) {
        setSelectedLeague(newLeague);
      }
      
      // Switch to overview tab
      setActiveTab('overview');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create league');
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminApi.createTeam({
        name: newTeamName,
        league_ID: newTeamLeague,
        budget: parseFloat(newTeamBudget),
        stadium_name: newTeamStadium,
        stadium_city: newTeamStadiumCity,
        stadium_capacity: parseInt(newTeamStadiumCapacity),
      });
      setSuccess('Team created successfully!');
      setNewTeamName('');
      setNewTeamStadium('');
      setNewTeamStadiumCity('');
      setNewTeamStadiumCapacity('50000');
      setNewTeamLeague('');
      setNewTeamBudget('10000000');
      
      // Reload data and refresh
      await loadData();
      if (selectedLeague) {
        await loadLeagueData(selectedLeague.league_ID);
      }
      
      // Switch to teams tab
      setActiveTab('teams');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create team');
    }
  };

  const handleOpenMatchStats = async (matchId: string) => {
    try {
      const result = await adminApi.getMatchStatistics(matchId);
      setMatchStats(result);
      setSelectedMatchForStats(matchId);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load match statistics');
    }
  };

  const handleLoadPlayerStats = async () => {
    if (!selectedLeague) return;
    try {
      const result = await adminApi.getSeasonPlayerStatistics(selectedLeague.league_ID);
      setPlayerStats(result.statistics || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load player statistics');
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
            <div className="flex gap-2 flex-wrap mb-4">
              {leagues.map((league) => (
                <Button
                  key={league.league_ID}
                  variant={selectedLeague?.league_ID === league.league_ID ? 'default' : 'outline'}
                  onClick={() => setSelectedLeague(league)}
                >
                  {league.name} ({league.country})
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
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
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
                        <Button onClick={handleCreateSeason} className="w-full">
                          <Play className="h-4 w-4 mr-2" />
                          Create New Season
                        </Button>
                      )}
                      {matches.length > 0 && (
                        <Button onClick={handleCancelSeason} variant="destructive" className="w-full">
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Cancel Season
                        </Button>
                      )}
                    </div>
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <Button onClick={handleDeleteLeague} variant="destructive" className="w-full">
                        <AlertCircle className="h-4 w-4 mr-2" />
                        Delete League
                      </Button>
                    </div>
                  </div>
                  
                  {!seasonCheck.can_start && (
                    <div className="p-4 bg-yellow-50 rounded-lg">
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

            <div className="flex gap-2 mb-4 flex-wrap">
              <Button variant={activeTab === 'overview' ? 'default' : 'outline'} onClick={() => setActiveTab('overview')}>Overview</Button>
              <Button variant={activeTab === 'fixtures' ? 'default' : 'outline'} onClick={() => setActiveTab('fixtures')}>Fixtures</Button>
              <Button variant={activeTab === 'referees' ? 'default' : 'outline'} onClick={() => setActiveTab('referees')}>Referees</Button>
              <Button variant={activeTab === 'standings' ? 'default' : 'outline'} onClick={() => setActiveTab('standings')}>Standings</Button>
              <Button variant={activeTab === 'match-stats' ? 'default' : 'outline'} onClick={() => { setActiveTab('match-stats'); }}>Match Stats</Button>
              <Button variant={activeTab === 'player-stats' ? 'default' : 'outline'} onClick={() => { setActiveTab('player-stats'); handleLoadPlayerStats(); }}>Player Stats</Button>
              <Button variant={activeTab === 'teams' ? 'default' : 'outline'} onClick={() => setActiveTab('teams')}>Teams</Button>
              <Button variant={activeTab === 'create' ? 'default' : 'outline'} onClick={() => setActiveTab('create')}>Create</Button>
            </div>

            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <TrendingUp className="h-5 w-5 mr-2" />
                      Top Scorers
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {topScorers.length > 0 ? (
                      <div className="space-y-2">
                        {topScorers.slice(0, 5).map((scorer, idx) => (
                          <div key={idx} className="flex justify-between items-center py-2 border-b last:border-0">
                            <div>
                              <span className="font-medium">{scorer.player_name}</span>
                              <span className="text-sm text-gray-500 ml-2">({scorer.team_name})</span>
                            </div>
                            <div className="flex gap-3">
                              <Badge variant="default">{scorer.goals} goals</Badge>
                              <Badge variant="outline">{scorer.assists} assists</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-gray-500">No goals scored yet</p>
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

            {activeTab === 'standings' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Award className="h-5 w-5 mr-2" />
                    League Standings
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {standings.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Pos</TableHead>
                          <TableHead>Team</TableHead>
                          <TableHead className="text-center">P</TableHead>
                          <TableHead className="text-center">W</TableHead>
                          <TableHead className="text-center">D</TableHead>
                          <TableHead className="text-center">L</TableHead>
                          <TableHead className="text-center">GF</TableHead>
                          <TableHead className="text-center">GA</TableHead>
                          <TableHead className="text-center">GD</TableHead>
                          <TableHead className="text-center">Pts</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {standings.map((team, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{idx + 1}</TableCell>
                            <TableCell className="font-medium">{team.team_name}</TableCell>
                            <TableCell className="text-center">{team.played}</TableCell>
                            <TableCell className="text-center">{team.won}</TableCell>
                            <TableCell className="text-center">{team.drawn}</TableCell>
                            <TableCell className="text-center">{team.lost}</TableCell>
                            <TableCell className="text-center">{team.goals_for}</TableCell>
                            <TableCell className="text-center">{team.goals_against}</TableCell>
                            <TableCell className="text-center">{team.goal_difference}</TableCell>
                            <TableCell className="text-center font-bold">{team.points}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <p className="text-gray-500">No standings available. Start the season to see standings.</p>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'teams' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Teams
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Team</TableHead>
                        <TableHead>Budget</TableHead>
                        <TableHead>Stadium</TableHead>
                        <TableHead>Coach</TableHead>
                        <TableHead>Medical Staff</TableHead>
                        <TableHead>Players</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {teams.filter(t => t.league_ID === selectedLeague?.league_ID).map((team) => (
                        <TableRow key={team.team_ID}>
                          <TableCell className="font-medium">{team.name}</TableCell>
                          <TableCell>${team.budget?.toLocaleString()}</TableCell>
                          <TableCell>{team.stadium_name || 'N/A'}</TableCell>
                          <TableCell>
                            {team.coach_name ? (
                              <Badge variant="default">{team.coach_name}</Badge>
                            ) : (
                              <Badge variant="outline">No Coach</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            {team.medical_staff_name ? (
                              <Badge variant="default">{team.medical_staff_name}</Badge>
                            ) : (
                              <Badge variant="outline">No Medical</Badge>
                            )}
                          </TableCell>
                          <TableCell>{team.player_count || 0} players</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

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
                    <p className="text-gray-500">No fixtures yet. Create a new season to generate fixtures.</p>
                  ) : (
                    <div className="space-y-8">
                      {/* Group matches by week */}
                      {Array.from(new Set(matches.map(m => m.match_week))).sort((a, b) => a - b).map((week) => {
                        const weekMatches = matches.filter(m => m.match_week === week);
                        return (
                          <div key={week} className="border rounded-lg p-4">
                            <h3 className="text-lg font-semibold mb-4">Week {week}</h3>
                            <Table>
                              <TableHeader>
                                <TableRow>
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
                                {weekMatches.map((match) => (
                                  <TableRow key={match.match_ID}>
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
                                      {match.referee_name ? (
                                        <span className="text-green-600 font-medium">{match.referee_name}</span>
                                      ) : (
                                        <span className="text-red-500">Not assigned</span>
                                      )}
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex gap-2">
                                        <select
                                          className="border rounded px-2 py-1 text-sm"
                                          onChange={(e) => {
                                            if (e.target.value === 'unassign') {
                                              handleAssignReferee(match.match_ID, null);
                                            } else if (e.target.value) {
                                              handleAssignReferee(match.match_ID, e.target.value);
                                            }
                                            e.target.value = ''; // Reset dropdown
                                          }}
                                          defaultValue=""
                                        >
                                          <option value="">{match.referee_name ? 'Change Referee' : 'Assign Referee'}</option>
                                          {match.referee_name && (
                                            <option value="unassign" className="text-red-600">Unassign Referee</option>
                                          )}
                                          {referees.map((ref) => (
                                            <option key={ref.referee_ID} value={ref.referee_ID}>
                                              {ref.user_name}
                                            </option>
                                          ))}
                                        </select>
                                        {match.status === 'completed' && (
                                          <Button 
                                            size="sm" 
                                            variant="outline"
                                            onClick={() => {
                                              handleOpenMatchStats(match.match_ID);
                                              setActiveTab('match-stats');
                                            }}
                                          >
                                            Stats
                                          </Button>
                                        )}
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'referees' && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <UserCheck className="h-5 w-5 mr-2" />
                    Referees
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>License No</TableHead>
                        <TableHead>Experience (years)</TableHead>
                        <TableHead>Total Matches Officiated</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {referees.map((referee) => (
                        <TableRow key={referee.referee_ID}>
                          <TableCell className="font-medium">{referee.user_name}</TableCell>
                          <TableCell>{referee.licence_no}</TableCell>
                          <TableCell>{referee.years_of_experience} years</TableCell>
                          <TableCell>{referee.total_matches} matches</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {activeTab === 'match-stats' && (
              <Card>
                <CardHeader>
                  <CardTitle>Match Statistics</CardTitle>
                  <CardDescription>Select a match to view detailed statistics</CardDescription>
                </CardHeader>
                <CardContent>
                  {matches.length === 0 ? (
                    <p className="text-gray-500">No matches available</p>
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
                          {matches.map((match) => (
                            <option key={match.match_ID} value={match.match_ID}>
                              {match.home_team_name} vs {match.away_team_name} - Week {match.match_week}
                            </option>
                          ))}
                        </select>
                      </div>

                      {matchStats && (
                        <div className="space-y-6">
                          <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
                            <div className="text-center">
                              <div className="text-2xl font-bold">{matchStats.match.home_team_name}</div>
                              <div className="text-3xl font-bold my-2">{matchStats.match.home_score || 0}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold">{matchStats.match.away_team_name}</div>
                              <div className="text-3xl font-bold my-2">{matchStats.match.away_score || 0}</div>
                            </div>
                          </div>

                          {matchStats.events.length > 0 && (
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
                                      <TableCell>{event.event_minute}'</TableCell>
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

                          {matchStats.player_stats.length > 0 && (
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
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {activeTab === 'player-stats' && (
              <Card>
                <CardHeader>
                  <CardTitle>Season Player Statistics</CardTitle>
                  <CardDescription>All player performances this season</CardDescription>
                </CardHeader>
                <CardContent>
                  {playerStats.length === 0 ? (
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

            {activeTab === 'create' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Plus className="h-5 w-5 mr-2" />
                      Create League
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateLeague} className="space-y-4">
                      <div>
                        <Label htmlFor="leagueName">League Name</Label>
                        <Input
                          id="leagueName"
                          value={newLeagueName}
                          onChange={(e) => setNewLeagueName(e.target.value)}
                          placeholder="e.g., Premier League"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="leagueCountry">Country</Label>
                        <Input
                          id="leagueCountry"
                          value={newLeagueCountry}
                          onChange={(e) => setNewLeagueCountry(e.target.value)}
                          placeholder="e.g., England"
                          required
                        />
                      </div>
                      <Button type="submit" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Create League
                      </Button>
                    </form>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Plus className="h-5 w-5 mr-2" />
                      Create Team
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleCreateTeam} className="space-y-4">
                      <div>
                        <Label htmlFor="teamName">Team Name</Label>
                        <Input
                          id="teamName"
                          value={newTeamName}
                          onChange={(e) => setNewTeamName(e.target.value)}
                          placeholder="e.g., Manchester United"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="teamLeague">League</Label>
                        <select
                          id="teamLeague"
                          value={newTeamLeague}
                          onChange={(e) => setNewTeamLeague(e.target.value)}
                          className="w-full border rounded px-3 py-2"
                          required
                        >
                          <option value="">Select League</option>
                          {leagues.map((league) => (
                            <option key={league.league_ID} value={league.league_ID}>
                              {league.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <Label htmlFor="teamBudget">Budget ($)</Label>
                        <Input
                          id="teamBudget"
                          type="number"
                          value={newTeamBudget}
                          onChange={(e) => setNewTeamBudget(e.target.value)}
                          placeholder="10000000"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="teamStadium">Stadium Name</Label>
                        <Input
                          id="teamStadium"
                          value={newTeamStadium}
                          onChange={(e) => setNewTeamStadium(e.target.value)}
                          placeholder="e.g., Old Trafford"
                        />
                      </div>
                      <div>
                        <Label htmlFor="teamStadiumCity">Stadium City</Label>
                        <Input
                          id="teamStadiumCity"
                          value={newTeamStadiumCity}
                          onChange={(e) => setNewTeamStadiumCity(e.target.value)}
                          placeholder="e.g., Manchester"
                        />
                      </div>
                      <div>
                        <Label htmlFor="teamStadiumCapacity">Stadium Capacity</Label>
                        <Input
                          id="teamStadiumCapacity"
                          type="number"
                          value={newTeamStadiumCapacity}
                          onChange={(e) => setNewTeamStadiumCapacity(e.target.value)}
                          placeholder="50000"
                        />
                      </div>
                      <Button type="submit" className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Create Team
                      </Button>
                    </form>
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
