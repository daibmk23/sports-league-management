'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, User, ChevronLeft, ChevronRight, Users } from 'lucide-react';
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
  week_number: number;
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

export default function AdminMatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [referees, setReferees] = useState<Referee[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>('');
  const [currentWeek, setCurrentWeek] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [assigningMatch, setAssigningMatch] = useState<string | null>(null);

  const loadMatches = React.useCallback(async () => {
    if (!selectedLeague) return;
    try {
      setLoading(true);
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
  // Suppress unused variable warning for now
  void _selectedLeagueData;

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

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={async () => {
                if (!_selectedLeagueData) return alert('No league selected');
                const teamCount = _selectedLeagueData.team_count || 0;
                if (teamCount % 2 !== 0) return alert('Cannot start league: team count must be even');
                const minRefs = Math.floor(teamCount / 2);
                if (referees.length < minRefs) return alert(`Cannot start league: need at least ${minRefs} referees`);
                try {
                  setLoading(true);
                  await adminApi.startLeague(selectedLeague);
                  alert('Schedule generated. Assign first-day referees to start the season.');
                  await loadMatches();
                } catch (err: unknown) {
                  const e = err as { response?: { data?: { error?: string } }; message?: string };
                  alert(e?.response?.data?.error || e?.message || 'Failed to start league');
                } finally {
                  setLoading(false);
                }
              }}
            >
              Start League
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                if (!selectedLeague) return alert('No league selected');
                const ok = confirm('Advance the system by one day for this league? This checks that today\'s matches are completed and next day lineups are submitted.');
                if (!ok) return;
                try {
                  setLoading(true);
                  const res = await adminApi.advanceDay(selectedLeague);
                  alert(`Advanced: ${res.previous_date} → ${res.new_date}`);
                  await loadMatches();
                } catch (err: unknown) {
                  const e = err as { response?: { data?: { error?: string } }; message?: string };
                  alert(e?.response?.data?.error || e?.message || 'Failed to advance day');
                } finally {
                  setLoading(false);
                }
              }}
            >
              Advance Day
            </Button>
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
            Week {currentWeek}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setCurrentWeek(currentWeek + 1)}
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
          {matches.map((match) => (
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
                        {match.referee_name ? (
                          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-lg">
                            <User className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-700">{match.referee_name}</span>
                          </div>
                        ) : assigningMatch === match.match_ID ? (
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
                            <button
                              className="w-full text-left px-2 py-1.5 text-sm text-red-500 hover:bg-red-50 rounded mt-1 border-t"
                              onClick={() => setAssigningMatch(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setAssigningMatch(match.match_ID)}
                          >
                            <Users className="w-4 h-4 mr-1" />
                            Assign Referee
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Referees Overview */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Available Referees</CardTitle>
          <CardDescription>List of referees and their current assignments</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            {referees.map((referee) => (
              <div
                key={referee.referee_ID}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div>
                  <p className="font-medium">{referee.name} {referee.surname}</p>
                  <p className="text-sm text-gray-500">{referee.experience_level}</p>
                </div>
                <Badge variant="outline">
                  {referee.assigned_matches} matches
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
