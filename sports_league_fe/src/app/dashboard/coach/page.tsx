'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Users, Calendar, ShoppingCart, LogOut, AlertCircle, CheckCircle, 
  DollarSign, Trophy, TrendingUp, UserPlus, UserMinus, Send, X
} from 'lucide-react';
import { coachApi } from '@/lib/api-helpers';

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
  home_lineup_submitted: boolean;
  away_lineup_submitted: boolean;
}

interface MarketPlayer {
  player_ID: string;
  player_name: string;
  position: string;
  age: number;
  market_value: number;
  asking_price: number;
  current_team_name: string;
  nationality: string;
}

interface Standing {
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  position: number;
}

export default function CoachDashboard() {
  const [squad, setSquad] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [marketPlayers, setMarketPlayers] = useState<MarketPlayer[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'squad' | 'matches' | 'market' | 'standings'>('overview');

  const [user, setUser] = useState<any>(null);
  const [teamBudget, setTeamBudget] = useState<number>(0);

  // Sell player modal
  const [sellModalPlayer, setSellModalPlayer] = useState<Player | null>(null);
  const [sellPrice, setSellPrice] = useState('');

  // Buy player modal
  const [buyModalPlayer, setBuyModalPlayer] = useState<MarketPlayer | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerWage, setOfferWage] = useState('');
  const [contractYears, setContractYears] = useState('2');

  useEffect(() => {
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      setUser(u);
      setTeamBudget(u.role_data?.budget || 0);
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
      setMarketPlayers(marketRes.listings || []);

      const standingsRes = await coachApi.getStandings();
      setStandings(standingsRes.standings || []);
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMatchForLineup = async (match: Match) => {
    setSelectedMatch(match);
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
      setSelectedMatch(null);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit lineup');
    }
  };

  const handleSellPlayer = () => {
    if (!sellModalPlayer || !sellPrice) return;
    setError('');
    setSuccess('');
    coachApi.listPlayer(sellModalPlayer.player_ID, parseInt(sellPrice))
      .then(() => {
        setSuccess(`${sellModalPlayer.user_name} listed for sale at $${sellPrice}`);
        setSellModalPlayer(null);
        setSellPrice('');
        loadData();
      })
      .catch((err: any) => {
        setError(err.response?.data?.error || 'Failed to list player');
      });
  };

  const handleUnlistPlayer = async (player: Player) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.unlistPlayer(player.player_ID);
      setSuccess(`${player.user_name} removed from market`);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to unlist player');
    }
  };

  const handleMakeOffer = () => {
    if (!buyModalPlayer || !offerPrice || !offerWage || !contractYears) return;
    setError('');
    setSuccess('');
    coachApi.makeOffer(
      buyModalPlayer.player_ID,
      parseFloat(offerPrice),
      parseFloat(offerWage),
      parseInt(contractYears)
    )
      .then(() => {
        setSuccess(`Offer sent for ${buyModalPlayer.player_name}`);
        setBuyModalPlayer(null);
        setOfferPrice('');
        setOfferWage('');
        setContractYears('2');
        loadData();
      })
      .catch((err: any) => {
        setError(err.response?.data?.error || 'Failed to make offer');
      });
  };

  const getPlayerAvailability = (player: Player) => {
    if (player.is_injured) {
      const recoveryDate = player.injury_recovery_day && player.injury_recovery_month && player.injury_recovery_year
        ? `${player.injury_recovery_day}/${player.injury_recovery_month}/${player.injury_recovery_year}`
        : 'Unknown';
      return { available: false, reason: `Injured (${player.injury_description || 'Unknown injury'}) - Recovery: ${recoveryDate}` };
    }
    if (player.is_suspended) {
      return { available: false, reason: 'Suspended' };
    }
    return { available: true, reason: '' };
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

  const upcomingMatches = matches.filter(m => m.status === 'scheduled' || m.status === 'lineup_pending').slice(0, 5);
  const myPosition = standings.findIndex(s => s.team_name === user?.role_data?.team_name) + 1;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Coach Dashboard</h1>
            {user?.role_data?.team_name && (
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                <span className="font-medium">{user.role_data.team_name}</span>
                <span className="flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />
                  Budget: ${teamBudget?.toLocaleString() || '0'}
                </span>
                {myPosition > 0 && (
                  <Badge variant="outline">League Position: {myPosition}</Badge>
                )}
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

        <div className="flex gap-2 mb-4 flex-wrap">
          <Button variant={activeTab === 'overview' ? 'default' : 'outline'} onClick={() => setActiveTab('overview')}>Overview</Button>
          <Button variant={activeTab === 'squad' ? 'default' : 'outline'} onClick={() => setActiveTab('squad')}>My Squad</Button>
          <Button variant={activeTab === 'matches' ? 'default' : 'outline'} onClick={() => setActiveTab('matches')}>Matches</Button>
          <Button variant={activeTab === 'market' ? 'default' : 'outline'} onClick={() => setActiveTab('market')}>Transfer Market</Button>
          <Button variant={activeTab === 'standings' ? 'default' : 'outline'} onClick={() => setActiveTab('standings')}>Standings</Button>
        </div>

        {activeTab === 'overview' && (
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
                    {upcomingMatches.map((match) => (
                      <div key={match.match_ID} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-medium">{match.home_team_name} vs {match.away_team_name}</span>
                          <Badge variant={match.status === 'lineup_pending' ? 'destructive' : 'secondary'}>
                            {match.status}
                          </Badge>
                        </div>
                        <div className="text-sm text-gray-500 mb-2">
                          {match.match_day}/{match.match_month}/{match.match_year}
                        </div>
                        {!match.home_lineup_submitted && match.is_home && (
                          <Button size="sm" onClick={() => handleSelectMatchForLineup(match)}>
                            Submit Lineup
                          </Button>
                        )}
                        {!match.away_lineup_submitted && !match.is_home && (
                          <Button size="sm" onClick={() => handleSelectMatchForLineup(match)}>
                            Submit Lineup
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500">No upcoming matches</p>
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
        )}

        {activeTab === 'squad' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  My Squad ({squad.length} players)
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Nationality</TableHead>
                    <TableHead>Market Value</TableHead>
                    <TableHead>Wage</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {squad.map((player) => {
                    const availability = getPlayerAvailability(player);
                    return (
                      <TableRow key={player.player_ID}>
                        <TableCell className="font-medium">{player.user_name}</TableCell>
                        <TableCell>{player.position}</TableCell>
                        <TableCell>{player.age}</TableCell>
                        <TableCell>{player.nationality}</TableCell>
                        <TableCell>${player.market_value?.toLocaleString() || 0}</TableCell>
                        <TableCell>${player.wage?.toLocaleString() || 0}/yr</TableCell>
                        <TableCell>
                          {!availability.available ? (
                            <Badge variant="destructive" title={availability.reason}>
                              {player.is_injured ? 'Injured' : 'Suspended'}
                            </Badge>
                          ) : (
                            <Badge variant="default">Available</Badge>
                          )}
                          {player.is_listed && (
                            <Badge variant="outline" className="ml-1">On Market</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {!player.is_listed ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSellModalPlayer(player);
                                  setSellPrice(player.market_value?.toString() || '');
                                }}
                              >
                                <DollarSign className="h-3 w-3 mr-1" />
                                Sell
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUnlistPlayer(player)}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Cancel
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Matches
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedMatch ? (
                <div>
                  <div className="mb-4 flex justify-between items-center">
                    <h3 className="text-lg font-bold">
                      Select Lineup: {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
                    </h3>
                    <Button variant="outline" onClick={() => setSelectedMatch(null)}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                  <div className="mb-4 p-3 bg-blue-50 rounded">
                    <p className="text-sm">Selected: {selectedLineup.length}/11 players</p>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Select</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {availablePlayers.map((player) => {
                        const availability = getPlayerAvailability(player);
                        const isSelected = selectedLineup.includes(player.player_ID);
                        return (
                          <TableRow key={player.player_ID}>
                            <TableCell>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => togglePlayerInLineup(player.player_ID)}
                                disabled={!availability.available}
                              />
                            </TableCell>
                            <TableCell>{player.user_name}</TableCell>
                            <TableCell>{player.position}</TableCell>
                            <TableCell>
                              {availability.available ? (
                                <Badge variant="default">Available</Badge>
                              ) : (
                                <Badge variant="destructive" title={availability.reason}>
                                  {availability.reason}
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <div className="mt-4">
                    <Button onClick={handleSubmitLineup} disabled={selectedLineup.length !== 11}>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Lineup ({selectedLineup.length}/11)
                    </Button>
                  </div>
                </div>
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
                        <TableCell>{match.match_day}/{match.match_month}/{match.match_year}</TableCell>
                        <TableCell className="font-medium">{match.home_team_name}</TableCell>
                        <TableCell className="font-medium">{match.away_team_name}</TableCell>
                        <TableCell>
                          <Badge variant={match.status === 'completed' ? 'default' : 'secondary'}>
                            {match.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {match.status === 'lineup_pending' && (
                            (!match.home_lineup_submitted && match.is_home) ||
                            (!match.away_lineup_submitted && !match.is_home)
                          ) && (
                            <Button size="sm" onClick={() => handleSelectMatchForLineup(match)}>
                              Submit Lineup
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
              <CardTitle className="flex items-center">
                <ShoppingCart className="h-5 w-5 mr-2" />
                Transfer Market ({marketPlayers.length} players available)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Nationality</TableHead>
                    <TableHead>Current Team</TableHead>
                    <TableHead>Market Value</TableHead>
                    <TableHead>Asking Price</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {marketPlayers.map((player) => (
                    <TableRow key={player.player_ID}>
                      <TableCell className="font-medium">{player.player_name}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>{player.age}</TableCell>
                      <TableCell>{player.nationality}</TableCell>
                      <TableCell>{player.current_team_name || 'Free Agent'}</TableCell>
                      <TableCell>${player.market_value?.toLocaleString() || 0}</TableCell>
                      <TableCell className="font-bold">${player.asking_price?.toLocaleString() || 0}</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          onClick={() => {
                            setBuyModalPlayer(player);
                            setOfferPrice(player.asking_price?.toString() || '');
                            setOfferWage('50000');
                          }}
                        >
                          <UserPlus className="h-3 w-3 mr-1" />
                          Make Offer
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {activeTab === 'standings' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trophy className="h-5 w-5 mr-2" />
                League Standings
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Pos</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-center">P</TableHead>
                    <TableHead className="text-center">W</TableHead>
                    <TableHead className="text-center">D</TableHead>
                    <TableHead className="text-center">L</TableHead>
                    <TableHead className="text-center">Pts</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {standings.map((team, idx) => (
                    <TableRow key={idx} className={team.team_name === user?.role_data?.team_name ? 'bg-blue-50 font-bold' : ''}>
                      <TableCell>{idx + 1}</TableCell>
                      <TableCell>{team.team_name}</TableCell>
                      <TableCell className="text-center">{team.played}</TableCell>
                      <TableCell className="text-center">{team.won}</TableCell>
                      <TableCell className="text-center">{team.drawn}</TableCell>
                      <TableCell className="text-center">{team.lost}</TableCell>
                      <TableCell className="text-center font-bold">{team.points}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* Sell Player Modal */}
        {sellModalPlayer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Sell Player: {sellModalPlayer.user_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Market Value: ${sellModalPlayer.market_value?.toLocaleString()}</Label>
                </div>
                <div>
                  <Label htmlFor="sellPrice">Asking Price ($)</Label>
                  <Input
                    id="sellPrice"
                    type="number"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="Enter price"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setSellModalPlayer(null)}>Cancel</Button>
                  <Button onClick={handleSellPlayer}>List for Sale</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Buy Player Modal */}
        {buyModalPlayer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Make Offer: {buyModalPlayer.player_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Asking Price: ${buyModalPlayer.asking_price?.toLocaleString()}</Label>
                </div>
                <div>
                  <Label htmlFor="offerPrice">Your Offer ($)</Label>
                  <Input
                    id="offerPrice"
                    type="number"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="Enter offer"
                  />
                </div>
                <div>
                  <Label htmlFor="offerWage">Annual Wage ($)</Label>
                  <Input
                    id="offerWage"
                    type="number"
                    value={offerWage}
                    onChange={(e) => setOfferWage(e.target.value)}
                    placeholder="Enter wage"
                  />
                </div>
                <div>
                  <Label htmlFor="contractYears">Contract Length (years)</Label>
                  <Input
                    id="contractYears"
                    type="number"
                    value={contractYears}
                    onChange={(e) => setContractYears(e.target.value)}
                    min="1"
                    max="5"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setBuyModalPlayer(null)}>Cancel</Button>
                  <Button onClick={handleMakeOffer}>Send Offer</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
