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
import {
  Users, Calendar, ShoppingCart, LogOut, AlertCircle, CheckCircle, DollarSign
} from 'lucide-react';
import { coachApi } from '@/lib/api-helpers';

interface Player {
  player_ID: string;
  user_name: string;
  position: string;
  jersey_number: number;
  nationality: string;
  age: number;
  market_value: string;
  is_injured: number;
  is_suspended: number;
  is_listed: number;
}

interface Match {
  match_ID: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  status: string;
  is_home: boolean;
  home_lineup_submitted: number;
  away_lineup_submitted: number;
}

interface MarketPlayer {
  player_ID: string;
  user_name: string;
  position: string;
  age: number;
  market_value: string;
  asking_price: string;
  current_team: string;
}

export default function CoachDashboard() {
  const [squad, setSquad] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [marketPlayers, setMarketPlayers] = useState<MarketPlayer[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'squad' | 'matches' | 'market' | 'lineup'>('squad');

  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const squadRes = await coachApi.getSquad();
      setSquad(squadRes.squad || []);

      const matchesRes = await coachApi.getMatches();
      setMatches(matchesRes.matches || []);

      const marketRes = await coachApi.getMarket();
      setMarketPlayers(marketRes.players || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMatchForLineup = async (match: Match) => {
    setSelectedMatch(match);
    setActiveTab('lineup');
    setSelectedLineup([]);
    try {
      const res = await coachApi.getAvailablePlayers(match.match_ID);
      setAvailablePlayers(res.players || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load available players');
    }
  };

  const togglePlayerInLineup = (playerId: string) => {
    if (selectedLineup.includes(playerId)) {
      setSelectedLineup(selectedLineup.filter(id => id !== playerId));
    } else if (selectedLineup.length < 11) {
      setSelectedLineup([...selectedLineup, playerId]);
    }
  };

  const handleSubmitLineup = async () => {
    if (!selectedMatch) return;
    if (selectedLineup.length !== 11) {
      setError('You must select exactly 11 players');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.submitLineup(selectedMatch.match_ID, selectedLineup);
      setSuccess('Lineup submitted successfully!');
      setActiveTab('matches');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit lineup');
    }
  };

  const handleListPlayer = async (playerId: string) => {
    const price = prompt('Enter asking price:');
    if (!price) return;
    setError('');
    setSuccess('');
    try {
      await coachApi.listPlayer(playerId, parseInt(price));
      setSuccess('Player listed on market');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to list player');
    }
  };

  const handleUnlistPlayer = async (playerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.unlistPlayer(playerId);
      setSuccess('Player removed from market');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to unlist player');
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
            <h1 className="text-2xl font-bold text-gray-900">Coach Dashboard</h1>
            {user?.role_data?.team_name && (
              <p className="text-sm text-gray-500">{user.role_data.team_name}</p>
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
            variant={activeTab === 'squad' ? 'default' : 'outline'}
            onClick={() => setActiveTab('squad')}
          >
            <Users className="h-4 w-4 mr-2" />
            Squad
          </Button>
          <Button
            variant={activeTab === 'matches' ? 'default' : 'outline'}
            onClick={() => setActiveTab('matches')}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Matches
          </Button>
          <Button
            variant={activeTab === 'market' ? 'default' : 'outline'}
            onClick={() => setActiveTab('market')}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Market
          </Button>
        </div>

        {activeTab === 'squad' && (
          <Card>
            <CardHeader>
              <CardTitle>Squad ({squad.length} players)</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {squad.map((player) => (
                    <TableRow key={player.player_ID}>
                      <TableCell>{player.jersey_number}</TableCell>
                      <TableCell className="font-medium">{player.user_name}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>{player.age}</TableCell>
                      <TableCell>€{parseInt(player.market_value).toLocaleString()}</TableCell>
                      <TableCell>
                        {player.is_injured ? (
                          <Badge variant="destructive">Injured</Badge>
                        ) : player.is_suspended ? (
                          <Badge variant="destructive">Suspended</Badge>
                        ) : player.is_listed ? (
                          <Badge variant="secondary">Listed</Badge>
                        ) : (
                          <Badge variant="default">Available</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {player.is_listed ? (
                          <Button size="sm" variant="outline" onClick={() => handleUnlistPlayer(player.player_ID)}>
                            Unlist
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" onClick={() => handleListPlayer(player.player_ID)}>
                            List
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

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Matches</CardTitle>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <p className="text-gray-500">No upcoming matches</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Home</TableHead>
                      <TableHead>Away</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.map((match) => (
                      <TableRow key={match.match_ID}>
                        <TableCell>
                          {match.match_day}/{match.match_month}/{match.match_year}
                        </TableCell>
                        <TableCell className={match.is_home ? 'font-bold' : ''}>
                          {match.home_team_name}
                        </TableCell>
                        <TableCell className={!match.is_home ? 'font-bold' : ''}>
                          {match.away_team_name}
                        </TableCell>
                        <TableCell>
                          <Badge variant={match.status === 'scheduled' ? 'secondary' : 'default'}>
                            {match.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {match.status === 'scheduled' && (
                            <Button 
                              size="sm" 
                              onClick={() => handleSelectMatchForLineup(match)}
                            >
                              Set Lineup
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'market' && (
          <Card>
            <CardHeader>
              <CardTitle>Transfer Market</CardTitle>
            </CardHeader>
            <CardContent>
              {marketPlayers.length === 0 ? (
                <p className="text-gray-500">No players available on market</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Current Team</TableHead>
                      <TableHead>Asking Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {marketPlayers.map((player) => (
                      <TableRow key={player.player_ID}>
                        <TableCell className="font-medium">{player.user_name}</TableCell>
                        <TableCell>{player.position}</TableCell>
                        <TableCell>{player.age}</TableCell>
                        <TableCell>{player.current_team || 'Free Agent'}</TableCell>
                        <TableCell>€{parseInt(player.asking_price || player.market_value).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'lineup' && selectedMatch && (
          <Card>
            <CardHeader>
              <CardTitle>
                Set Lineup: {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-gray-600">
                Select 11 players for the match ({selectedLineup.length}/11 selected)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                {availablePlayers.map((player) => (
                  <div
                    key={player.player_ID}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedLineup.includes(player.player_ID)
                        ? 'bg-blue-100 border-blue-500'
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => togglePlayerInLineup(player.player_ID)}
                  >
                    <div className="font-medium">{player.user_name}</div>
                    <div className="text-sm text-gray-500">
                      #{player.jersey_number} - {player.position}
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSubmitLineup} disabled={selectedLineup.length !== 11}>
                  Submit Lineup
                </Button>
                <Button variant="outline" onClick={() => setActiveTab('matches')}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
