'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Trophy, Users, Calendar, ChevronRight, Play, Plus, Settings, 
  AlertCircle, CheckCircle, Clock, DollarSign
} from 'lucide-react';
import { adminApi } from '@/lib/api-helpers';

interface League {
  league_ID: string;
  name: string;
  country: string;
  season: string;
  team_count?: number;
  current_week: number;
  current_day: number;
  current_month: number;
  current_year: number;
  is_transfer_window_open: boolean;
  is_started: boolean;
  is_finished: boolean;
}

interface Team {
  team_ID: string;
  name: string;
  budget: number;
  coach_name?: string;
  medical_staff_name?: string;
  player_count?: number;
  has_coach: boolean;
  has_medical: boolean;
}

export default function AdminDashboard() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'leagues' | 'create-league' | 'create-team'>('overview');
  const [systemDate, setSystemDate] = useState<{ current_day: number; current_month: number; current_year: number } | null>(null);

  // Create League Form
  const [newLeague, setNewLeague] = useState({
    name: '',
    country: '',
    season: '2025-2026',
    start_day: 9,
    start_month: 12,
    start_year: 2025,
  });

  // Create Team Form
  const [newTeam, setNewTeam] = useState({
    name: '',
    league_id: '',
    budget: 10000000,
    stadium_name: '',
    stadium_city: '',
    stadium_capacity: 30000,
  });

  useEffect(() => {
    loadLeagues();
    // fetch global app state (system date)
    (async () => {
      try {
        const st = await adminApi.getAppState();
        setSystemDate(st.app_state || null);
      } catch {
        // ignore
      }
    })();
  }, []);

  // When system date becomes available, use it to set sensible defaults for new league form
  useEffect(() => {
    if (!systemDate) return;
    setNewLeague(prev => ({
      ...prev,
      start_day: systemDate.current_day,
      start_month: systemDate.current_month,
      start_year: systemDate.current_year,
    }));
  }, [systemDate]);

  useEffect(() => {
    if (selectedLeague) {
      loadTeams(selectedLeague.league_ID);
    }
  }, [selectedLeague]);

  const loadLeagues = async () => {
    try {
      setLoading(true);
      const data = await adminApi.getLeagues();
      const ls = data.leagues || [];
      setLeagues(ls);
      if (ls.length > 0) {
        setSelectedLeague(ls[0]);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Failed to load leagues');
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async (leagueId: string) => {
    try {
      const data = await adminApi.getTeams(leagueId);
      setTeams(data.teams || []);
    } catch (err: unknown) {
      console.error('Failed to load teams:', err);
    }
  };

  const handleCreateLeague = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createLeague(newLeague);
      await loadLeagues();
      setActiveTab('overview');
      setNewLeague({
        name: '',
        country: '',
        season: '2025-2026',
        start_day: systemDate?.current_day ?? 9,
        start_month: systemDate?.current_month ?? 12,
        start_year: systemDate?.current_year ?? 2025,
      });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Failed to create league');
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createTeam(newTeam);
      if (selectedLeague) await loadTeams(selectedLeague.league_ID);
      setActiveTab('overview');
      setNewTeam({ name: '', league_id: '', budget: 10000000, stadium_name: '', stadium_city: '', stadium_capacity: 30000 });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      setError(error.response?.data?.error || 'Failed to create team');
    }
  };

  const handleStartLeague = async (leagueId: string) => {
    try {
      const result = await adminApi.startLeague(leagueId);
      alert(result.message || 'League started successfully!');
      await loadLeagues();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to start league');
    }
  };

  const handleAdvanceDay = async (leagueId: string) => {
    try {
      const result = await adminApi.advanceDay(leagueId);
      alert(`Day advanced: ${result.previous_date} → ${result.new_date}`);
      await loadLeagues();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Cannot advance day yet');
    }
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);
  };

  const checkLeagueReadiness = (leagueTeams: Team[]) => {
    const issues: string[] = [];
    if (leagueTeams.length < 2) issues.push('Need at least 2 teams');
    leagueTeams.forEach(team => {
      if (!team.has_coach) issues.push(`${team.name} needs a coach`);
      if (!team.has_medical) issues.push(`${team.name} needs medical staff`);
    });
    return issues;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-1">Manage leagues, teams, and season progress</p>
        {systemDate && (
          <p className="text-gray-500 mt-1 text-sm">System date: {formatDate(systemDate.current_day, systemDate.current_month, systemDate.current_year)}</p>
        )}
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle className="w-5 h-5" />
          {error}
          <button onClick={() => setError('')} className="ml-auto text-red-500 hover:text-red-700">×</button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-6 border-b pb-4">
        <Button
          variant={activeTab === 'overview' ? 'default' : 'outline'}
          onClick={() => setActiveTab('overview')}
        >
          <Trophy className="w-4 h-4 mr-2" />
          Overview
        </Button>
        <Button
          variant={activeTab === 'leagues' ? 'default' : 'outline'}
          onClick={() => setActiveTab('leagues')}
        >
          <Calendar className="w-4 h-4 mr-2" />
          League Management
        </Button>
        <Button
          variant={activeTab === 'create-league' ? 'default' : 'outline'}
          onClick={() => setActiveTab('create-league')}
        >
          <Plus className="w-4 h-4 mr-2" />
          Create League
        </Button>
        <Button
          variant={activeTab === 'create-team' ? 'default' : 'outline'}
          onClick={() => setActiveTab('create-team')}
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Team
        </Button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="grid gap-6">
          {/* League Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            {leagues.map((league) => (
              <Card key={league.league_ID} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-xl">{league.name}</CardTitle>
                      <CardDescription>{league.country} • {league.season}</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      {league.is_started ? (
                        <Badge variant="default" className="bg-green-500">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Not Started</Badge>
                      )}
                      {league.is_transfer_window_open && (
                        <Badge variant="outline" className="border-blue-500 text-blue-500">Transfer Open</Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        Current: {formatDate(league.current_day, league.current_month, league.current_year)}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        Week {league.current_week}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {!league.is_started ? (
                        <Button
                          size="sm"
                          onClick={() => handleStartLeague(league.league_ID)}
                          className="bg-green-600 hover:bg-green-700"
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Start League
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleAdvanceDay(league.league_ID)}
                        >
                          <ChevronRight className="w-4 h-4 mr-1" />
                          Advance Day
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedLeague(league);
                          setActiveTab('leagues');
                        }}
                      >
                        <Settings className="w-4 h-4 mr-1" />
                        Manage
                      </Button>
                    </div>
                    <div className="mt-3 text-sm text-gray-600">
                      <span className="mr-4">Teams: <strong>{league.team_count ?? '—'}</strong></span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick Stats */}
          <div className="grid md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <Trophy className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{leagues.length}</p>
                    <p className="text-sm text-gray-500">Active Leagues</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-100 rounded-full">
                    <Users className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{leagues.reduce((s, l) => s + (l.team_count || 0), 0)}</p>
                    <p className="text-sm text-gray-500">Teams (total)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* League Management Tab */}
      {activeTab === 'leagues' && selectedLeague && (
        <div className="grid gap-6">
          {/* League Selector */}
          <div className="flex gap-2 flex-wrap">
            {leagues.map((league) => (
              <Button
                key={league.league_ID}
                variant={selectedLeague.league_ID === league.league_ID ? 'default' : 'outline'}
                onClick={() => setSelectedLeague(league)}
              >
                {league.name}
              </Button>
            ))}
          </div>

          {/* Teams in League */}
          <Card>
            <CardHeader>
              <CardTitle>Teams in {selectedLeague.name}</CardTitle>
              <CardDescription>
                {teams.length} teams registered
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Readiness Check */}
              {!selectedLeague.is_started && (
                <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <h4 className="font-semibold text-yellow-800 mb-2">League Readiness Check</h4>
                  {checkLeagueReadiness(teams).length === 0 ? (
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="w-5 h-5" />
                      All requirements met! League can be started.
                    </div>
                  ) : (
                    <ul className="list-disc list-inside text-yellow-700 text-sm">
                      {checkLeagueReadiness(teams).map((issue, i) => (
                        <li key={i}>{issue}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="grid gap-4">
                {teams.map((team) => (
                  <div
                    key={team.team_ID}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div>
                      <h4 className="font-semibold">{team.name}</h4>
                      <div className="flex gap-4 text-sm text-gray-500 mt-1">
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          {formatMoney(team.budget)}
                        </span>
                        <span>{team.player_count || 0} players</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {team.has_coach ? (
                        <Badge variant="default" className="bg-green-500">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Coach
                        </Badge>
                      ) : (
                        <Badge variant="destructive">No Coach</Badge>
                      )}
                      {team.has_medical ? (
                        <Badge variant="default" className="bg-green-500">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Medical
                        </Badge>
                      ) : (
                        <Badge variant="destructive">No Medical</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Create League Tab */}
      {activeTab === 'create-league' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Create New League</CardTitle>
            <CardDescription>Set up a new league with start date and season info</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateLeague} className="space-y-4">
              <div>
                <Label htmlFor="league-name">League Name</Label>
                <Input
                  id="league-name"
                  value={newLeague.name}
                  onChange={(e) => setNewLeague({ ...newLeague, name: e.target.value })}
                  placeholder="e.g., Bundesliga"
                  required
                />
              </div>
              <div>
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  value={newLeague.country}
                  onChange={(e) => setNewLeague({ ...newLeague, country: e.target.value })}
                  placeholder="e.g., Germany"
                  required
                />
              </div>
              <div>
                <Label htmlFor="season">Season</Label>
                <Input
                  id="season"
                  value={newLeague.season}
                  onChange={(e) => setNewLeague({ ...newLeague, season: e.target.value })}
                  placeholder="e.g., 2025-2026"
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="start-day">Start Day</Label>
                  <Input
                    id="start-day"
                    type="number"
                    min={1}
                    max={31}
                    value={newLeague.start_day}
                    onChange={(e) => setNewLeague({ ...newLeague, start_day: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="start-month">Start Month</Label>
                  <Input
                    id="start-month"
                    type="number"
                    min={1}
                    max={12}
                    value={newLeague.start_month}
                    onChange={(e) => setNewLeague({ ...newLeague, start_month: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="start-year">Start Year</Label>
                  <Input
                    id="start-year"
                    type="number"
                    min={systemDate?.current_year ?? 2025}
                    value={newLeague.start_year}
                    onChange={(e) => setNewLeague({ ...newLeague, start_year: parseInt(e.target.value) })}
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create League
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Create Team Tab */}
      {activeTab === 'create-team' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Create New Team</CardTitle>
            <CardDescription>Add a team to a league with budget and stadium</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div>
                <Label htmlFor="team-name">Team Name</Label>
                <Input
                  id="team-name"
                  value={newTeam.name}
                  onChange={(e) => setNewTeam({ ...newTeam, name: e.target.value })}
                  placeholder="e.g., Bayern Munich"
                  required
                />
              </div>
              <div>
                <Label htmlFor="team-league">League</Label>
                <select
                  id="team-league"
                  className="w-full p-2 border rounded-md"
                  value={newTeam.league_id}
                  onChange={(e) => setNewTeam({ ...newTeam, league_id: e.target.value })}
                  required
                >
                  <option value="">Select a league...</option>
                  {leagues.map((league) => (
                    <option key={league.league_ID} value={league.league_ID}>
                      {league.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="budget">Budget (€)</Label>
                <Input
                  id="budget"
                  type="number"
                  min={0}
                  value={newTeam.budget}
                  onChange={(e) => setNewTeam({ ...newTeam, budget: parseInt(e.target.value) })}
                  required
                />
              </div>
              <div className="border-t pt-4">
                <h4 className="font-semibold mb-3">Stadium Information (Optional)</h4>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="stadium-name">Stadium Name</Label>
                    <Input
                      id="stadium-name"
                      value={newTeam.stadium_name}
                      onChange={(e) => setNewTeam({ ...newTeam, stadium_name: e.target.value })}
                      placeholder="e.g., Allianz Arena"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="stadium-city">City</Label>
                      <Input
                        id="stadium-city"
                        value={newTeam.stadium_city}
                        onChange={(e) => setNewTeam({ ...newTeam, stadium_city: e.target.value })}
                        placeholder="e.g., Munich"
                      />
                    </div>
                    <div>
                      <Label htmlFor="stadium-capacity">Capacity</Label>
                      <Input
                        id="stadium-capacity"
                        type="number"
                        min={0}
                        value={newTeam.stadium_capacity}
                        onChange={(e) => setNewTeam({ ...newTeam, stadium_capacity: parseInt(e.target.value) })}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create Team
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
