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
  errors?: string[];
  team_count: number;
  referee_count?: number;
  min_referees?: number;
  teams_ready?: boolean;
  min_teams?: number;
  teams_without_coach?: string[];
  teams_without_medical?: string[];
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
  const [isSeasonFinished, setIsSeasonFinished] = useState(false);
  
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

  // Create referee form
  const [newRefereeName, setNewRefereeName] = useState('');
  const [newRefereeEmail, setNewRefereeEmail] = useState('');
  const [newRefereePassword, setNewRefereePassword] = useState('123456');
  const [newRefereeLeague, setNewRefereeLeague] = useState('');
  const [newRefereeLicence, setNewRefereeLicence] = useState('');
  const [newRefereeExperience, setNewRefereeExperience] = useState('0');

  // Create coach form
  const [newCoachName, setNewCoachName] = useState('');
  const [newCoachEmail, setNewCoachEmail] = useState('');
  const [newCoachPassword, setNewCoachPassword] = useState('123456');
  const [newCoachTeam, setNewCoachTeam] = useState('');
  const [newCoachExperience, setNewCoachExperience] = useState('0');

  // Create medical staff form
  const [newMedicalName, setNewMedicalName] = useState('');
  const [newMedicalEmail, setNewMedicalEmail] = useState('');
  const [newMedicalPassword, setNewMedicalPassword] = useState('123456');
  const [newMedicalTeam, setNewMedicalTeam] = useState('');
  const [newMedicalSpecialization, setNewMedicalSpecialization] = useState('General');

  // Seed market form
  const [seedPlayerCount, setSeedPlayerCount] = useState('50');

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
      
      // Check if season is finished by looking at seasons endpoint
      const seasonsRes = await adminApi.getSeasons(leagueId);
      const currentSeason = seasonsRes.seasons?.find((s: any) => s.is_started && !s.is_finished);
      const finishedSeason = seasonsRes.seasons?.find((s: any) => s.is_finished);
      setIsSeasonFinished(!currentSeason && finishedSeason);
      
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

  const handleFinishAndStartNewSeason = async () => {
    if (!selectedLeague) return;
    if (!confirm('Start a new season? Previous season is finished.')) return;
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.startNewSeason(selectedLeague.league_ID);
      setSuccess('New season started successfully!');
      loadLeagueData(selectedLeague.league_ID);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to start new season');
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

  const handleAdvanceDay = async (force: boolean = false) => {
    setError('');
    setSuccess('');
    try {
      const res = await adminApi.advanceDay(force);
      if (res.success === false && res.errors) {
        // Show errors and offer force option
        const errorMsg = res.errors.join('\n');
        const warningMsg = res.warnings?.length ? '\nWarnings:\n' + res.warnings.join('\n') : '';
        setError(`Cannot advance day:\n${errorMsg}${warningMsg}`);
        return;
      }
      
      // Parse new_date string (format: "2025-1-12") into object
      if (res.new_date) {
        const [year, month, day] = res.new_date.split('-').map(Number);
        setSystemDate({ day, month, year });
      }
      
      setSuccess(`Day advanced to ${res.new_date}`);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.errors) {
        const errorMsg = Array.isArray(data.errors) ? data.errors.join('\n') : data.errors;
        setError(`Cannot advance day:\n${errorMsg}`);
      } else {
        setError(data?.error || 'Failed to advance day');
      }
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

  const handleCreateReferee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminApi.createReferee({
        league_ID: newRefereeLeague,
        user_name: newRefereeName,
        email: newRefereeEmail,
        password: newRefereePassword,
        licence_no: newRefereeLicence || undefined,
        years_of_experience: parseInt(newRefereeExperience),
      });
      setSuccess('Referee created successfully!');
      setNewRefereeName('');
      setNewRefereeEmail('');
      setNewRefereePassword('123456');
      setNewRefereeLeague('');
      setNewRefereeLicence('');
      setNewRefereeExperience('0');
      
      await loadData();
      if (selectedLeague) {
        await loadLeagueData(selectedLeague.league_ID);
      }
      setActiveTab('referees');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create referee');
    }
  };

  const handleCreateCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminApi.createCoach({
        team_ID: newCoachTeam,
        user_name: newCoachName,
        email: newCoachEmail,
        password: newCoachPassword,
        years_of_experience: parseInt(newCoachExperience),
      });
      setSuccess('Coach created successfully!');
      setNewCoachName('');
      setNewCoachEmail('');
      setNewCoachPassword('123456');
      setNewCoachTeam('');
      setNewCoachExperience('0');
      
      await loadData();
      if (selectedLeague) {
        await loadLeagueData(selectedLeague.league_ID);
      }
      setActiveTab('teams');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create coach');
    }
  };

  const handleCreateMedicalStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminApi.createMedicalStaff({
        team_ID: newMedicalTeam,
        user_name: newMedicalName,
        email: newMedicalEmail,
        password: newMedicalPassword,
        specialization: newMedicalSpecialization,
      });
      setSuccess('Medical staff created successfully!');
      setNewMedicalName('');
      setNewMedicalEmail('');
      setNewMedicalPassword('123456');
      setNewMedicalTeam('');
      setNewMedicalSpecialization('General');
      
      await loadData();
      if (selectedLeague) {
        await loadLeagueData(selectedLeague.league_ID);
      }
      setActiveTab('teams');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create medical staff');
    }
  };

  const handleSeedMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const result = await adminApi.seedMarketPlayers(parseInt(seedPlayerCount));
      setSuccess(`Successfully seeded ${result.created_count} players to the market!`);
      setSeedPlayerCount('50');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to seed market');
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
            <Button variant="outline" onClick={() => handleAdvanceDay(false)}>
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
                      <div className="flex flex-col gap-2">
                        {matches.length === 0 && seasonCheck.can_start && !isSeasonFinished && (
                          <Button onClick={handleCreateSeason} className="w-full">
                            <Play className="h-4 w-4 mr-2" />
                            Create New Season
                          </Button>
                        )}
                        {isSeasonFinished && (
                          <Button onClick={handleFinishAndStartNewSeason} className="w-full bg-green-600 hover:bg-green-700">
                            <Play className="h-4 w-4 mr-2" />
                            Start New Season
                          </Button>
                        )}
                        {matches.length > 0 && !isSeasonFinished && (
                          <Button onClick={handleCancelSeason} variant="destructive" className="w-full">
                            <RotateCcw className="h-4 w-4 mr-2" />
                            Cancel Season
                          </Button>
                        )}
                        <Button onClick={handleDeleteLeague} variant="destructive" className="w-full">
                          <AlertCircle className="h-4 w-4 mr-2" />
                          Delete League
                        </Button>
                      </div>
                    </div>
                  </div>
                  
                  {!seasonCheck.can_start && (
                    <div className="p-4 bg-yellow-50 rounded-lg">
                      <p className="font-medium text-yellow-800">Cannot start season:</p>
                      <ul className="list-disc list-inside text-sm text-yellow-700 mt-2">
                        {seasonCheck.errors?.map((error, idx) => (
                          <li key={idx}>{error}</li>
                        ))}
                        {/* Legacy display for backwards compatibility */}
                        {!seasonCheck.errors && seasonCheck.teams_ready === false && (
                          <li>Need at least {seasonCheck.min_teams} teams (have {seasonCheck.team_count})</li>
                        )}
                        {seasonCheck.teams_without_coach && seasonCheck.teams_without_coach.length > 0 && (
                          <li>Teams without coach: {seasonCheck.teams_without_coach.join(', ')}</li>
                        )}
                        {seasonCheck.teams_without_medical && seasonCheck.teams_without_medical.length > 0 && (
                          <li>Teams without medical staff: {seasonCheck.teams_without_medical.join(', ')}</li>
                        )}
                      </ul>
                      <div className="mt-4 p-3 bg-blue-50 rounded text-blue-700 text-sm">
                        <p className="font-medium">Quick Fix:</p>
                        <p>Go to the <span className="font-semibold">Create</span> tab to add missing referees, coaches, medical staff, or seed players to the market.</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="flex gap-2 mb-4 flex-wrap">
              <Button variant={activeTab === 'overview' ? 'default' : 'outline'} onClick={() => setActiveTab('overview')}>Overview</Button>
              <Button variant={activeTab === 'referees' ? 'default' : 'outline'} onClick={() => setActiveTab('referees')}>Referees</Button>
              <Button variant={activeTab === 'standings' ? 'default' : 'outline'} onClick={() => setActiveTab('standings')}>Standings</Button>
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

            {activeTab === 'create' && (
              <div className="space-y-6">
                {/* Row 1: League and Team */}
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
                        <div className="grid grid-cols-2 gap-2">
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
                        </div>
                        <Button type="submit" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Team
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                </div>

                {/* Row 2: Referee and Coach */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <UserCheck className="h-5 w-5 mr-2" />
                        Create Referee
                      </CardTitle>
                      <CardDescription>Add a referee to a league</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleCreateReferee} className="space-y-4">
                        <div>
                          <Label htmlFor="refereeName">Name</Label>
                          <Input
                            id="refereeName"
                            value={newRefereeName}
                            onChange={(e) => setNewRefereeName(e.target.value)}
                            placeholder="e.g., John Smith"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="refereeEmail">Email</Label>
                          <Input
                            id="refereeEmail"
                            type="email"
                            value={newRefereeEmail}
                            onChange={(e) => setNewRefereeEmail(e.target.value)}
                            placeholder="referee@example.com"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="refereePassword">Password</Label>
                          <Input
                            id="refereePassword"
                            type="text"
                            value={newRefereePassword}
                            onChange={(e) => setNewRefereePassword(e.target.value)}
                            placeholder="123456"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="refereeLeague">League</Label>
                          <select
                            id="refereeLeague"
                            value={newRefereeLeague}
                            onChange={(e) => setNewRefereeLeague(e.target.value)}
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
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label htmlFor="refereeLicence">Licence No (optional)</Label>
                            <Input
                              id="refereeLicence"
                              value={newRefereeLicence}
                              onChange={(e) => setNewRefereeLicence(e.target.value)}
                              placeholder="LIC123456"
                            />
                          </div>
                          <div>
                            <Label htmlFor="refereeExperience">Experience (years)</Label>
                            <Input
                              id="refereeExperience"
                              type="number"
                              value={newRefereeExperience}
                              onChange={(e) => setNewRefereeExperience(e.target.value)}
                              placeholder="0"
                            />
                          </div>
                        </div>
                        <Button type="submit" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Referee
                        </Button>
                      </form>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Users className="h-5 w-5 mr-2" />
                        Create Coach
                      </CardTitle>
                      <CardDescription>Add a coach to a team</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleCreateCoach} className="space-y-4">
                        <div>
                          <Label htmlFor="coachName">Name</Label>
                          <Input
                            id="coachName"
                            value={newCoachName}
                            onChange={(e) => setNewCoachName(e.target.value)}
                            placeholder="e.g., Alex Ferguson"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="coachEmail">Email</Label>
                          <Input
                            id="coachEmail"
                            type="email"
                            value={newCoachEmail}
                            onChange={(e) => setNewCoachEmail(e.target.value)}
                            placeholder="coach@example.com"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="coachPassword">Password</Label>
                          <Input
                            id="coachPassword"
                            type="text"
                            value={newCoachPassword}
                            onChange={(e) => setNewCoachPassword(e.target.value)}
                            placeholder="123456"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="coachTeam">Team</Label>
                          <select
                            id="coachTeam"
                            value={newCoachTeam}
                            onChange={(e) => setNewCoachTeam(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                            required
                          >
                            <option value="">Select Team (without coach)</option>
                            {teams.filter(t => !t.coach_name).map((team) => (
                              <option key={team.team_ID} value={team.team_ID}>
                                {team.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="coachExperience">Experience (years)</Label>
                          <Input
                            id="coachExperience"
                            type="number"
                            value={newCoachExperience}
                            onChange={(e) => setNewCoachExperience(e.target.value)}
                            placeholder="0"
                          />
                        </div>
                        <Button type="submit" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Coach
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                </div>

                {/* Row 3: Medical Staff and Seed Market */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Plus className="h-5 w-5 mr-2" />
                        Create Medical Staff
                      </CardTitle>
                      <CardDescription>Add medical staff to a team</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleCreateMedicalStaff} className="space-y-4">
                        <div>
                          <Label htmlFor="medicalName">Name</Label>
                          <Input
                            id="medicalName"
                            value={newMedicalName}
                            onChange={(e) => setNewMedicalName(e.target.value)}
                            placeholder="e.g., Dr. James Wilson"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="medicalEmail">Email</Label>
                          <Input
                            id="medicalEmail"
                            type="email"
                            value={newMedicalEmail}
                            onChange={(e) => setNewMedicalEmail(e.target.value)}
                            placeholder="medical@example.com"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="medicalPassword">Password</Label>
                          <Input
                            id="medicalPassword"
                            type="text"
                            value={newMedicalPassword}
                            onChange={(e) => setNewMedicalPassword(e.target.value)}
                            placeholder="123456"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="medicalTeam">Team</Label>
                          <select
                            id="medicalTeam"
                            value={newMedicalTeam}
                            onChange={(e) => setNewMedicalTeam(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                            required
                          >
                            <option value="">Select Team (without medical)</option>
                            {teams.filter(t => !t.medical_staff_name).map((team) => (
                              <option key={team.team_ID} value={team.team_ID}>
                                {team.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label htmlFor="medicalSpecialization">Specialization</Label>
                          <select
                            id="medicalSpecialization"
                            value={newMedicalSpecialization}
                            onChange={(e) => setNewMedicalSpecialization(e.target.value)}
                            className="w-full border rounded px-3 py-2"
                          >
                            <option value="General">General</option>
                            <option value="Physiotherapist">Physiotherapist</option>
                            <option value="Sports Medicine">Sports Medicine</option>
                            <option value="Orthopedic">Orthopedic</option>
                          </select>
                        </div>
                        <Button type="submit" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Medical Staff
                        </Button>
                      </form>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Users className="h-5 w-5 mr-2" />
                        Seed Player Market
                      </CardTitle>
                      <CardDescription>Add free agent players to the market for teams to purchase</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleSeedMarket} className="space-y-4">
                        <div>
                          <Label htmlFor="seedCount">Number of Players to Create</Label>
                          <Input
                            id="seedCount"
                            type="number"
                            min="1"
                            max="500"
                            value={seedPlayerCount}
                            onChange={(e) => setSeedPlayerCount(e.target.value)}
                            placeholder="50"
                            required
                          />
                        </div>
                        <div className="p-4 bg-blue-50 rounded-lg text-sm text-blue-700">
                          <p className="font-medium">What this does:</p>
                          <ul className="list-disc list-inside mt-2 space-y-1">
                            <li>Creates free agent players with random names</li>
                            <li>Assigns random positions (GK, CB, LB, RB, CDM, CM, CAM, LW, RW, ST)</li>
                            <li>Sets market values based on position and age</li>
                            <li>Players become available in the transfer market</li>
                            <li>Coaches can then buy these players for their teams</li>
                          </ul>
                        </div>
                        <Button type="submit" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Seed {seedPlayerCount} Players
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
