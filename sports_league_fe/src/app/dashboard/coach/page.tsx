'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Users, DollarSign, AlertCircle, CheckCircle, Send, X } from 'lucide-react';
import { coachApi, adminApi } from '@/lib/api-helpers';

interface Player {
  player_ID: string;
  user_name: string;
  position: string;
  jersey_number: number;
  nationality: string;
  age: number;
  market_value: number;
  wage: number;
  is_injured: boolean;
  is_suspended: boolean;
  is_listed: boolean;
  injury_description?: string;
  injury_recovery_day?: number;
  injury_recovery_month?: number;
  injury_recovery_year?: number;
  match_week?: number;
  end_day?: number;
  end_month?: number;
  end_year?: number;
  suspended_until_match?: string;
}

interface Match {
  match_ID: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  match_week?: number;
  status: string;
  is_home: boolean;
  team_side?: string;
  home_lineup_submitted: boolean;
  away_lineup_submitted: boolean;
  stadium_name?: string;
  stadium_city?: string;
  referee_name?: string;
  home_score?: number;
  away_score?: number;
}

export default function CoachDashboard() {
  const [squad, setSquad] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [unavailablePlayers, setUnavailablePlayers] = useState<any[]>([]);
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [user, setUser] = useState<any>(null);
  const [teamBudget, setTeamBudget] = useState<number>(0);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      const role = (u.role || '').toString().toLowerCase();
      if (role !== 'coach') {
        window.location.href = '/dashboard';
        return;
      }
      setUser(u);
      loadData();
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const dashboardRes = await coachApi.getDashboard();
      if (dashboardRes.coach) {
        setTeamBudget(dashboardRes.team_budget || dashboardRes.coach.budget || 0);
        setUser((prev: any) => ({
          ...prev,
          team_ID: dashboardRes.coach.team_ID,
          role_data: {
            ...prev?.role_data,
            team_ID: dashboardRes.coach.team_ID,
            team_name: dashboardRes.coach.team_name,
            budget: dashboardRes.team_budget || dashboardRes.coach.budget || 0
          }
        }));
      }

      const squadRes = await coachApi.getSquad();
      setSquad(squadRes.squad || []);

      const matchesRes = await coachApi.getMatches();
      const normalizedMatches = (matchesRes.matches || []).map((m: any) => ({
        ...m,
        is_home: m.team_side === 'home' || m.is_home === true,
      }));
      setMatches(normalizedMatches);

      try {
        const appState = await adminApi.getAppState();
        setSystemDate({
          day: appState.day,
          month: appState.month,
          year: appState.year
        });
      } catch (dateErr) {
        console.error('Failed to load system date:', dateErr);
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMatchForLineup = async (match: Match) => {
    if (selectedMatch?.match_ID === match.match_ID) {
      setSelectedMatch(null);
      setSelectedLineup([]);
      setAvailablePlayers([]);
      setUnavailablePlayers([]);
      return;
    }

    setSelectedMatch(match);
    setSelectedLineup([]);
    try {
      const res = await coachApi.getAvailablePlayers(match.match_ID);
      setAvailablePlayers(res.available || res.players || []);
      setUnavailablePlayers(res.unavailable || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load available players');
    }
  };

  const togglePlayerInLineup = (playerId: string) => {
    if (selectedLineup.includes(playerId)) {
      setSelectedLineup(selectedLineup.filter(id => id !== playerId));
    } else if (selectedLineup.length < 5) {
      setSelectedLineup([...selectedLineup, playerId]);
    }
  };

  const handleSubmitLineup = async () => {
    if (!selectedMatch) return;
    if (selectedLineup.length !== 5) {
      setError('You must select exactly 5 players');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.submitLineup(selectedMatch.match_ID, selectedLineup);
      setSuccess('Lineup submitted successfully!');
      setSelectedMatch(null);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit lineup');
    }
  };

  const getNextAllowedMatchId = (): string | null => {
    const sortedMatches = [...matches].sort((a, b) => {
      const dateA = new Date(a.match_year, a.match_month - 1, a.match_day);
      const dateB = new Date(b.match_year, b.match_month - 1, b.match_day);
      return dateA.getTime() - dateB.getTime();
    });
    
    let lastCompletedIndex = -1;
    for (let i = sortedMatches.length - 1; i >= 0; i--) {
      if (sortedMatches[i].status === 'completed') {
        lastCompletedIndex = i;
        break;
      }
    }
    
    const nextMatchIndex = lastCompletedIndex + 1;
    if (nextMatchIndex < sortedMatches.length && sortedMatches[nextMatchIndex].status !== 'completed') {
      return sortedMatches[nextMatchIndex].match_ID;
    }
    
    return null;
  };
  
  const nextAllowedMatchId = getNextAllowedMatchId();
  
  const isLineupSubmissionAllowed = (matchId: string): boolean => {
    return matchId === nextAllowedMatchId;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const upcomingMatches = matches.filter(m => m.status === 'scheduled' || m.status === 'lineup_pending' || !m.status).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Coach Dashboard</h2>
            {systemDate && (
              <p className="text-sm text-gray-500 mt-1">
                System Date: {systemDate.day}/{systemDate.month}/{systemDate.year}
              </p>
            )}
            {user?.role_data?.team_name && (
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-2">
                <span className="font-medium">{user.role_data.team_name}</span>
                <span className="flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />
                  Budget: ${teamBudget?.toLocaleString() || '0'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">{success}</span>
        </div>
      )}

      {/* Lineup Selection Panel */}
      {selectedMatch && (
        <Card className="border-2 border-blue-500">
          <CardHeader className="bg-blue-50">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Submit Lineup: {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
              </span>
              <Button variant="outline" size="sm" onClick={() => { setSelectedMatch(null); setSelectedLineup([]); setAvailablePlayers([]); }}>
                <X className="h-4 w-4 mr-1" /> Close
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="mb-4 p-3 bg-blue-50 rounded flex justify-between items-center">
              <p className="text-sm font-medium">Selected: {selectedLineup.length}/5 players</p>
              <Button
                onClick={handleSubmitLineup}
                disabled={selectedLineup.length !== 5}
                size="sm"
              >
                <Send className="h-4 w-4 mr-2" />
                Submit Lineup
              </Button>
            </div>
            {availablePlayers.length > 0 || unavailablePlayers.length > 0 ? (
              <div className="space-y-4">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-2">✅ Available Players ({availablePlayers.length})</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {availablePlayers.map((player) => {
                      const isSelected = selectedLineup.includes(player.player_ID);
                      return (
                        <div
                          key={player.player_ID}
                          className={`p-3 border rounded-lg transition-all cursor-pointer ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
                          onClick={() => togglePlayerInLineup(player.player_ID)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-medium text-sm">{player.user_name}</p>
                              <p className="text-xs text-gray-500">{player.position}</p>
                            </div>
                            {isSelected && <CheckCircle className="h-5 w-5 text-blue-500" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {unavailablePlayers.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-red-600 mb-2">❌ Unavailable Players ({unavailablePlayers.length})</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {unavailablePlayers.map((player) => {
                        const reasons = player.unavailable_reasons || [];
                        const isContractExpired = reasons.some((r: string) => r.toLowerCase().includes('contract'));
                        const isSuspended = reasons.some((r: string) => r.toLowerCase().includes('suspended'));
                        const isInjured = reasons.some((r: string) => r.toLowerCase().includes('injured'));
                        const isListed = reasons.some((r: string) => r.toLowerCase().includes('listed'));

                        return (
                          <div
                            key={player.player_ID}
                            className="p-3 border border-red-200 bg-red-50 rounded-lg opacity-60 cursor-not-allowed"
                            title={reasons.join(', ')}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-sm line-through text-gray-500">{player.user_name}</p>
                                <p className="text-xs text-gray-500">{player.position}</p>
                              </div>
                              <Badge variant="destructive" className="text-xs">
                                {isContractExpired ? '📄 Contract Expires' :
                                  isSuspended ? '🟥 Red Card' :
                                    isInjured ? '🏥 Injured' :
                                      isListed ? '💰 For Sale' : '❌'}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">Loading available players...</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Calendar className="h-5 w-5 mr-2" />
              Upcoming Matches
            </CardTitle>
          </CardHeader>
          <CardContent>
            {upcomingMatches.length > 0 ? (
              <div className="space-y-3">
                {upcomingMatches.map((match) => {
                  const needsLineup = (match.is_home && !match.home_lineup_submitted) ||
                    (!match.is_home && !match.away_lineup_submitted);
                  const isCurrentlySelected = selectedMatch?.match_ID === match.match_ID;
                  const canSubmitLineup = isLineupSubmissionAllowed(match.match_ID);

                  return (
                    <div
                      key={match.match_ID}
                      className={`p-3 border rounded-lg ${isCurrentlySelected ? 'border-blue-500 bg-blue-50' : ''}`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">{match.home_team_name} vs {match.away_team_name}</span>
                        <Badge variant={match.status === 'lineup_pending' ? 'destructive' : 'secondary'}>
                          {match.status || 'scheduled'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-500 mb-2">
                        {match.match_day}/{match.match_month}/{match.match_year}
                        {match.stadium_name && ` • ${match.stadium_name}`}
                      </div>
                      {needsLineup && canSubmitLineup && (
                        <Button
                          size="sm"
                          variant={isCurrentlySelected ? 'default' : 'outline'}
                          onClick={() => handleSelectMatchForLineup(match)}
                        >
                          {isCurrentlySelected ? 'Selecting Lineup...' : 'Submit Lineup'}
                        </Button>
                      )}
                      {needsLineup && !canSubmitLineup && (
                        <Badge variant="outline" className="text-gray-500">
                          <AlertCircle className="h-3 w-3 mr-1" /> Awaiting previous match finalization
                        </Badge>
                      )}
                      {!needsLineup && (
                        <Badge variant="default" className="bg-green-500">
                          <CheckCircle className="h-3 w-3 mr-1" /> Lineup Submitted
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500">
                {matches.length === 0
                  ? 'No matches found. The season may not have started yet.'
                  : 'No upcoming matches - all matches have been played.'}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="h-5 w-5 mr-2" />
              Squad Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Total Players</span>
                <span className="font-bold">{squad.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Injured</span>
                <span className="font-bold text-red-500">
                  {squad.filter(p => p.is_injured).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Suspended</span>
                <span className="font-bold text-orange-500">
                  {squad.filter(p => p.is_suspended).length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Listed for Sale</span>
                <span className="font-bold">{squad.filter(p => p.is_listed).length}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
