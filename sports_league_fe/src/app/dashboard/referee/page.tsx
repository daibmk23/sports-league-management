'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Award, Calendar, ClipboardList, LogOut, AlertCircle, CheckCircle, Plus
} from 'lucide-react';
import { refereeApi, adminApi } from '@/lib/api-helpers';

interface RefereeProfile {
  referee_ID: string;
  user_name: string;
  license_number?: string;
  licence_no?: string;
  experience_years?: number;
  years_of_experience?: number;
  total_matches?: number;
}

interface Match {
  match_ID: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  status: string;
  home_score: number;
  away_score: number;
  league_name: string;
}

interface MatchEvent {
  event_ID: string;
  event_type: string;
  player_name: string;
  team_name: string;
  minute: number;
  description: string;
}

export default function RefereeDashboard() {
  const [profile, setProfile] = useState<RefereeProfile | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [pendingEvents, setPendingEvents] = useState<any[]>([]); // Events not yet saved to DB
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);
  const [seasons, setSeasons] = useState<any[]>([]);
  const [currentSeason, setCurrentSeason] = useState<any>(null);
  const [selectedSeason, setSelectedSeason] = useState<number | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'control' | 'standings'>('overview');
  const [standings, setStandings] = useState<any[]>([]);

  // Event form state
  const [eventType, setEventType] = useState('');
  const [eventPlayerId, setEventPlayerId] = useState('');
  const [secondaryPlayerId, setSecondaryPlayerId] = useState(''); // For substitution/assist
  const [eventMinute, setEventMinute] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [availablePlayers, setAvailablePlayers] = useState<any[]>([]);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const dashboardRes = await refereeApi.getDashboard();
      setProfile(dashboardRes.referee || null);

      // Get seasons for filtering (with fallback)
      try {
        const seasonsRes = await refereeApi.getSeasons();
        setSeasons(seasonsRes.seasons || []);
        setCurrentSeason(seasonsRes.current_season || null);

        // Get all matches for current season (for Overview)
        const seasonToLoad = seasonsRes.current_season?.season_number;
        const allMatchesRes = await refereeApi.getAssignedMatches(seasonToLoad);
        setMatches(allMatchesRes.matches || []);
      } catch (seasonErr) {
        console.error('Season loading error:', seasonErr);
        // Fallback: load all matches without season filter
        const allMatchesRes = await refereeApi.getAssignedMatches();
        setMatches(allMatchesRes.matches || []);
      }
      
      // Get system date from admin API
      const sysDate = await adminApi.getAppState();
      setSystemDate(sysDate);
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };
  const loadMatchesBySeason = async (seasonNumber: number) => {
    setLoading(true);
    setError('');
    try {
      const res = await refereeApi.getAssignedMatches(seasonNumber);
      setMatches(res.matches || []);
      setSelectedSeason(seasonNumber);
    } catch (err: any) {
      console.error('Load matches error:', err);
      setError(err.response?.data?.error || 'Failed to load matches');
    } finally {
      setLoading(false);
    }
  };
  const loadMatchDetails = async (match: Match) => {
    setSelectedMatch(match);
    setActiveTab('control');
    setError('');
    setPendingEvents([]); // Clear pending events when switching matches
    try {
      const details = await refereeApi.getMatchDetails(match.match_ID);
      setEvents(details.events || details.match_events || []);
      setAvailablePlayers(details.players || details.available_players || []);
    } catch (err: any) {
      console.error('Load match details error:', err);
      setError(err.response?.data?.error || 'Failed to load match details');
    }
  };

  // Get active players (lineup + substituted in - substituted out - red carded)
  // Note: Injured players can still play
  const getActivePlayers = () => {
    const allEvents = [...events, ...pendingEvents];
    const activePlayerIds = new Set<string>();
    const inactivePlayers = new Set<string>();

    // Start with lineup players
    availablePlayers.forEach(p => {
      if (p.in_lineup) {
        activePlayerIds.add(p.player_ID);
      }
    });

    // Process events chronologically
    allEvents.sort((a, b) => a.event_minute - b.event_minute).forEach(event => {
      if (event.event_type === 'substitution') {
        // Player out becomes inactive
        activePlayerIds.delete(event.player_ID);
        inactivePlayers.add(event.player_ID);
        // Player in becomes active
        if (event.secondary_player_ID) {
          activePlayerIds.add(event.secondary_player_ID);
        }
      } else if (event.event_type === 'red_card') {
        // Red carded player becomes inactive
        activePlayerIds.delete(event.player_ID);
        inactivePlayers.add(event.player_ID);
      }
      // Injury does NOT remove player from active status
    });

    return { activePlayerIds, inactivePlayers };
  };

  // Get player card counts
  const getPlayerCards = (playerId: string) => {
    const allEvents = [...events, ...pendingEvents];
    const yellowCards = allEvents.filter(e => e.player_ID === playerId && e.event_type === 'yellow_card').length;
    const redCards = allEvents.filter(e => e.player_ID === playerId && e.event_type === 'red_card').length;
    return { yellowCards, redCards };
  };

  const handleAddEvent = async () => {
    if (!selectedMatch || !eventType || !eventPlayerId || !eventMinute) {
      setError('All event fields are required');
      return;
    }

    const minute = parseInt(eventMinute);

    // Validate minute range (0-90)
    if (minute < 0 || minute > 90) {
      setError('Event minute must be between 0 and 90');
      return;
    }

    // Validate chronological order
    const allEvents = [...events, ...pendingEvents];
    if (allEvents.length > 0) {
      const lastMinute = Math.max(...allEvents.map(e => e.event_minute));
      if (minute < lastMinute) {
        setError(`Events must be in chronological order. Last event was at minute ${lastMinute}`);
        return;
      }
    }

    // For substitution, require secondary player (player in)
    if (eventType === 'substitution' && !secondaryPlayerId) {
      setError('Please select the player coming in for substitution');
      return;
    }

    // Check if player is active (in lineup or substituted in, not substituted out/red carded/injured)
    const { activePlayerIds, inactivePlayers } = getActivePlayers();
    
    if (!activePlayerIds.has(eventPlayerId)) {
      setError('This player is not currently active in the match');
      return;
    }

    // Check card limits
    if (eventType === 'yellow_card' || eventType === 'red_card') {
      const cards = getPlayerCards(eventPlayerId);
      if (eventType === 'yellow_card' && cards.yellowCards >= 1) {
        setError('Player already has a yellow card in this match');
        return;
      }
      if (eventType === 'red_card' && cards.redCards >= 1) {
        setError('Player already has a red card in this match');
        return;
      }
    }

    // For substitution, validate player in is not already active
    if (eventType === 'substitution' && secondaryPlayerId) {
      if (activePlayerIds.has(secondaryPlayerId)) {
        setError('The substitute player is already active in the match');
        return;
      }
      if (inactivePlayers.has(secondaryPlayerId)) {
        setError('This player has already been substituted out or is inactive');
        return;
      }
    }

    setError('');
    setSuccess('');
    
    // Add event to pending list (not saved to DB yet)
    const newEvent = {
      event_type: eventType,
      event_minute: minute,
      player_ID: eventPlayerId,
      secondary_player_ID: secondaryPlayerId || null,
      description: eventDescription,
      player_name: availablePlayers.find(p => p.player_ID === eventPlayerId)?.user_name || 'Unknown',
      team_name: availablePlayers.find(p => p.player_ID === eventPlayerId)?.team_name || '',
      secondary_player_name: secondaryPlayerId 
        ? availablePlayers.find(p => p.player_ID === secondaryPlayerId)?.user_name 
        : null
    };
    
    setPendingEvents([...pendingEvents, newEvent]);
    setSuccess('Event added (pending finalization)');
    setEventType('');
    setEventPlayerId('');
    setSecondaryPlayerId('');
    setEventMinute('');
    setEventDescription('');
  };

  const loadStandings = async () => {
    setActiveTab('standings');
    setError('');
    setLoading(true);
    try {
      const standingsRes = await refereeApi.getStandings();
      setStandings(standingsRes.standings || []);
    } catch (err: any) {
      console.error('Load standings error:', err);
      setError(err.response?.data?.error || 'Failed to load standings');
    } finally {
      setLoading(false);
    }
  };

  const handleFinalizeMatch = async () => {
    if (!selectedMatch) return;

    setError('');
    setSuccess('');
    try {
      // Save all pending events first (if any)
      if (pendingEvents.length > 0) {
        for (const event of pendingEvents) {
          await refereeApi.addEvent(selectedMatch.match_ID, {
            event_type: event.event_type,
            event_minute: event.event_minute,
            player_ID: event.player_ID,
            secondary_player_ID: event.secondary_player_ID,
            description: event.description,
          });
        }
      }
      
      // Then finalize the match
      await refereeApi.finalizeMatch(selectedMatch.match_ID);
      setSuccess('Match finalized successfully. Standings will be updated.');
      loadData();
      setSelectedMatch(null);
      setActiveTab('matches');
      setPendingEvents([]);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to finalize match');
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

  const isToday = (match: Match) => {
    if (!systemDate) return false;
    return match.match_day === systemDate.day && 
           match.match_month === systemDate.month && 
           match.match_year === systemDate.year;
  };

  const todayMatches = matches.filter(isToday);
  const upcomingMatches = matches.filter(m => !isToday(m) && m.status === 'scheduled').slice(0, 10);
  const completedMatches = matches.filter(m => m.status === 'completed');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Referee Dashboard</h1>
            {profile && (
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                <span className="font-medium">{profile.user_name}</span>
                <span>License: {profile.license_number || profile.licence_no || 'N/A'}</span>
                <span>{profile.experience_years || profile.years_of_experience || 0} years experience</span>
                <span>{profile.total_matches || 0} matches officiated</span>
              </div>
            )}
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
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

        <div className="flex gap-2 mb-6 flex-wrap">
          <Button variant={activeTab === 'overview' ? 'default' : 'outline'} onClick={() => setActiveTab('overview')}>
            Overview
          </Button>
          <Button variant={activeTab === 'matches' ? 'default' : 'outline'} onClick={() => setActiveTab('matches')}>
            All Matches
          </Button>
          <Button variant={activeTab === 'standings' ? 'default' : 'outline'} onClick={loadStandings}>
            Standings
          </Button>
          {selectedMatch && (
            <Button variant={activeTab === 'control' ? 'default' : 'outline'} onClick={() => setActiveTab('control')}>
              Match Control
            </Button>
          )}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Total Matches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold">{matches.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Award className="h-5 w-5 mr-2 text-green-600" />
                    Completed
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-green-600">{completedMatches.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <ClipboardList className="h-5 w-5 mr-2 text-blue-600" />
                    Upcoming
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-4xl font-bold text-blue-600">{upcomingMatches.length}</div>
                </CardContent>
              </Card>
            </div>

            {todayMatches.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Award className="h-5 w-5 mr-2" />
                    Today's Matches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Home Team</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Away Team</TableHead>
                        <TableHead>League</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {todayMatches.map((match) => (
                        <TableRow key={match.match_ID}>
                          <TableCell>{match.match_day}/{match.match_month}/{match.match_year}</TableCell>
                          <TableCell className="font-medium">{match.home_team_name}</TableCell>
                          <TableCell className="text-center font-bold">
                            {match.status === 'completed' 
                              ? `${match.home_score} - ${match.away_score}`
                              : 'vs'
                            }
                          </TableCell>
                          <TableCell className="font-medium">{match.away_team_name}</TableCell>
                          <TableCell>{match.league_name}</TableCell>
                          <TableCell>
                            <Badge variant={match.status === 'in_progress' ? 'default' : 'secondary'}>
                              {match.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button size="sm" onClick={() => loadMatchDetails(match)}>
                              Manage
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}

            {upcomingMatches.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Upcoming Matches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {(Array.isArray(upcomingMatches) ? upcomingMatches.slice(0, 5) : []).map((match, idx) => {
                      if (!match || typeof match !== 'object') return null;
                      const key = match.match_ID || `${match.home_team_name}-${match.away_team_name}-${match.match_day}-${idx}`;
                      return (
                        <div key={key} className="p-3 border rounded-lg">
                          <div className="font-medium">
                            {match.home_team_name} vs {match.away_team_name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {match.match_day}/{match.match_month}/{match.match_year} • {match.league_name}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2" />
                  Match History by Season
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label>Season:</Label>
                  <select
                    className="border rounded px-3 py-1"
                    value={selectedSeason || ''}
                    onChange={(e) => {
                      const season = parseInt(e.target.value);
                      if (season) loadMatchesBySeason(season);
                    }}
                  >
                    <option value="">Select Season</option>
                    {seasons.map((s) => (
                      <option key={s.season_ID} value={s.season_number}>
                        Season {s.season_number}
                        {s.season_number === currentSeason?.season_number && ' (Current)'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {selectedSeason ? (
                <div>
                  <div className="mb-4 text-sm text-gray-600">
                    Showing completed matches from Season {selectedSeason}
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Home Team</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Away Team</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(Array.isArray(matches) ? matches.filter(m => m.status === 'completed') : []).map((match, idx) => {
                        if (!match || typeof match !== 'object') return null;
                        const rowKey = match.match_ID || `${match.home_team_name}-${match.away_team_name}-${match.match_day}-${idx}`;
                        
                        return (
                          <TableRow key={rowKey}>
                            <TableCell>
                              {match.match_day}/{match.match_month}/{match.match_year}
                            </TableCell>
                            <TableCell className="font-medium">{match.home_team_name}</TableCell>
                            <TableCell className="text-center font-bold text-lg">
                              {match.home_score} - {match.away_score}
                            </TableCell>
                            <TableCell className="font-medium">{match.away_team_name}</TableCell>
                            <TableCell>
                              <Badge variant="default">Completed</Badge>
                            </TableCell>
                            <TableCell>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => loadMatchDetails(match)}
                              >
                                View Details
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {matches.filter(m => m.status === 'completed').length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No completed matches in this season
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Please select a season to view matches
                </div>
              )}
            </CardContent>
          </Card>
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
              {loading ? (
                <div className="text-center py-8">Loading standings...</div>
              ) : standings.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position</TableHead>
                      <TableHead>Team</TableHead>
                      <TableHead className="text-center">Played</TableHead>
                      <TableHead className="text-center">W</TableHead>
                      <TableHead className="text-center">D</TableHead>
                      <TableHead className="text-center">L</TableHead>
                      <TableHead className="text-center">GF</TableHead>
                      <TableHead className="text-center">GA</TableHead>
                      <TableHead className="text-center">GD</TableHead>
                      <TableHead className="text-center">Points</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {standings.map((team, index) => (
                      <TableRow key={team.team_ID}>
                        <TableCell className="font-bold">{index + 1}</TableCell>
                        <TableCell className="font-medium">{team.name}</TableCell>
                        <TableCell className="text-center">
                          {(team.wins || 0) + (team.draws || 0) + (team.losses || 0)}
                        </TableCell>
                        <TableCell className="text-center text-green-600">{team.wins || 0}</TableCell>
                        <TableCell className="text-center text-gray-600">{team.draws || 0}</TableCell>
                        <TableCell className="text-center text-red-600">{team.losses || 0}</TableCell>
                        <TableCell className="text-center">{team.goals_for || 0}</TableCell>
                        <TableCell className="text-center">{team.goals_against || 0}</TableCell>
                        <TableCell className="text-center font-bold">
                          {team.goal_difference || 0}
                        </TableCell>
                        <TableCell className="text-center font-bold text-blue-600">
                          {team.points || 0}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No standings data available
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'control' && selectedMatch && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Match Control</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">
                      {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
                    </div>
                    {selectedMatch.status === 'completed' && (
                      <div className="text-3xl font-bold text-blue-600 my-4">
                        {selectedMatch.home_score} - {selectedMatch.away_score}
                      </div>
                    )}
                    <div className="text-gray-500">
                      {selectedMatch.match_day}/{selectedMatch.match_month}/{selectedMatch.match_year}
                    </div>
                    <Badge variant={selectedMatch.status === 'completed' ? 'secondary' : 'default'} className="mt-2">
                      {selectedMatch.status}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Inline Event Recording Form - Only for non-completed matches */}
            {selectedMatch.status !== 'completed' && (
            <Card className="border-blue-300 bg-blue-50">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plus className="h-5 w-5 mr-2" />
                  Record Event
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Event Type</Label>
                    <select
                      className="w-full p-2 border rounded"
                      value={eventType}
                      onChange={(e) => {
                        setEventType(e.target.value);
                        setEventPlayerId('');
                        setSecondaryPlayerId('');
                      }}
                    >
                      <option value="">Select Event Type</option>
                      <option value="goal">Goal ⚽</option>
                      <option value="assist">Assist 🎯</option>
                      <option value="yellow_card">Yellow Card 🟨</option>
                      <option value="red_card">Red Card 🟥</option>
                      <option value="corner">Corner 🚩</option>
                      <option value="throw_in">Throw In 🤾</option>
                      <option value="injury">Injury 🚑</option>
                      <option value="substitution">Substitution 🔄</option>
                    </select>
                  </div>

                  <div>
                    <Label>Minute (0-90)</Label>
                    <Input
                      type="number"
                      value={eventMinute}
                      onChange={(e) => setEventMinute(e.target.value)}
                      placeholder="0-90"
                      min="0"
                      max="90"
                    />
                  </div>

                  {eventType && eventType !== 'substitution' && (
                    <div className="md:col-span-2">
                      <Label>
                        Player (Active in Match)
                        <span className="text-xs text-gray-500 ml-2">
                          Showing only players currently on field
                        </span>
                      </Label>
                      <select
                        className="w-full p-2 border rounded"
                        value={eventPlayerId}
                        onChange={(e) => setEventPlayerId(e.target.value)}
                      >
                        <option value="">Select Active Player</option>
                        {(() => {
                          const { activePlayerIds } = getActivePlayers();
                          return availablePlayers
                            .filter(p => activePlayerIds.has(p.player_ID))
                            .map((player: any) => (
                              <option key={player.player_ID} value={player.player_ID}>
                                #{player.jersey_number} - {player.user_name} ({player.team_name})
                              </option>
                            ));
                        })()}
                      </select>
                    </div>
                  )}

                  {eventType === 'substitution' && (
                    <>
                      <div>
                        <Label>
                          Player OUT
                          <span className="text-xs text-gray-500 ml-2">Currently playing</span>
                        </Label>
                        <select
                          className="w-full p-2 border rounded"
                          value={eventPlayerId}
                          onChange={(e) => setEventPlayerId(e.target.value)}
                        >
                          <option value="">Select Player Out</option>
                          {(() => {
                            const { activePlayerIds } = getActivePlayers();
                            return availablePlayers
                              .filter(p => activePlayerIds.has(p.player_ID))
                              .map((player: any) => (
                                <option key={player.player_ID} value={player.player_ID}>
                                  #{player.jersey_number} - {player.user_name} ({player.team_name})
                                </option>
                              ));
                          })()}
                        </select>
                      </div>

                      <div>
                        <Label>
                          Player IN
                          <span className="text-xs text-gray-500 ml-2">Same team, not playing</span>
                        </Label>
                        <select
                          className="w-full p-2 border rounded"
                          value={secondaryPlayerId}
                          onChange={(e) => setSecondaryPlayerId(e.target.value)}
                        >
                          <option value="">Select Player In</option>
                          {(() => {
                            const { activePlayerIds, inactivePlayers } = getActivePlayers();
                            const playerOut = availablePlayers.find((p: any) => p.player_ID === eventPlayerId);
                            return availablePlayers
                              .filter((player: any) => {
                                return playerOut && 
                                  player.team_name === playerOut.team_name && 
                                  !activePlayerIds.has(player.player_ID) &&
                                  !inactivePlayers.has(player.player_ID) &&
                                  !player.is_suspended; // Cannot substitute in suspended players
                              })
                              .map((player: any) => (
                                <option key={player.player_ID} value={player.player_ID}>
                                  #{player.jersey_number} - {player.user_name}
                                  {player.is_suspended && ' (SUSPENDED)'}
                                </option>
                              ));
                          })()}
                        </select>
                      </div>
                    </>
                  )}

                  <div className="md:col-span-2">
                    <Label>Description (Optional)</Label>
                    <Input
                      value={eventDescription}
                      onChange={(e) => setEventDescription(e.target.value)}
                      placeholder="Additional notes..."
                    />
                  </div>

                  <div className="md:col-span-2 flex gap-2">
                    <Button 
                      onClick={handleAddEvent}
                      className="flex-1"
                      disabled={!eventType || !eventMinute}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add to Pending Events
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
            )}

            {/* Saved Events Card */}
            <Card>
              <CardHeader>
                <CardTitle>Saved Events</CardTitle>
              </CardHeader>
              <CardContent>
                {events.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Minute</TableHead>
                        <TableHead>Event Type</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Team</TableHead>
                        <TableHead>Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {events.map((event) => (
                        <TableRow key={event.event_ID}>
                          <TableCell className="font-bold">{event.minute}'</TableCell>
                          <TableCell>
                            <Badge variant={
                              event.event_type === 'goal' ? 'default' :
                              event.event_type === 'yellow_card' ? 'outline' :
                              event.event_type === 'red_card' ? 'destructive' :
                              'secondary'
                            }>
                              {event.event_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">{event.player_name}</TableCell>
                          <TableCell>{event.team_name}</TableCell>
                          <TableCell>{event.description}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-gray-500">No saved events yet</p>
                )}
              </CardContent>
            </Card>

            {/* Pending Events Card */}
            {pendingEvents.length > 0 && (
              <Card className="border-yellow-300 bg-yellow-50">
                <CardHeader>
                  <CardTitle className="text-yellow-800">Pending Events (Not Yet Saved)</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Minute</TableHead>
                        <TableHead>Event Type</TableHead>
                        <TableHead>Player</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pendingEvents.map((event, index) => {
                        const isLastEvent = index === pendingEvents.length - 1;
                        return (
                        <TableRow key={index}>
                          <TableCell className="font-bold">{event.event_minute}'</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="border-yellow-600 text-yellow-800">
                              {event.event_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {event.player_name}
                            {event.event_type === 'substitution' && event.secondary_player_name && (
                              <span className="text-sm text-gray-600">
                                <br />→ {event.secondary_player_name}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {event.team_name}
                            {event.description && (
                              <div className="text-sm text-gray-600">{event.description}</div>
                            )}
                          </TableCell>
                          <TableCell>
                            {isLastEvent ? (
                              <Button 
                                variant="destructive" 
                                size="sm"
                                onClick={() => setPendingEvents(pendingEvents.filter((_, i) => i !== index))}
                              >
                                Remove
                              </Button>
                            ) : (
                              <Button 
                                variant="outline" 
                                size="sm"
                                disabled
                                title="Can only delete the last event"
                              >
                                Locked
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );})}
                    </TableBody>
                  </Table>
                  <div className="mt-4 p-3 bg-yellow-100 border border-yellow-300 rounded">
                    <p className="text-sm text-yellow-800 font-medium">
                      ⚠️ These events will be saved when you click "Finalize Match"
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Finalize Button at Bottom - Only for non-completed matches */}
            {selectedMatch.status !== 'completed' && (
              <Card className={pendingEvents.length > 0 ? "border-green-500 bg-green-50" : "border-blue-500 bg-blue-50"}>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className={`text-lg font-bold ${pendingEvents.length > 0 ? 'text-green-800' : 'text-blue-800'}`}>
                        {pendingEvents.length > 0 ? 'Ready to Finalize' : 'Finalize Match'}
                      </h3>
                      <p className={`text-sm ${pendingEvents.length > 0 ? 'text-green-700' : 'text-blue-700'}`}>
                        {pendingEvents.length > 0 
                          ? `${pendingEvents.length} pending event(s) will be saved and match will be finalized`
                          : 'Click to finalize this match (you can finalize without events if needed)'
                        }
                      </p>
                    </div>
                    <Button 
                      onClick={handleFinalizeMatch}
                      className={`${pendingEvents.length > 0 ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} text-white px-8 py-6 text-lg`}
                      size="lg"
                    >
                      <CheckCircle className="h-6 w-6 mr-2" />
                      Finalize Match
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
