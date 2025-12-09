'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Calendar, Clock, MapPin, Users, Trophy, Play, Flag,
  CheckCircle, Award, AlertTriangle, Plus
} from 'lucide-react';
import { refereeApi } from '@/lib/api-helpers';

interface Match {
  match_ID: string;
  home_team: string;
  away_team: string;
  match_day: number;
  match_month: number;
  match_year: number;
  match_time: string;
  stadium_name: string;
  stadium_city: string;
  status: 'scheduled' | 'in_progress' | 'completed';
  home_score: number;
  away_score: number;
  week_number: number;
}

interface MatchEvent {
  event_ID: string;
  event_type: 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'injury';
  player_name: string;
  team_name: string;
  minute: number;
  details?: string;
}

interface Player {
  player_ID: string;
  name: string;
  surname: string;
  team_name: string;
  team_id: string;
  position: string;
  jersey_number?: number;
}

interface RefereeProfile {
  referee_ID: string;
  name: string;
  surname: string;
  experience_level: string;
  matches_officiated: number;
}

export default function RefereeDashboard() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'live' | 'history'>('upcoming');
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [liveMatch, setLiveMatch] = useState<Match | null>(null);
  const [matchEvents, setMatchEvents] = useState<MatchEvent[]>([]);
  const [matchPlayers, setMatchPlayers] = useState<Player[]>([]);
  const [pastMatches, setPastMatches] = useState<Match[]>([]);
  const [profile, setProfile] = useState<RefereeProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Event form
  const [newEvent, setNewEvent] = useState({
    event_type: 'goal' as 'goal' | 'yellow_card' | 'red_card' | 'substitution' | 'injury',
    player_id: '',
    team: 'home' as 'home' | 'away',
    minute: 1,
    details: '',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [profileData, matchesData] = await Promise.all([
        refereeApi.getProfile(),
        refereeApi.getAssignedMatches(),
      ]);
      setProfile(profileData.referee || null);
      
      const matches = matchesData.matches || [];
      setUpcomingMatches(matches.filter((m: Match) => m.status === 'scheduled'));
      setPastMatches(matches.filter((m: Match) => m.status === 'completed'));
      
      const live = matches.find((m: Match) => m.status === 'in_progress');
      if (live) {
        setLiveMatch(live);
        setActiveTab('live');
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (liveMatch) {
      loadMatchDetails(liveMatch.match_ID);
    }
  }, [liveMatch]);

  const loadMatchDetails = async (matchId: string) => {
    try {
      const [eventsData, playersData] = await Promise.all([
        refereeApi.getMatchEvents(matchId),
        refereeApi.getMatchPlayers(matchId),
      ]);
      setMatchEvents(eventsData.events || []);
      setMatchPlayers(playersData.players || []);
    } catch (err) {
      console.error('Failed to load match details:', err);
    }
  };

  const handleStartMatch = async (matchId: string) => {
    try {
      await refereeApi.startMatch(matchId);
      await loadData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to start match');
    }
  };

  const handleEndMatch = async () => {
    if (!liveMatch) return;
    if (!confirm('Are you sure you want to end this match?')) return;
    
    try {
      await refereeApi.endMatch(liveMatch.match_ID);
      setLiveMatch(null);
      setActiveTab('history');
      await loadData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to end match');
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveMatch) return;

    try {
      await refereeApi.addEvent(liveMatch.match_ID, newEvent);
      await loadMatchDetails(liveMatch.match_ID);
      await loadData();
      setNewEvent({
        event_type: 'goal',
        player_id: '',
        team: 'home',
        minute: newEvent.minute + 1,
        details: '',
      });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to add event');
    }
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'goal':
        return <Trophy className="w-4 h-4 text-green-600" />;
      case 'yellow_card':
        return <div className="w-4 h-5 bg-yellow-400 rounded-sm" />;
      case 'red_card':
        return <div className="w-4 h-5 bg-red-500 rounded-sm" />;
      case 'substitution':
        return <Users className="w-4 h-4 text-blue-600" />;
      case 'injury':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      default:
        return <Flag className="w-4 h-4 text-gray-600" />;
    }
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
        <h1 className="text-3xl font-bold text-gray-900">Referee Dashboard</h1>
        {profile && (
          <div className="flex items-center gap-4 mt-2">
            <Badge variant="outline" className="text-base px-3 py-1">
              {profile.name} {profile.surname}
            </Badge>
            <Badge variant="secondary" className="text-base px-3 py-1">
              {profile.experience_level}
            </Badge>
            <Badge className="bg-blue-500 text-base px-3 py-1">
              <Award className="w-4 h-4 mr-1" />
              {profile.matches_officiated} matches
            </Badge>
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-6 border-b pb-4">
        <Button
          variant={activeTab === 'upcoming' ? 'default' : 'outline'}
          onClick={() => setActiveTab('upcoming')}
        >
          <Calendar className="w-4 h-4 mr-2" />
          Upcoming
        </Button>
        <Button
          variant={activeTab === 'live' ? 'default' : 'outline'}
          onClick={() => setActiveTab('live')}
          disabled={!liveMatch}
        >
          <Play className="w-4 h-4 mr-2" />
          Live Match
          {liveMatch && (
            <Badge variant="destructive" className="ml-2 animate-pulse">
              LIVE
            </Badge>
          )}
        </Button>
        <Button
          variant={activeTab === 'history' ? 'default' : 'outline'}
          onClick={() => setActiveTab('history')}
        >
          <Trophy className="w-4 h-4 mr-2" />
          Match History
        </Button>
      </div>

      {/* Upcoming Matches Tab */}
      {activeTab === 'upcoming' && (
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Matches</CardTitle>
            <CardDescription>Matches assigned to you</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingMatches.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No upcoming matches assigned</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingMatches.map((match) => (
                  <div
                    key={match.match_ID}
                    className="p-6 border rounded-lg hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-4">
                          <span className="text-lg font-bold">{match.home_team}</span>
                          <span className="text-gray-400">vs</span>
                          <span className="text-lg font-bold">{match.away_team}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(match.match_day, match.match_month, match.match_year)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {match.match_time}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-4 h-4" />
                            {match.stadium_name}, {match.stadium_city}
                          </span>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleStartMatch(match.match_ID)}
                        className="bg-green-600 hover:bg-green-700"
                      >
                        <Play className="w-4 h-4 mr-2" />
                        Start Match
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Live Match Tab */}
      {activeTab === 'live' && liveMatch && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Match Score */}
          <Card className="lg:col-span-2">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-t-lg">
              <div className="flex items-center justify-between">
                <Badge className="bg-red-500 animate-pulse">LIVE</Badge>
                <span className="text-sm">Week {liveMatch.week_number}</span>
              </div>
              <div className="flex items-center justify-center gap-8 py-6">
                <div className="text-center">
                  <p className="text-2xl font-bold">{liveMatch.home_team}</p>
                  <p className="text-sm opacity-75">Home</p>
                </div>
                <div className="text-center">
                  <p className="text-6xl font-bold">
                    {liveMatch.home_score} - {liveMatch.away_score}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold">{liveMatch.away_team}</p>
                  <p className="text-sm opacity-75">Away</p>
                </div>
              </div>
              <div className="flex items-center justify-center gap-4 text-sm">
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {liveMatch.stadium_name}
                </span>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {/* Match Events */}
              <h4 className="font-semibold mb-4">Match Events</h4>
              {matchEvents.length === 0 ? (
                <p className="text-center text-gray-500 py-4">No events yet</p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {matchEvents.map((event) => (
                    <div
                      key={event.event_ID}
                      className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center justify-center w-10 h-10 bg-white rounded-full border">
                        <span className="text-sm font-bold">{event.minute}&apos;</span>
                      </div>
                      {getEventIcon(event.event_type)}
                      <div className="flex-1">
                        <p className="font-medium">{event.player_name}</p>
                        <p className="text-sm text-gray-500">{event.team_name}</p>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {event.event_type.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              <Button
                variant="destructive"
                className="w-full mt-6"
                onClick={handleEndMatch}
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                End Match
              </Button>
            </CardContent>
          </Card>

          {/* Add Event Form */}
          <Card>
            <CardHeader>
              <CardTitle>Add Event</CardTitle>
              <CardDescription>Record a match event</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddEvent} className="space-y-4">
                <div>
                  <Label htmlFor="event-type">Event Type</Label>
                  <select
                    id="event-type"
                    className="w-full p-2 border rounded-md"
                    value={newEvent.event_type}
                    onChange={(e) => setNewEvent({ ...newEvent, event_type: e.target.value as typeof newEvent.event_type })}
                    required
                  >
                    <option value="goal">⚽ Goal</option>
                    <option value="yellow_card">🟨 Yellow Card</option>
                    <option value="red_card">🟥 Red Card</option>
                    <option value="substitution">🔄 Substitution</option>
                    <option value="injury">🏥 Injury</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="team">Team</Label>
                  <select
                    id="team"
                    className="w-full p-2 border rounded-md"
                    value={newEvent.team}
                    onChange={(e) => setNewEvent({ ...newEvent, team: e.target.value as 'home' | 'away' })}
                    required
                  >
                    <option value="home">{liveMatch.home_team}</option>
                    <option value="away">{liveMatch.away_team}</option>
                  </select>
                </div>

                <div>
                  <Label htmlFor="player">Player</Label>
                  <select
                    id="player"
                    className="w-full p-2 border rounded-md"
                    value={newEvent.player_id}
                    onChange={(e) => setNewEvent({ ...newEvent, player_id: e.target.value })}
                    required
                  >
                    <option value="">Select player...</option>
                    <optgroup label={liveMatch.home_team}>
                      {matchPlayers
                        .filter(p => p.team_name === liveMatch.home_team)
                        .map((player) => (
                          <option key={player.player_ID} value={player.player_ID}>
                            {player.name} {player.surname} ({player.position})
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label={liveMatch.away_team}>
                      {matchPlayers
                        .filter(p => p.team_name === liveMatch.away_team)
                        .map((player) => (
                          <option key={player.player_ID} value={player.player_ID}>
                            {player.name} {player.surname} ({player.position})
                          </option>
                        ))}
                    </optgroup>
                  </select>
                </div>

                <div>
                  <Label htmlFor="minute">Minute</Label>
                  <Input
                    id="minute"
                    type="number"
                    min={1}
                    max={120}
                    value={newEvent.minute}
                    onChange={(e) => setNewEvent({ ...newEvent, minute: parseInt(e.target.value) })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="details">Details (Optional)</Label>
                  <Input
                    id="details"
                    value={newEvent.details}
                    onChange={(e) => setNewEvent({ ...newEvent, details: e.target.value })}
                    placeholder="e.g., Penalty, Header..."
                  />
                </div>

                <Button type="submit" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Event
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Match History Tab */}
      {activeTab === 'history' && (
        <Card>
          <CardHeader>
            <CardTitle>Match History</CardTitle>
            <CardDescription>Completed matches you have officiated</CardDescription>
          </CardHeader>
          <CardContent>
            {pastMatches.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No completed matches yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pastMatches.map((match) => (
                  <div
                    key={match.match_ID}
                    className="p-4 border rounded-lg"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-center min-w-[120px]">
                          <p className="font-semibold">{match.home_team}</p>
                        </div>
                        <div className="text-center px-4 py-2 bg-gray-100 rounded-lg">
                          <p className="text-2xl font-bold">
                            {match.home_score} - {match.away_score}
                          </p>
                        </div>
                        <div className="text-center min-w-[120px]">
                          <p className="font-semibold">{match.away_team}</p>
                        </div>
                      </div>
                      <div className="text-right text-sm text-gray-500">
                        <p>{formatDate(match.match_day, match.match_month, match.match_year)}</p>
                        <p>Week {match.week_number}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
