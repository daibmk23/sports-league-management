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
  Whistle, Calendar, ClipboardList, LogOut, AlertCircle, CheckCircle, Plus
} from 'lucide-react';
import { refereeApi } from '@/lib/api-helpers';

interface RefereeProfile {
  referee_ID: string;
  user_name: string;
  license_number: string;
  experience_years: number;
  total_matches: number;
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
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'control'>('overview');

  // Event modal state
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventType, setEventType] = useState('');
  const [eventPlayerId, setEventPlayerId] = useState('');
  const [eventMinute, setEventMinute] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [availablePlayers, setAvailablePlayers] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const profileRes = await refereeApi.getProfile();
      setProfile(profileRes.referee || null);

      const matchesRes = await refereeApi.getMatches();
      setMatches(matchesRes.matches || []);
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadMatchDetails = async (match: Match) => {
    setSelectedMatch(match);
    setActiveTab('control');
    setError('');
    try {
      const eventsRes = await refereeApi.getMatchEvents(match.match_ID);
      setEvents(eventsRes.events || []);

      const playersRes = await refereeApi.getMatchPlayers(match.match_ID);
      setAvailablePlayers(playersRes.players || []);
    } catch (err: any) {
      console.error('Load match details error:', err);
      setError(err.response?.data?.error || 'Failed to load match details');
    }
  };

  const handleAddEvent = async () => {
    if (!selectedMatch || !eventType || !eventPlayerId || !eventMinute) {
      setError('All event fields are required');
      return;
    }

    setError('');
    setSuccess('');
    try {
      await refereeApi.addMatchEvent(
        selectedMatch.match_ID,
        eventType,
        eventPlayerId,
        parseInt(eventMinute),
        eventDescription
      );
      setSuccess('Event recorded successfully');
      setShowEventModal(false);
      setEventType('');
      setEventPlayerId('');
      setEventMinute('');
      setEventDescription('');
      loadMatchDetails(selectedMatch);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add event');
    }
  };

  const handleFinalizeMatch = async () => {
    if (!selectedMatch) return;

    setError('');
    setSuccess('');
    try {
      await refereeApi.finalizeMatch(selectedMatch.match_ID);
      setSuccess('Match finalized successfully');
      loadData();
      setSelectedMatch(null);
      setActiveTab('matches');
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

  const todayMatches = matches.filter(m => {
    // This is a simple filter - in production you'd compare with actual system date
    return m.status === 'in_progress' || m.status === 'lineup_pending';
  });

  const upcomingMatches = matches.filter(m => m.status === 'scheduled').slice(0, 10);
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
                <span>License: {profile.license_number}</span>
                <span>{profile.experience_years} years experience</span>
                <span>{profile.total_matches} matches officiated</span>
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
                    <Whistle className="h-5 w-5 mr-2 text-green-600" />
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
                    <Whistle className="h-5 w-5 mr-2" />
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
                    {upcomingMatches.slice(0, 5).map((match) => (
                      <div key={match.match_ID} className="p-3 border rounded-lg">
                        <div className="font-medium">
                          {match.home_team_name} vs {match.away_team_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {match.match_day}/{match.match_month}/{match.match_year} • {match.league_name}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                All Assigned Matches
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
                  {matches.map((match) => (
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
                        <Badge variant={
                          match.status === 'completed' ? 'default' :
                          match.status === 'in_progress' ? 'destructive' :
                          'secondary'
                        }>
                          {match.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {match.status !== 'completed' && (
                          <Button size="sm" onClick={() => loadMatchDetails(match)}>
                            Manage
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
                    <div className="text-gray-500">
                      {selectedMatch.match_day}/{selectedMatch.match_month}/{selectedMatch.match_year}
                    </div>
                    <Badge variant={selectedMatch.status === 'in_progress' ? 'default' : 'secondary'} className="mt-2">
                      {selectedMatch.status}
                    </Badge>
                  </div>

                  <div className="flex gap-2 justify-center">
                    <Button onClick={() => setShowEventModal(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Record Event
                    </Button>
                    {selectedMatch.status === 'in_progress' && (
                      <Button variant="outline" onClick={handleFinalizeMatch}>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Finalize Match
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Match Events</CardTitle>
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
                  <p className="text-gray-500">No events recorded yet</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Add Event Modal */}
        {showEventModal && selectedMatch && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Record Match Event</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Event Type</Label>
                    <select
                      className="w-full p-2 border rounded"
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                    >
                      <option value="">Select Event Type</option>
                      <option value="goal">Goal</option>
                      <option value="yellow_card">Yellow Card</option>
                      <option value="red_card">Red Card</option>
                      <option value="injury">Injury</option>
                      <option value="substitution">Substitution</option>
                    </select>
                  </div>
                  <div>
                    <Label>Player</Label>
                    <select
                      className="w-full p-2 border rounded"
                      value={eventPlayerId}
                      onChange={(e) => setEventPlayerId(e.target.value)}
                    >
                      <option value="">Select Player</option>
                      {availablePlayers.map((player) => (
                        <option key={player.player_ID} value={player.player_ID}>
                          #{player.jersey_number} - {player.user_name} ({player.team_name})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Minute</Label>
                    <Input
                      type="number"
                      value={eventMinute}
                      onChange={(e) => setEventMinute(e.target.value)}
                      placeholder="Match minute"
                      min="1"
                      max="120"
                    />
                  </div>
                  <div>
                    <Label>Description (Optional)</Label>
                    <Input
                      value={eventDescription}
                      onChange={(e) => setEventDescription(e.target.value)}
                      placeholder="Additional details"
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowEventModal(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleAddEvent}>
                      Record Event
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
