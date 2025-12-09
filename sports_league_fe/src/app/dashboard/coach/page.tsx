'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Users, ShoppingCart, Calendar, ClipboardList, DollarSign, 
  AlertCircle, CheckCircle, User, Heart, Activity, 
  Clock, Target, Plus, Send, Trash2, UserPlus, XCircle
} from 'lucide-react';
import { coachApi, adminApi } from '@/lib/api-helpers';

interface Player {
  player_ID: string;
  name: string;
  surname: string;
  position: string;
  age: number;
  market_value: number;
  contract_end_date?: string;
  is_injured: boolean;
  has_red_card: boolean;
  injury_type?: string;
  injury_end_date?: string;
  yellow_cards: number;
  goals: number;
  assists: number;
}

interface MarketListing {
  listing_ID: string;
  player_ID: string;
  player_name: string;
  player_surname: string;
  position: string;
  age: number;
  asking_price: number;
  market_value: number;
  previous_team?: string;
  is_free_agent: boolean;
}

interface Training {
  training_ID: string;
  training_day: number;
  training_month: number;
  training_year: number;
  training_time: string;
  focus_area: string;
  status: string;
  participants?: number;
}

interface Match {
  match_ID: string;
  opponent: string;
  is_home: boolean;
  match_day: number;
  match_month: number;
  match_year: number;
  match_time: string;
  status: string;
  lineup_submitted: boolean;
}

interface TeamInfo {
  team_ID: string;
  name: string;
  budget: number;
  league_name: string;
}

export default function CoachDashboard() {
  const [activeTab, setActiveTab] = useState<'squad' | 'market' | 'training' | 'lineup'>('squad');
  const [squad, setSquad] = useState<Player[]>([]);
  const [market, setMarket] = useState<MarketListing[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Training Form
  const [newTraining, setNewTraining] = useState({
    training_day: 10,
    training_month: 12,
    training_year: 2025,
    training_time: '10:00',
    focus_area: 'fitness',
    invited_players: [] as string[],
  });

  const [systemDate, setSystemDate] = useState<{ current_day: number; current_month: number; current_year: number } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const st = await adminApi.getAppState();
        const app = st.app_state || null;
        if (app) {
          setSystemDate(app);
          setNewTraining(prev => ({ ...prev, training_year: app.current_year }));
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  // Lineup Form
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [lineup, setLineup] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [squadData, teamData] = await Promise.all([
        coachApi.getSquad(),
        coachApi.getTeamInfo(),
      ]);
      setSquad(squadData.players || []);
      setTeamInfo(teamData.team || null);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError('Failed to load coach data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === 'market') {
      loadMarket();
    } else if (activeTab === 'training') {
      loadTrainings();
    } else if (activeTab === 'lineup') {
      loadUpcomingMatches();
    }
  }, [activeTab]);

  const loadMarket = async () => {
    try {
      const data = await coachApi.getMarket();
      setMarket(data.listings || []);
    } catch (err) {
      console.error('Failed to load market:', err);
    }
  };

  const loadTrainings = async () => {
    try {
      const data = await coachApi.getTrainings();
      setTrainings(data.trainings || []);
    } catch (err) {
      console.error('Failed to load trainings:', err);
    }
  };

  const loadUpcomingMatches = async () => {
    try {
      const data = await coachApi.getUpcomingMatches();
      setUpcomingMatches(data.matches || []);
    } catch (err) {
      console.error('Failed to load matches:', err);
    }
  };

  const handleBuyPlayer = async (listingId: string, offerAmount: number) => {
    try {
      await coachApi.makeOffer(listingId, offerAmount);
      alert('Offer submitted successfully!');
      await loadMarket();
      await loadData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to make offer');
    }
  };

  const handleReleasePlayer = async (playerId: string) => {
    if (!confirm('Are you sure you want to release this player?')) return;
    try {
      await coachApi.releasePlayer(playerId);
      alert('Player released to market');
      await loadData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to release player');
    }
  };

  const handleCreateTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await coachApi.createTraining(newTraining);
      alert('Training created successfully!');
      await loadTrainings();
        setNewTraining({
          training_day: systemDate?.current_day ?? 10,
          training_month: systemDate?.current_month ?? 12,
          training_year: systemDate?.current_year ?? 2025,
          training_time: '10:00',
          focus_area: 'fitness',
          invited_players: [],
        });
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to create training');
    }
  };

  const handleSubmitLineup = async () => {
    if (!selectedMatch) return;
    if (lineup.length !== 6) {
      alert('You must select exactly 6 players for the lineup');
      return;
    }

    // Check for red-carded players
    const redCardedPlayers = squad.filter(p => lineup.includes(p.player_ID) && p.has_red_card);
    if (redCardedPlayers.length > 0) {
      alert(`Cannot include red-carded players: ${redCardedPlayers.map(p => p.name).join(', ')}`);
      return;
    }

    try {
      await coachApi.submitLineup(selectedMatch.match_ID, lineup);
      alert('Lineup submitted successfully!');
      await loadUpcomingMatches();
      setSelectedMatch(null);
      setLineup([]);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to submit lineup');
    }
  };

  const togglePlayerInLineup = (playerId: string) => {
    if (lineup.includes(playerId)) {
      setLineup(lineup.filter(id => id !== playerId));
    } else if (lineup.length < 6) {
      setLineup([...lineup, playerId]);
    }
  };

  const togglePlayerInTraining = (playerId: string) => {
    if (newTraining.invited_players.includes(playerId)) {
      setNewTraining({
        ...newTraining,
        invited_players: newTraining.invited_players.filter(id => id !== playerId)
      });
    } else {
      setNewTraining({
        ...newTraining,
        invited_players: [...newTraining.invited_players, playerId]
      });
    }
  };

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const getAvailablePlayers = () => {
    return squad.filter(p => !p.is_injured && !p.has_red_card);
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
        <h1 className="text-3xl font-bold text-gray-900">Coach Dashboard</h1>
        <div className="flex items-center gap-4 mt-2">
          {teamInfo && (
            <>
              <Badge variant="outline" className="text-base px-3 py-1">
                {teamInfo.name}
              </Badge>
              <Badge variant="secondary" className="text-base px-3 py-1">
                <DollarSign className="w-4 h-4 mr-1" />
                Budget: {formatMoney(teamInfo.budget)}
              </Badge>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700">
          <AlertCircle className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-6 border-b pb-4">
        <Button
          variant={activeTab === 'squad' ? 'default' : 'outline'}
          onClick={() => setActiveTab('squad')}
        >
          <Users className="w-4 h-4 mr-2" />
          Squad
        </Button>
        <Button
          variant={activeTab === 'market' ? 'default' : 'outline'}
          onClick={() => setActiveTab('market')}
        >
          <ShoppingCart className="w-4 h-4 mr-2" />
          Transfer Market
        </Button>
        <Button
          variant={activeTab === 'training' ? 'default' : 'outline'}
          onClick={() => setActiveTab('training')}
        >
          <Activity className="w-4 h-4 mr-2" />
          Training
        </Button>
        <Button
          variant={activeTab === 'lineup' ? 'default' : 'outline'}
          onClick={() => setActiveTab('lineup')}
        >
          <ClipboardList className="w-4 h-4 mr-2" />
          Lineup
        </Button>
      </div>

      {/* Squad Tab */}
      {activeTab === 'squad' && (
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Squad Overview</CardTitle>
              <CardDescription>
                {squad.length} players • {getAvailablePlayers().length} available
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Player</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Position</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Age</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Goals</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Assists</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Yellow</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Value</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {squad.map((player) => (
                      <tr key={player.player_ID} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <User className="w-8 h-8 p-1.5 bg-gray-100 rounded-full" />
                            <div>
                              <p className="font-medium">{player.name} {player.surname}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline">{player.position}</Badge>
                        </td>
                        <td className="px-4 py-3 text-center">{player.age}</td>
                        <td className="px-4 py-3 text-center font-medium text-green-600">{player.goals}</td>
                        <td className="px-4 py-3 text-center font-medium text-blue-600">{player.assists}</td>
                        <td className="px-4 py-3 text-center">
                          {player.yellow_cards > 0 && (
                            <Badge variant="outline" className="bg-yellow-50 border-yellow-300 text-yellow-700">
                              {player.yellow_cards}
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {player.is_injured ? (
                            <Badge variant="destructive">
                              <Heart className="w-3 h-3 mr-1" />
                              Injured
                            </Badge>
                          ) : player.has_red_card ? (
                            <Badge variant="destructive">
                              <XCircle className="w-3 h-3 mr-1" />
                              Suspended
                            </Badge>
                          ) : (
                            <Badge className="bg-green-500">
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Available
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">
                          {formatMoney(player.market_value)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleReleasePlayer(player.player_ID)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Market Tab */}
      {activeTab === 'market' && (
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Transfer Market</CardTitle>
              <CardDescription>Available players for purchase</CardDescription>
            </CardHeader>
            <CardContent>
              {market.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No players available in the market</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {market.map((listing) => (
                    <Card key={listing.listing_ID} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold">
                              {listing.player_name} {listing.player_surname}
                            </h4>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {listing.position}
                              </Badge>
                              <span className="text-sm text-gray-500">Age: {listing.age}</span>
                            </div>
                          </div>
                          {listing.is_free_agent && (
                            <Badge variant="secondary">Free Agent</Badge>
                          )}
                        </div>
                        
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-500">Asking Price:</span>
                            <span className="font-bold text-green-600">
                              {formatMoney(listing.asking_price)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-500">Market Value:</span>
                            <span>{formatMoney(listing.market_value)}</span>
                          </div>
                          {listing.previous_team && (
                            <div className="flex justify-between">
                              <span className="text-gray-500">Previous:</span>
                              <span>{listing.previous_team}</span>
                            </div>
                          )}
                        </div>

                        <Button
                          className="w-full mt-4"
                          onClick={() => handleBuyPlayer(listing.listing_ID, listing.asking_price)}
                          disabled={teamInfo ? teamInfo.budget < listing.asking_price : false}
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Make Offer
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Training Tab */}
      {activeTab === 'training' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Create Training */}
          <Card>
            <CardHeader>
              <CardTitle>Create Training Session</CardTitle>
              <CardDescription>Schedule a new training and invite players</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateTraining} className="space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="training-day">Day</Label>
                    <Input
                      id="training-day"
                      type="number"
                      min={1}
                      max={31}
                      value={newTraining.training_day}
                      onChange={(e) => setNewTraining({ ...newTraining, training_day: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="training-month">Month</Label>
                    <Input
                      id="training-month"
                      type="number"
                      min={1}
                      max={12}
                      value={newTraining.training_month}
                      onChange={(e) => setNewTraining({ ...newTraining, training_month: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="training-year">Year</Label>
                    <Input
                      id="training-year"
                      type="number"
                      min={systemDate?.current_year ?? 2025}
                      value={newTraining.training_year}
                      onChange={(e) => setNewTraining({ ...newTraining, training_year: parseInt(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="training-time">Time</Label>
                  <Input
                    id="training-time"
                    type="time"
                    value={newTraining.training_time}
                    onChange={(e) => setNewTraining({ ...newTraining, training_time: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="focus-area">Focus Area</Label>
                  <select
                    id="focus-area"
                    className="w-full p-2 border rounded-md"
                    value={newTraining.focus_area}
                    onChange={(e) => setNewTraining({ ...newTraining, focus_area: e.target.value })}
                  >
                    <option value="fitness">Fitness</option>
                    <option value="tactics">Tactics</option>
                    <option value="shooting">Shooting</option>
                    <option value="passing">Passing</option>
                    <option value="defense">Defense</option>
                    <option value="set_pieces">Set Pieces</option>
                  </select>
                </div>

                <div>
                  <Label>Invite Players ({newTraining.invited_players.length} selected)</Label>
                  <div className="max-h-48 overflow-y-auto border rounded-md p-2 mt-2 space-y-1">
                    {squad.filter(p => !p.is_injured).map((player) => (
                      <label
                        key={player.player_ID}
                        className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newTraining.invited_players.includes(player.player_ID)}
                          onChange={() => togglePlayerInTraining(player.player_ID)}
                          className="rounded"
                        />
                        <span>{player.name} {player.surname}</span>
                        <Badge variant="outline" className="ml-auto text-xs">
                          {player.position}
                        </Badge>
                      </label>
                    ))}
                  </div>
                </div>

                <Button type="submit" className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Training
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Training List */}
          <Card>
            <CardHeader>
              <CardTitle>Scheduled Trainings</CardTitle>
              <CardDescription>Upcoming training sessions</CardDescription>
            </CardHeader>
            <CardContent>
              {trainings.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No trainings scheduled</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {trainings.map((training) => (
                    <div
                      key={training.training_ID}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <Activity className="w-5 h-5 text-blue-600" />
                          <span className="font-semibold capitalize">{training.focus_area}</span>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(training.training_day, training.training_month, training.training_year)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {training.training_time}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={training.status === 'completed' ? 'default' : 'secondary'}>
                          {training.status}
                        </Badge>
                        {training.participants !== undefined && (
                          <p className="text-sm text-gray-500 mt-1">
                            {training.participants} participants
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lineup Tab */}
      {activeTab === 'lineup' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Upcoming Matches */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Matches</CardTitle>
              <CardDescription>Select a match to submit lineup</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingMatches.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Target className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No upcoming matches</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingMatches.map((match) => (
                    <div
                      key={match.match_ID}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedMatch?.match_ID === match.match_ID 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'hover:bg-gray-50'
                      }`}
                      onClick={() => {
                        setSelectedMatch(match);
                        setLineup([]);
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            {match.is_home ? (
                              <Badge variant="outline">Home</Badge>
                            ) : (
                              <Badge variant="secondary">Away</Badge>
                            )}
                            <span className="font-semibold">vs {match.opponent}</span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            {formatDate(match.match_day, match.match_month, match.match_year)} at {match.match_time}
                          </p>
                        </div>
                        {match.lineup_submitted ? (
                          <Badge className="bg-green-500">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Lineup Set
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="border-orange-500 text-orange-500">
                            Pending
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Lineup Selection */}
          <Card>
            <CardHeader>
              <CardTitle>
                {selectedMatch ? `Lineup vs ${selectedMatch.opponent}` : 'Select a Match'}
              </CardTitle>
              <CardDescription>
                {selectedMatch 
                  ? `Select exactly 6 players (${lineup.length}/6 selected)`
                  : 'Choose a match from the list to set lineup'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!selectedMatch ? (
                <div className="text-center py-12 text-gray-500">
                  <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Select a match to set the lineup</p>
                </div>
              ) : (
                <>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {squad.map((player) => {
                      const isUnavailable = player.is_injured || player.has_red_card;
                      const isSelected = lineup.includes(player.player_ID);
                      
                      return (
                        <div
                          key={player.player_ID}
                          className={`flex items-center justify-between p-3 border rounded-lg ${
                            isUnavailable 
                              ? 'bg-gray-100 opacity-50 cursor-not-allowed' 
                              : isSelected
                                ? 'border-green-500 bg-green-50'
                                : 'hover:bg-gray-50 cursor-pointer'
                          }`}
                          onClick={() => !isUnavailable && togglePlayerInLineup(player.player_ID)}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              isSelected ? 'bg-green-500 text-white' : 'bg-gray-200'
                            }`}>
                              {isSelected ? <CheckCircle className="w-5 h-5" /> : lineup.length + 1}
                            </div>
                            <div>
                              <p className="font-medium">{player.name} {player.surname}</p>
                              <Badge variant="outline" className="text-xs">{player.position}</Badge>
                            </div>
                          </div>
                          {isUnavailable && (
                            <Badge variant="destructive">
                              {player.is_injured ? 'Injured' : 'Suspended'}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <Button
                    className="w-full mt-4"
                    disabled={lineup.length !== 6}
                    onClick={handleSubmitLineup}
                  >
                    <Send className="w-4 h-4 mr-2" />
                    Submit Lineup ({lineup.length}/6)
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
