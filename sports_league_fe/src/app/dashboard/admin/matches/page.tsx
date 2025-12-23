'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, User, ChevronLeft, ChevronRight, Users, ChevronDown, ChevronUp, AlertTriangle, Ban, Zap, Trash2, Goal, Edit3, AlertCircle } from 'lucide-react';
import { adminApi } from '@/lib/api-helpers';

interface Match {
  match_ID: string;
  home_team: string;
  away_team: string;
  home_team_id: string;
  away_team_id: string;
  match_day: number;
  match_month: number;
  match_year: number;
  match_time: string;
  stadium_name: string;
  stadium_city: string;
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  home_score?: number;
  away_score?: number;
  referee_name?: string;
  referee_id?: string;
  match_week: number;
}

interface LineupPlayer {
  player_ID: string;
  player_name: string;
  position: string;
  is_starter: boolean;
  position_order: number;
  is_injured: boolean;
  is_suspended: boolean;
  injury_description?: string;
  has_red_card_this_match: boolean;
  has_double_yellow_this_match: boolean;
  yellow_cards_this_match: number;
  suspended_for_this_match: boolean;
  status_flags: {
    injured: boolean;
    suspended: boolean;
    yellow_cards_this_match: number;
    red_card: boolean;
    double_yellow: boolean;
  };
}

interface TeamLineup {
  team_ID: string;
  name: string;
  lineup_submitted: boolean;
  players: LineupPlayer[];
}

interface MatchLineups {
  match_ID: string;
  home_team: TeamLineup;
  away_team: TeamLineup;
}

type RawRef = {
  referee_ID?: string;
  user_ID?: string;
  userId?: string;
  name?: string;
  user_name?: string;
  userName?: string;
  surname?: string;
  last_name?: string;
  lastName?: string;
  experience_level?: string;
  years_of_experience?: number;
  licence_no?: string;
  assigned_matches?: number;
  managed_matches?: number;
};

interface Referee {
  referee_ID: string;
  name: string;
  surname: string;
  experience_level: string;
  assigned_matches: number;
  __raw?: RawRef;
}

interface League {
  league_ID: string;
  name: string;
  current_week: number;
  team_count?: number;
}

interface GoalEvent {
  event_ID: string;
  event_type: string;
  event_minute: number;
  description?: string;
  player_ID: string;
  player_name: string;
  team_ID: string;
  team_name: string;
  team_side: 'home' | 'away';
}

interface MatchGoals {
  match_ID: string;
  home_team: string;
  away_team: string;
  home_team_id: string;
  away_team_id: string;
  home_score: number;
  away_score: number;
  status: string;
  goals: GoalEvent[];
}

export default function AdminMatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [referees, setReferees] = useState<Referee[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>('');
  const [currentWeek, setCurrentWeek] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [assigningMatch, setAssigningMatch] = useState<string | null>(null);
  const [seasonStarted, setSeasonStarted] = useState(false);
  
  // Lineup expansion state
  const [expandedLineups, setExpandedLineups] = useState<Record<string, MatchLineups | null>>({});
  const [loadingLineups, setLoadingLineups] = useState<Record<string, boolean>>({});

  // Goal management state
  const [expandedGoals, setExpandedGoals] = useState<Record<string, MatchGoals | null>>({});
  const [loadingGoals, setLoadingGoals] = useState<Record<string, boolean>>({});
  const [deletingGoal, setDeletingGoal] = useState<string | null>(null);
  const [confirmDeleteGoal, setConfirmDeleteGoal] = useState<{ eventId: string; playerName: string; minute: number } | null>(null);

  const checkSeasonStarted = React.useCallback(async () => {
    try {
      const appState = await adminApi.getAppState();
      const seasonsData = await adminApi.getSeasons(selectedLeague);
      const seasons = seasonsData.seasons || seasonsData || [];
      
      if (seasons && seasons.length > 0 && appState) {
        // Find the active season (started but not finished)
        const activeSeason = seasons.find((s: any) => s.is_started && !s.is_finished);
        const currentSeason = activeSeason || seasons[0];
        
        // Check if season has start date fields
        if (currentSeason.start_day && currentSeason.start_month && currentSeason.start_year) {
          const startDate = new Date(currentSeason.start_year, currentSeason.start_month - 1, currentSeason.start_day);
          const systemDate = new Date(appState.year, appState.month - 1, appState.day);
          setSeasonStarted(systemDate > startDate);
        } else {
          setSeasonStarted(false);
        }
      }
    } catch (err) {
      console.error('Failed to check season status:', err);
    }
  }, [selectedLeague]);

  const loadMatches = React.useCallback(async () => {
    if (!selectedLeague) return;
    try {
      setLoading(true);
      await checkSeasonStarted();
      const data = await adminApi.getFixtures(selectedLeague, currentWeek);
      const raw = data.matches || [];
      // Normalize fixture objects so fields are predictable for the UI
      const normalized = raw.map((m: any) => ({
        match_ID: m.match_ID || m.id || m.ID,
        home_team: m.home_team_name || m.home_team || m.homeTeam || '',
        away_team: m.away_team_name || m.away_team || m.awayTeam || '',
        home_team_id: m.home_team_ID || m.home_team_id || m.homeTeamID || '',
        away_team_id: m.away_team_ID || m.away_team_id || m.awayTeamID || '',
        match_day: m.match_day || m.day || 0,
        match_month: m.match_month || m.month || 0,
        match_year: m.match_year || m.year || 0,
        match_time: m.match_time || m.time || '',
        stadium_name: m.stadium_name || m.stadium || null,
        status: m.status || 'scheduled',
        home_score: m.home_score ?? 0,
        away_score: m.away_score ?? 0,
        referee_name: m.referee_name || m.refereeName || null,
        // unify referee id field used by UI
        referee_id: m.referee_ID || m.referee_id || m.refereeId || null,
        match_week: m.match_week || m.week_number || m.week || 0,
      }));
      setMatches(normalized as Match[]);
    } catch (err) {
      console.error('Failed to load matches:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedLeague, currentWeek]);

  useEffect(() => {
    loadLeagues();
    // loadReferees will be called after leagues are loaded or when selectedLeague changes
  }, []);

  useEffect(() => {
    if (selectedLeague) {
      loadMatches();
    }
  }, [selectedLeague, currentWeek, loadMatches]);

  const loadLeagues = async () => {
    try {
      const data = await adminApi.getLeagues();
      setLeagues(data.leagues || []);
      if (data.leagues?.length > 0) {
        setSelectedLeague(data.leagues[0].league_ID);
        setCurrentWeek(data.leagues[0].current_week || 1);
      }
    } catch (err) {
      console.error('Failed to load leagues:', err);
    }
  };

  const loadReferees = React.useCallback(async () => {
    try {
      // Prefer league-scoped referees when a league is selected
      if (!selectedLeague) {
        // No league selected yet — clear referees and skip network call
        setReferees([]);
        return;
      }
      const data = await adminApi.getReferees(selectedLeague);
      const raw = data.referees || [];
      // Normalize referee objects so the UI has stable fields and a unique key
      const normalized = raw.map((r: RawRef, idx: number) => ({
        referee_ID: r.referee_ID || r.user_ID || r.userId || `ref_${idx}_${(r.licence_no || r.user_name || r.name || '').replace(/\s+/g,'_')}`,
        name: r.name || r.user_name || r.userName || '',
        surname: r.surname || r.last_name || r.lastName || '',
        experience_level: r.experience_level || (r.years_of_experience ? String(r.years_of_experience) : '') || r.licence_no || '',
        assigned_matches: r.assigned_matches ?? r.managed_matches ?? 0,
        // keep original for other lookups
        __raw: r,
      }));
      setReferees(normalized as Referee[]);
    } catch (err) {
      console.error('Failed to load referees:', err);
    }
  }, [selectedLeague]);

  // recompute referees when selectedLeague or matches change
  useEffect(() => {
    loadReferees();
  }, [loadReferees, matches]);

  const handleAssignReferee = async (matchId: string, refereeId: string) => {
    try {
      await adminApi.assignReferee(matchId, refereeId);
      await loadMatches();
      setAssigningMatch(null);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to assign referee');
    }
  };

  const handleToggleLineups = async (matchId: string) => {
    // If already expanded, collapse it
    if (expandedLineups[matchId] !== undefined) {
      setExpandedLineups(prev => {
        const newState = { ...prev };
        delete newState[matchId];
        return newState;
      });
      return;
    }
    
    // Load lineups
    setLoadingLineups(prev => ({ ...prev, [matchId]: true }));
    try {
      const data = await adminApi.getMatchLineups(matchId);
      setExpandedLineups(prev => ({ ...prev, [matchId]: data }));
    } catch (err) {
      console.error('Failed to load lineups:', err);
      setExpandedLineups(prev => ({ ...prev, [matchId]: null }));
    } finally {
      setLoadingLineups(prev => ({ ...prev, [matchId]: false }));
    }
  };

  const handleToggleGoals = async (matchId: string) => {
    // If already expanded, collapse it
    if (expandedGoals[matchId] !== undefined) {
      setExpandedGoals(prev => {
        const newState = { ...prev };
        delete newState[matchId];
        return newState;
      });
      return;
    }
    
    // Load goals
    setLoadingGoals(prev => ({ ...prev, [matchId]: true }));
    try {
      const data = await adminApi.getMatchGoals(matchId);
      setExpandedGoals(prev => ({ ...prev, [matchId]: data }));
    } catch (err) {
      console.error('Failed to load goals:', err);
      setExpandedGoals(prev => ({ ...prev, [matchId]: null }));
    } finally {
      setLoadingGoals(prev => ({ ...prev, [matchId]: false }));
    }
  };

  const handleDeleteGoal = async (eventId: string) => {
    setDeletingGoal(eventId);
    try {
      const result = await adminApi.deleteGoal(eventId);
      
      // Update local state with new scores
      if (result.success) {
        // Reload matches to reflect new scores
        await loadMatches();
        
        // Update expanded goals for this match if still open
        const matchId = Object.keys(expandedGoals).find(id => 
          expandedGoals[id]?.goals.some(g => g.event_ID === eventId)
        );
        if (matchId) {
          const data = await adminApi.getMatchGoals(matchId);
          setExpandedGoals(prev => ({ ...prev, [matchId]: data }));
        }
        
        alert(`Goal deleted successfully!\n\n${result.message}`);
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to delete goal');
    } finally {
      setDeletingGoal(null);
      setConfirmDeleteGoal(null);
    }
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'scheduled':
        return <Badge variant="secondary">Scheduled</Badge>;
      case 'in_progress':
        return <Badge className="bg-green-500">Live</Badge>;
      case 'completed':
        return <Badge variant="default">Completed</Badge>;
      case 'cancelled':
        return <Badge variant="destructive">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Get selected league data for potential future use
  const _selectedLeagueData = leagues.find(l => l.league_ID === selectedLeague);
  // Calculate max weeks for DOUBLE ROUND-ROBIN (each team plays every other team twice - home and away):
  // matches per week = team_count / 2 (half of teams play at home each week)
  // total_matches = team_count * (team_count - 1) (each team plays n-1 opponents twice)
  // total_weeks = total_matches / matches_per_week = 2 * (team_count - 1)
  // Example: 4 teams => 4*3 = 12 matches, 12/(4/2) = 6 weeks
  const teamCount = _selectedLeagueData?.team_count || 0;
  const matchesPerWeek = Math.floor(teamCount / 2);
  const totalMatches = teamCount * (teamCount - 1); // Double round-robin
  const maxWeeks = matchesPerWeek > 0 ? Math.ceil(totalMatches / matchesPerWeek) : 99;

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Match Management</h1>
        <p className="text-gray-600 mt-1">View fixtures and assign referees</p>
        {/* Requirement hint: show required referees for selected league */}
        {_selectedLeagueData && typeof _selectedLeagueData.team_count !== 'undefined' && (
          <p className="text-sm text-gray-600 mt-2">
            Teams: <strong>{_selectedLeagueData.team_count}</strong> — Minimum referees required: <strong>{Math.floor((_selectedLeagueData.team_count || 0) / 2)}</strong>
          </p>
        )}
        {/* Validation banner: show when league cannot be started due to rules */}
        {_selectedLeagueData && (
          (() => {
            const teamCount = _selectedLeagueData.team_count || 0;
            const minRefs = Math.floor(teamCount / 2);
            const evenTeams = teamCount % 2 === 0 && teamCount > 0;
            const hasEnoughRefs = referees.length >= minRefs;
            if (!evenTeams || !hasEnoughRefs) {
              return (
                <div className="mt-3 p-3 rounded-md bg-yellow-50 border border-yellow-200 text-sm text-yellow-800">
                  <strong>Start conditions not met:</strong>
                  <ul className="mt-1 list-disc ml-5">
                    {!evenTeams && <li>Team count must be even (current: {teamCount}).</li>}
                    {!hasEnoughRefs && <li>Need at least {minRefs} referees (current: {referees.length}).</li>}
                  </ul>
                </div>
              );
            }
            return null;
          })()
        )}
      </div>

      {/* League & Week Selector */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex gap-2">
          {leagues.map((league) => (
            <Button
              key={league.league_ID}
              variant={selectedLeague === league.league_ID ? 'default' : 'outline'}
              onClick={() => {
                setSelectedLeague(league.league_ID);
                setCurrentWeek(league.current_week || 1);
              }}
            >
              {league.name}
            </Button>
          ))}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentWeek(Math.max(1, currentWeek - 1))}
            disabled={currentWeek <= 1}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="px-4 py-2 bg-gray-100 rounded-md font-medium">
            Week {currentWeek} of {maxWeeks}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentWeek(currentWeek + 1)}
            disabled={currentWeek >= maxWeeks}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Matches */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : matches.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No matches scheduled for Week {currentWeek}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {matches.filter(m => m.match_week === currentWeek).map((match) => (
            <Card key={match.match_ID} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  {/* Teams */}
                  <div className="flex-1 flex items-center gap-8">
                    <div className="text-right flex-1">
                      <p className="text-lg font-bold">{match.home_team}</p>
                      <p className="text-sm text-gray-500">Home</p>
                    </div>

                    <div className="text-center px-6 py-2 bg-gray-50 rounded-lg min-w-[100px]">
                      {match.status === 'completed' ? (
                        <p className="text-2xl font-bold">
                          {match.home_score} - {match.away_score}
                        </p>
                      ) : match.status === 'in_progress' ? (
                        <div>
                          <p className="text-2xl font-bold text-green-600">
                            {match.home_score || 0} - {match.away_score || 0}
                          </p>
                          <p className="text-xs text-green-500">LIVE</p>
                        </div>
                      ) : (
                        <p className="text-lg font-semibold text-gray-400">VS</p>
                      )}
                    </div>

                    <div className="text-left flex-1">
                      <p className="text-lg font-bold">{match.away_team}</p>
                      <p className="text-sm text-gray-500">Away</p>
                    </div>
                  </div>

                  {/* Match Info */}
                  <div className="flex items-center gap-6 text-sm text-gray-600 ml-8">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {formatDate(match.match_day, match.match_month, match.match_year)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {match.match_time}
                    </div>
                    <div className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {match.stadium_name}
                    </div>
                  </div>

                  {/* Status & Referee */}
                  <div className="flex items-center gap-4 ml-6">
                    {getStatusBadge(match.status)}

                    {match.status === 'scheduled' && (
                      <div className="relative">
                        {assigningMatch === match.match_ID ? (
                          <div className="absolute right-0 top-0 z-10 bg-white border rounded-lg shadow-lg p-2 min-w-[200px]">
                            <p className="text-sm font-medium mb-2 px-2">Select Referee</p>
                            {referees.map((ref) => {
                              const refId = ref.referee_ID;
                              // find referees already assigned on the same match day
                              const assignedOnSameDay = matches
                                .filter(m => m.match_day === match.match_day && m.match_month === match.match_month && m.match_year === match.match_year)
                                .map(m => m.referee_id)
                                .filter(Boolean) as string[];
                              const alreadyAssigned = assignedOnSameDay.includes(refId);

                              return (
                                <button
                                  key={refId}
                                  className={`w-full text-left px-2 py-1.5 text-sm rounded ${alreadyAssigned ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-100'}`}
                                  onClick={() => !alreadyAssigned && handleAssignReferee(match.match_ID, refId)}
                                  disabled={alreadyAssigned}
                                >
                                  {ref.name} {ref.surname || ''}
                                  <span className="text-gray-400 text-xs ml-1">
                                    { ref.experience_level ? `(${ref.experience_level})` : ref.__raw?.licence_no ? `(${ref.__raw?.licence_no})` : '' }
                                  </span>
                                  {alreadyAssigned && <span className="text-red-500 text-xs ml-2">(assigned today)</span>}
                                </button>
                              );
                            })}
                            {match.referee_name && (
                              <button
                                className="w-full text-left px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 rounded mt-1 border-t"
                                onClick={() => handleAssignReferee(match.match_ID, null as unknown as string)}
                              >
                                Unassign Referee
                              </button>
                            )}
                            <button
                              className="w-full text-left px-2 py-1.5 text-sm text-gray-500 hover:bg-gray-50 rounded mt-1 border-t"
                              onClick={() => setAssigningMatch(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {match.referee_name ? (
                              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
                                <User className="w-4 h-4 text-green-600" />
                                <span className="text-sm text-green-700">{match.referee_name}</span>
                              </div>
                            ) : null}
                            {!seasonStarted && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setAssigningMatch(match.match_ID)}
                              >
                                <Users className="w-4 h-4 mr-1" />
                                {match.referee_name ? 'Change' : 'Assign'}
                              </Button>
                            )}
                            {seasonStarted && (
                              <Badge variant="secondary" className="text-xs">
                                Season started - Cannot modify
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons Row */}
                <div className="mt-4 pt-4 border-t flex flex-wrap gap-2">
                  {/* Show Lineups Button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleLineups(match.match_ID)}
                    disabled={loadingLineups[match.match_ID]}
                    className="flex-1 flex items-center justify-center gap-2"
                  >
                    {loadingLineups[match.match_ID] ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                    ) : expandedLineups[match.match_ID] !== undefined ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                    <Users className="w-4 h-4" />
                    {expandedLineups[match.match_ID] !== undefined ? 'Hide Lineups' : 'Show Lineups'}
                  </Button>

                  {/* Edit Goals Button - Only for completed matches */}
                  {match.status === 'completed' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleGoals(match.match_ID)}
                      disabled={loadingGoals[match.match_ID]}
                      className="flex-1 flex items-center justify-center gap-2 text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                    >
                      {loadingGoals[match.match_ID] ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600"></div>
                      ) : expandedGoals[match.match_ID] !== undefined ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                      <Edit3 className="w-4 h-4" />
                      {expandedGoals[match.match_ID] !== undefined ? 'Hide Goals' : 'Edit Goals'}
                    </Button>
                  )}
                </div>

                {/* Expanded Goals Section - Admin Can Delete Goals */}
                {expandedGoals[match.match_ID] !== undefined && (
                  <div className="mt-4 bg-orange-50 border border-orange-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Edit3 className="w-5 h-5 text-orange-600" />
                        <h4 className="font-semibold text-orange-900">Edit Match Goals</h4>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-orange-700 font-medium">
                          {match.home_team} {expandedGoals[match.match_ID]?.home_score || 0} - {expandedGoals[match.match_ID]?.away_score || 0} {match.away_team}
                        </span>
                      </div>
                    </div>
                    
                    <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>
                        <strong>Warning:</strong> Deleting goals will change the match result and affect league standings. 
                        This action cannot be undone.
                      </span>
                    </div>
                    
                    {expandedGoals[match.match_ID]?.goals.length ? (
                      <div className="space-y-2">
                        {expandedGoals[match.match_ID]?.goals.map((goal) => (
                          <div 
                            key={goal.event_ID} 
                            className={`flex items-center justify-between rounded px-3 py-2 ${
                              goal.team_side === 'home' ? 'bg-blue-100' : 'bg-red-100'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-mono bg-white px-2 py-0.5 rounded">
                                {goal.event_minute}'
                              </span>
                              <span className={`w-3 h-3 rounded-full ${goal.team_side === 'home' ? 'bg-blue-500' : 'bg-red-500'}`}></span>
                              <div>
                                <span className="font-medium text-sm">{goal.player_name}</span>
                                <span className="text-gray-500 text-xs ml-2">({goal.team_name})</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {confirmDeleteGoal?.eventId === goal.event_ID ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-red-600">Delete this goal?</span>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => handleDeleteGoal(goal.event_ID)}
                                    disabled={deletingGoal === goal.event_ID}
                                    className="h-7 px-2"
                                  >
                                    {deletingGoal === goal.event_ID ? (
                                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white"></div>
                                    ) : (
                                      'Confirm'
                                    )}
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setConfirmDeleteGoal(null)}
                                    className="h-7 px-2"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              ) : (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setConfirmDeleteGoal({ 
                                    eventId: goal.event_ID, 
                                    playerName: goal.player_name, 
                                    minute: goal.event_minute 
                                  })}
                                  className="h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-100"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 italic text-center py-4">
                        No goals recorded in this match
                      </p>
                    )}
                  </div>
                )}

                {/* Expanded Lineups Section */}
                {expandedLineups[match.match_ID] !== undefined && (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Home Team Lineup */}
                      <div className="bg-blue-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-blue-900">{match.home_team}</h4>
                          {expandedLineups[match.match_ID]?.home_team.lineup_submitted ? (
                            <Badge variant="default" className="bg-green-500">Lineup Submitted</Badge>
                          ) : (
                            <Badge variant="outline" className="text-orange-600 border-orange-300">Not Submitted</Badge>
                          )}
                        </div>
                        {expandedLineups[match.match_ID]?.home_team.players.length ? (
                          <div className="space-y-2">
                            {expandedLineups[match.match_ID]?.home_team.players.map((player) => (
                              <div key={player.player_ID} className="flex items-center justify-between bg-white rounded px-3 py-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-500 w-6">{player.position_order}</span>
                                  <span className="font-medium text-sm">{player.player_name}</span>
                                  <Badge variant="outline" className="text-xs">{player.position}</Badge>
                                </div>
                                <div className="flex items-center gap-1 flex-wrap">
                                  {player.status_flags.yellow_cards_this_match === 1 && !player.status_flags.double_yellow && (
                                    <span title="1 yellow card in this match" className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">
                                      <span className="w-3 h-3 bg-yellow-400 rounded-sm"></span>
                                      1Y
                                    </span>
                                  )}
                                  {player.status_flags.injured && (
                                    <span title={player.injury_description || 'Injured'} className="flex items-center gap-1 px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs">
                                      <AlertTriangle className="w-3 h-3" />
                                      Injured
                                    </span>
                                  )}
                                  {player.status_flags.suspended && (
                                    <span title="Suspended for this match" className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">
                                      <Ban className="w-3 h-3" />
                                      Suspended
                                    </span>
                                  )}
                                  {player.status_flags.double_yellow && (
                                    <span title="2 yellow cards = sent off (suspended next match)" className="flex items-center gap-1 px-2 py-0.5 bg-orange-100 text-orange-800 rounded text-xs">
                                      <span className="w-3 h-3 bg-yellow-400 rounded-sm"></span>
                                      <span className="w-3 h-3 bg-yellow-400 rounded-sm -ml-2"></span>
                                      <span className="ml-1">2Y → Suspended</span>
                                    </span>
                                  )}
                                  {player.status_flags.red_card && (
                                    <span title="Red card - sent off (suspended next match)" className="flex items-center gap-1 px-2 py-0.5 bg-red-200 text-red-800 rounded text-xs">
                                      <span className="w-3 h-3 bg-red-600 rounded-sm"></span>
                                      <span className="ml-1">Red → Suspended</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">No lineup submitted yet</p>
                        )}
                      </div>

                      {/* Away Team Lineup */}
                      <div className="bg-red-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="font-semibold text-red-900">{match.away_team}</h4>
                          {expandedLineups[match.match_ID]?.away_team.lineup_submitted ? (
                            <Badge variant="default" className="bg-green-500">Lineup Submitted</Badge>
                          ) : (
                            <Badge variant="outline" className="text-orange-600 border-orange-300">Not Submitted</Badge>
                          )}
                        </div>
                        {expandedLineups[match.match_ID]?.away_team.players.length ? (
                          <div className="space-y-2">
                            {expandedLineups[match.match_ID]?.away_team.players.map((player) => (
                              <div key={player.player_ID} className="flex items-center justify-between bg-white rounded px-3 py-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-500 w-6">{player.position_order}</span>
                                  <span className="font-medium text-sm">{player.player_name}</span>
                                  <Badge variant="outline" className="text-xs">{player.position}</Badge>
                                </div>
                                <div className="flex items-center gap-1 flex-wrap">
                                  {player.status_flags.yellow_cards_this_match === 1 && !player.status_flags.double_yellow && (
                                    <span title="1 yellow card in this match" className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs">
                                      <span className="w-3 h-3 bg-yellow-400 rounded-sm"></span>
                                      1Y
                                    </span>
                                  )}
                                  {player.status_flags.injured && (
                                    <span title={player.injury_description || 'Injured'} className="flex items-center gap-1 px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs">
                                      <AlertTriangle className="w-3 h-3" />
                                      Injured
                                    </span>
                                  )}
                                  {player.status_flags.suspended && (
                                    <span title="Suspended for this match" className="flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">
                                      <Ban className="w-3 h-3" />
                                      Suspended
                                    </span>
                                  )}
                                  {player.status_flags.double_yellow && (
                                    <span title="2 yellow cards = sent off (suspended next match)" className="flex items-center gap-1 px-2 py-0.5 bg-orange-100 text-orange-800 rounded text-xs">
                                      <span className="w-3 h-3 bg-yellow-400 rounded-sm"></span>
                                      <span className="w-3 h-3 bg-yellow-400 rounded-sm -ml-2"></span>
                                      <span className="ml-1">2Y → Suspended</span>
                                    </span>
                                  )}
                                  {player.status_flags.red_card && (
                                    <span title="Red card - sent off (suspended next match)" className="flex items-center gap-1 px-2 py-0.5 bg-red-200 text-red-800 rounded text-xs">
                                      <span className="w-3 h-3 bg-red-600 rounded-sm"></span>
                                      <span className="ml-1">Red → Suspended</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">No lineup submitted yet</p>
                        )}
                      </div>
                    </div>
                  )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

    </div>
  );
}