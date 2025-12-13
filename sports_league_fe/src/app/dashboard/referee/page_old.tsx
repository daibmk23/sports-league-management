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
  Calendar, ClipboardList, LogOut, AlertCircle, CheckCircle, Plus
} from 'lucide-react';
import { refereeApi } from '@/lib/api-helpers';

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
}

interface MatchDetails {
  match: Match;
  home_lineup: Player[];
  away_lineup: Player[];
  events: MatchEvent[];
}

interface Player {
  player_ID: string;
  user_name: string;
  position: string;
  jersey_number: number;
}

interface MatchEvent {
  event_ID: string;
  event_type: string;
  event_minute: number;
  player_name: string;
  description: string;
}

interface RefereeInfo {
  referee_ID: string;
  user_name: string;
  licence_no: string;
  years_of_experience: number;
  league_name: string;
}

export default function RefereeDashboard() {
  const [refereeInfo, setRefereeInfo] = useState<RefereeInfo | null>(null);
  const [todaysMatches, setTodaysMatches] = useState<Match[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [matchDetails, setMatchDetails] = useState<MatchDetails | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'matches' | 'reporting'>('overview');

  // Event form
  const [eventType, setEventType] = useState('goal');
  const [eventMinute, setEventMinute] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [eventDescription, setEventDescription] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const dashRes = await refereeApi.getDashboard();
      setRefereeInfo(dashRes.referee || null);
      setTodaysMatches(dashRes.todays_matches || []);
      setUpcomingMatches(dashRes.upcoming_matches || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMatch = async (match: Match) => {
    setSelectedMatch(match);
    setActiveTab('reporting');
    try {
      const details = await refereeApi.getMatchDetails(match.match_ID);
      setMatchDetails(details);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load match details');
    }
  };

  const handleAddEvent = async () => {
    if (!selectedMatch || !eventMinute) {
      setError('Please fill in required fields');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await refereeApi.addEvent(selectedMatch.match_ID, {
        event_type: eventType,
        event_minute: parseInt(eventMinute),
        player_id: selectedPlayerId || undefined,
        description: eventDescription || undefined,
      });
      setSuccess('Event added successfully');
      // Refresh match details
      const details = await refereeApi.getMatchDetails(selectedMatch.match_ID);
      setMatchDetails(details);
      // Clear form
      setEventMinute('');
      setSelectedPlayerId('');
      setEventDescription('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add event');
    }
  };

  const handleFinalizeMatch = async () => {
    if (!selectedMatch) return;
    if (!confirm('Are you sure you want to finalize this match? This cannot be undone.')) return;
    setError('');
    setSuccess('');
    try {
      await refereeApi.finalizeMatch(selectedMatch.match_ID);
      setSuccess('Match finalized successfully');
      setActiveTab('overview');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to finalize match');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sport_league_user');
    window.location.href = '/login';
  };

  const allPlayers = matchDetails 
    ? [...(matchDetails.home_lineup || []), ...(matchDetails.away_lineup || [])]
    : [];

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
            <h1 className="text-2xl font-bold text-gray-900">Referee Dashboard</h1>
            {refereeInfo && (
              <p className="text-sm text-gray-500">
                {refereeInfo.user_name} - {refereeInfo.league_name}
              </p>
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

        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === 'overview' ? 'default' : 'outline'}
            onClick={() => setActiveTab('overview')}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Overview
          </Button>
          <Button
            variant={activeTab === 'matches' ? 'default' : 'outline'}
            onClick={() => setActiveTab('matches')}
          >
            <ClipboardList className="h-4 w-4 mr-2" />
            All Matches
          </Button>
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Today&apos;s Matches</CardTitle>
              </CardHeader>
              <CardContent>
                {todaysMatches.length === 0 ? (
                  <p className="text-gray-500">No matches assigned for today</p>
                ) : (
                  <div className="space-y-4">
                    {todaysMatches.map((match) => (
                      <div 
                        key={match.match_ID} 
                        className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                        onClick={() => handleSelectMatch(match)}
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <span className="font-medium">{match.home_team_name}</span>
                            <span className="text-gray-400 mx-2">vs</span>
                            <span className="font-medium">{match.away_team_name}</span>
                          </div>
                          <Badge>{match.status}</Badge>
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          Week {match.match_week}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Referee Info</CardTitle>
              </CardHeader>
              <CardContent>
                {refereeInfo && (
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">License No</span>
                      <span className="font-medium">{refereeInfo.licence_no}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Experience</span>
                      <span className="font-medium">{refereeInfo.years_of_experience} years</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Assigned League</span>
                      <span className="font-medium">{refereeInfo.league_name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Upcoming Matches</span>
                      <span className="font-medium">{upcomingMatches.length}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <CardTitle>All Assigned Matches</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Week</TableHead>
                    <TableHead>Home</TableHead>
                    <TableHead>Away</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {upcomingMatches.map((match) => (
                    <TableRow key={match.match_ID}>
                      <TableCell>
                        {match.match_day}/{match.match_month}/{match.match_year}
                      </TableCell>
                      <TableCell>Week {match.match_week}</TableCell>
                      <TableCell className="font-medium">{match.home_team_name}</TableCell>
                      <TableCell className="font-medium">{match.away_team_name}</TableCell>
                      <TableCell>
                        <Badge variant={match.status === 'completed' ? 'default' : 'secondary'}>
                          {match.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" onClick={() => handleSelectMatch(match)}>
                          Report
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {activeTab === 'reporting' && selectedMatch && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>
                  Match: {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center text-4xl font-bold mb-4">
                  {matchDetails?.match?.home_score || 0} - {matchDetails?.match?.away_score || 0}
                </div>
                <div className="flex justify-center gap-4">
                  <Badge variant={selectedMatch.status === 'completed' ? 'default' : 'secondary'}>
                    {selectedMatch.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Add Event</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Event Type</Label>
                    <select 
                      className="w-full border rounded px-3 py-2 mt-1"
                      value={eventType}
                      onChange={(e) => setEventType(e.target.value)}
                    >
                      <option value="goal">Goal</option>
                      <option value="yellow_card">Yellow Card</option>
                      <option value="red_card">Red Card</option>
                      <option value="substitution">Substitution</option>
                      <option value="injury">Injury</option>
                    </select>
                  </div>
                  <div>
                    <Label>Minute</Label>
                    <Input 
                      type="number" 
                      value={eventMinute}
                      onChange={(e) => setEventMinute(e.target.value)}
                      placeholder="e.g., 45"
                    />
                  </div>
                  <div>
                    <Label>Player</Label>
                    <select 
                      className="w-full border rounded px-3 py-2 mt-1"
                      value={selectedPlayerId}
                      onChange={(e) => setSelectedPlayerId(e.target.value)}
                    >
                      <option value="">Select player...</option>
                      {allPlayers.map((player) => (
                        <option key={player.player_ID} value={player.player_ID}>
                          #{player.jersey_number} {player.user_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Description (optional)</Label>
                    <Input 
                      value={eventDescription}
                      onChange={(e) => setEventDescription(e.target.value)}
                      placeholder="Additional details..."
                    />
                  </div>
                  <Button onClick={handleAddEvent} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Event
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Match Events</CardTitle>
                </CardHeader>
                <CardContent>
                  {matchDetails?.events?.length === 0 ? (
                    <p className="text-gray-500">No events recorded yet</p>
                  ) : (
                    <div className="space-y-2">
                      {matchDetails?.events?.map((event) => (
                        <div key={event.event_ID} className="flex items-center p-2 border rounded">
                          <span className="font-bold mr-2">{event.event_minute}&apos;</span>
                          <Badge variant="outline" className="mr-2">
                            {event.event_type.replace('_', ' ')}
                          </Badge>
                          <span>{event.player_name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="flex gap-4">
              <Button variant="outline" onClick={() => setActiveTab('overview')}>
                Back to Overview
              </Button>
              {selectedMatch.status !== 'completed' && (
                <Button variant="destructive" onClick={handleFinalizeMatch}>
                  Finalize Match
                </Button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
