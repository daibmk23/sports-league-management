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
  ShoppingCart, AlertCircle, CheckCircle, UserPlus, X, Tag, Check, TrendingUp
} from 'lucide-react';
import { coachApi, adminApi } from '@/lib/api-helpers';

interface MarketPlayer {
  player_ID: string;
  listing_ID?: string;
  listed_by_team_ID?: string;
  player_name: string;
  position: string;
  age: number;
  market_value: number;
  asking_price: number;
  current_team_name: string;
  nationality: string;
  current_wage?: number;
  contract_end_day?: number;
  contract_end_month?: number;
  contract_end_year?: number;
}

export default function TransferMarketPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [modalError, setModalError] = useState('');

  // Market state
  const [marketPlayers, setMarketPlayers] = useState<MarketPlayer[]>([]);
  const [incomingOffers, setIncomingOffers] = useState<any[]>([]);
  const [outgoingOffers, setOutgoingOffers] = useState<any[]>([]);
  const [transferActivities, setTransferActivities] = useState<any[]>([]);
  const [activityCategory, setActivityCategory] = useState<'all' | 'bought' | 'sold'>('all');

  // Modal state
  const [buyModalPlayer, setBuyModalPlayer] = useState<MarketPlayer | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerWage, setOfferWage] = useState('');
  const [contractEndDate, setContractEndDate] = useState('');
  const [viewOfferPlayer, setViewOfferPlayer] = useState<any>(null);

  // System date
  const [systemDate, setSystemDate] = useState<any>(null);

  // Filter state
  const [filterPosition, setFilterPosition] = useState('');
  const [filterMinAge, setFilterMinAge] = useState('');
  const [filterMaxAge, setFilterMaxAge] = useState('');
  const [filterNationality, setFilterNationality] = useState('');
  const [filterContractExpiryYear, setFilterContractExpiryYear] = useState('');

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
      // Load dashboard to get team info
      const dashboardRes = await coachApi.getDashboard();
      if (dashboardRes.coach) {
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

      // Load market listings
      const marketRes = await coachApi.getMarket();
      setMarketPlayers(marketRes.listings || []);

      // Load incoming offers for listed players
      try {
        const offersRes = await coachApi.getIncomingOffers();
        setIncomingOffers(offersRes.offers || []);
      } catch (offersErr) {
        console.error('Failed to load incoming offers:', offersErr);
      }

      // Load outgoing offers
      try {
        const outgoingRes = await coachApi.getOutgoingOffers();
        setOutgoingOffers(outgoingRes.offers || []);
      } catch (outErr) {
        console.error('Failed to load outgoing offers:', outErr);
      }

      // Load transfer activities
      try {
        const activitiesRes = await coachApi.getMyActivities();
        setTransferActivities(activitiesRes.activities || []);
      } catch (actErr) {
        console.error('Failed to load transfer activities:', actErr);
      }

      // Load system date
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

  const handleUnlistPlayer = async (playerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.unlistPlayer(playerId);
      setSuccess(`Player removed from market`);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to unlist player');
    }
  };

  const handleMakeOffer = () => {
    if (!buyModalPlayer || !offerPrice || !offerWage || !contractEndDate) {
      setModalError('Please fill in all fields');
      return;
    }
    setModalError('');
    setError('');
    setSuccess('');

    // Parse the contract end date manually to avoid timezone issues
    const [endYear, endMonth, endDay] = contractEndDate.split('-').map(Number);

    coachApi.makeOfferWithDates(
      buyModalPlayer.player_ID,
      parseFloat(offerPrice),
      parseFloat(offerWage),
      endDay,
      endMonth,
      endYear,
      buyModalPlayer.listing_ID
    )
      .then(() => {
        setSuccess(`Offer sent for ${buyModalPlayer.player_name}`);
        setBuyModalPlayer(null);
        setOfferPrice('');
        setOfferWage('');
        setContractEndDate('');
        setModalError('');
        loadData();
      })
      .catch((err: any) => {
        setModalError(err.response?.data?.error || 'Failed to make offer');
      });
  };

  const handleAcceptIncomingOffer = async (offerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.respondToOffer(offerId, true);
      setSuccess('Offer accepted! Transfer completed.');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to accept offer');
    }
  };

  const handleRejectIncomingOffer = async (offerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.respondToOffer(offerId, false);
      setSuccess('Offer rejected.');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reject offer');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Transfer Market</h1>
          <p className="text-gray-600 mt-1">Buy and sell players</p>
        </div>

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

        <div className="space-y-6">
          {/* My Listed Players Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Tag className="h-5 w-5 mr-2" />
                My Listed Players ({marketPlayers.filter(p => p.listed_by_team_ID === user?.team_ID).length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {marketPlayers.filter(p => p.listed_by_team_ID === user?.team_ID).length > 0 ? (
                <div className="space-y-4">
                  {marketPlayers.filter(p => p.listed_by_team_ID === user?.team_ID).map((player) => {
                    const playerOffers = incomingOffers.filter(o => o.player_ID === player.player_ID);
                    return (
                      <div key={player.player_ID} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-bold">{player.player_name}</h4>
                            <p className="text-sm text-gray-600">{player.position} • Age: {player.age}</p>
                            <p className="text-sm text-gray-500">Asking Price: <span className="font-bold text-green-600">${player.asking_price?.toLocaleString()}</span></p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleUnlistPlayer(player.player_ID)}
                          >
                            <X className="h-3 w-3 mr-1" />
                            Cancel Listing
                          </Button>
                        </div>

                        {/* Incoming Offers for this player */}
                        {playerOffers.length > 0 ? (
                          <div className="mt-3 bg-blue-50 p-3 rounded">
                            <h5 className="font-semibold text-blue-800 mb-2">📩 Incoming Buy Offers ({playerOffers.length})</h5>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Offering Team</TableHead>
                                  <TableHead>Coach</TableHead>
                                  <TableHead>Offer Price</TableHead>
                                  <TableHead>Wage Offer</TableHead>
                                  <TableHead>Contract End</TableHead>
                                  <TableHead>Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {playerOffers.map((offer: any) => (
                                  <TableRow key={offer.offer_ID} className="bg-white">
                                    <TableCell className="font-medium">{offer.offering_team_name}</TableCell>
                                    <TableCell>{offer.buyer_coach_name}</TableCell>
                                    <TableCell className="font-bold text-green-600">${offer.offered_price?.toLocaleString()}</TableCell>
                                    <TableCell>${offer.offered_wage?.toLocaleString()}/yr</TableCell>
                                    <TableCell>{offer.contract_end_day}/{offer.contract_end_month}/{offer.contract_end_year}</TableCell>
                                    <TableCell>
                                      <div className="flex gap-2">
                                        <Button
                                          size="sm"
                                          onClick={() => handleAcceptIncomingOffer(offer.offer_ID)}
                                        >
                                          <Check className="h-3 w-3 mr-1" />
                                          Accept
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline"
                                          onClick={() => handleRejectIncomingOffer(offer.offer_ID)}
                                        >
                                          <X className="h-3 w-3 mr-1" />
                                          Reject
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 mt-2 italic">No incoming offers yet</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">You have no players listed for sale</p>
              )}
            </CardContent>
          </Card>

          {/* Available Players Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShoppingCart className="h-5 w-5 mr-2" />
                Available Players ({marketPlayers.filter(p => p.listed_by_team_ID !== user?.team_ID).length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Filter Controls */}
              <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-semibold mb-3 text-gray-700">Filters</h4>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div>
                    <Label htmlFor="filterPosition" className="text-xs">Position</Label>
                    <select
                      id="filterPosition"
                      value={filterPosition}
                      onChange={(e) => setFilterPosition(e.target.value)}
                      className="w-full h-9 px-3 py-1 text-sm border rounded-md bg-white"
                    >
                      <option value="">All Positions</option>
                      <option value="Midfielder">Midfielder</option>
                      <option value="Defender">Defender</option>
                      <option value="Forward">Forward</option>
                      <option value="Goalkeeper">Goalkeeper</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="filterMinAge" className="text-xs">Min Age</Label>
                    <Input
                      id="filterMinAge"
                      type="number"
                      value={filterMinAge}
                      onChange={(e) => setFilterMinAge(e.target.value)}
                      placeholder="18"
                      className="h-9"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filterMaxAge" className="text-xs">Max Age</Label>
                    <Input
                      id="filterMaxAge"
                      type="number"
                      value={filterMaxAge}
                      onChange={(e) => setFilterMaxAge(e.target.value)}
                      placeholder="40"
                      className="h-9"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filterNationality" className="text-xs">Nationality</Label>
                    <Input
                      id="filterNationality"
                      type="text"
                      value={filterNationality}
                      onChange={(e) => setFilterNationality(e.target.value)}
                      placeholder="e.g. USA"
                      className="h-9"
                    />
                  </div>
                  <div>
                    <Label htmlFor="filterContractExpiry" className="text-xs">Contract Expiry Year</Label>
                    <Input
                      id="filterContractExpiry"
                      type="number"
                      value={filterContractExpiryYear}
                      onChange={(e) => setFilterContractExpiryYear(e.target.value)}
                      placeholder="e.g. 2026"
                      className="h-9"
                    />
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setFilterPosition('');
                      setFilterMinAge('');
                      setFilterMaxAge('');
                      setFilterNationality('');
                      setFilterContractExpiryYear('');
                    }}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>

              {(() => {
                // Apply client-side filters
                const filteredPlayers = marketPlayers
                  .filter(p => p.listed_by_team_ID !== user?.team_ID)
                  .filter(p => !filterPosition || p.position === filterPosition)
                  .filter(p => !filterMinAge || (p.age && p.age >= parseInt(filterMinAge)))
                  .filter(p => !filterMaxAge || (p.age && p.age <= parseInt(filterMaxAge)))
                  .filter(p => !filterNationality || (p.nationality && p.nationality.toLowerCase().includes(filterNationality.toLowerCase())))
                  .filter(p => !filterContractExpiryYear || (p.contract_end_year && p.contract_end_year === parseInt(filterContractExpiryYear)));

                return filteredPlayers.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Player</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>Nationality</TableHead>
                        <TableHead>Current Team</TableHead>
                        <TableHead>Wage</TableHead>
                        <TableHead>Contract Expiry</TableHead>
                        <TableHead>Market Value</TableHead>
                        <TableHead>Asking Price</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPlayers.map((player) => (
                        <TableRow key={player.player_ID}>
                          <TableCell className="font-medium">{player.player_name}</TableCell>
                          <TableCell>{player.position}</TableCell>
                          <TableCell>{player.age}</TableCell>
                          <TableCell>{player.nationality}</TableCell>
                          <TableCell>{player.current_team_name || 'Free Agent'}</TableCell>
                          <TableCell>
                            {player.current_wage
                              ? `$${player.current_wage.toLocaleString()}/yr`
                              : <span className="text-gray-400">N/A</span>}
                          </TableCell>
                          <TableCell>
                            {player.contract_end_year
                              ? `${player.contract_end_month}/${player.contract_end_year}`
                              : <span className="text-gray-400">Free Agent</span>}
                          </TableCell>
                          <TableCell>${player.market_value?.toLocaleString() || 0}</TableCell>
                          <TableCell className="font-bold">${player.asking_price?.toLocaleString() || 0}</TableCell>
                          <TableCell>
                            {(() => {
                              const existingOffer = outgoingOffers.find(o => o.player_ID === player.player_ID);
                              if (existingOffer) {
                                return (
                                  <div className="flex flex-col gap-1">
                                    <Button
                                      size="sm"
                                      className="bg-green-600 hover:bg-green-700"
                                      onClick={() => setViewOfferPlayer({ ...player, offer: existingOffer })}
                                    >
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Offer Made
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setBuyModalPlayer(player);
                                        setOfferPrice(player.asking_price?.toString() || '');
                                        setOfferWage('50000');
                                        const futureDate = new Date();
                                        futureDate.setFullYear(futureDate.getFullYear() + 2);
                                        setContractEndDate(futureDate.toISOString().split('T')[0]);
                                      }}
                                    >
                                      <UserPlus className="h-3 w-3 mr-1" />
                                      New Offer
                                    </Button>
                                  </div>
                                );
                              }
                              return (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setBuyModalPlayer(player);
                                    setOfferPrice(player.asking_price?.toString() || '');
                                    setOfferWage('50000');
                                    const futureDate = new Date();
                                    futureDate.setFullYear(futureDate.getFullYear() + 2);
                                    setContractEndDate(futureDate.toISOString().split('T')[0]);
                                  }}
                                >
                                  <UserPlus className="h-3 w-3 mr-1" />
                                  Make Offer
                                </Button>
                              );
                            })()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center text-gray-500 py-4">No players match your filters</p>
                );
              })()}
            </CardContent>
          </Card>

          {/* My Activities Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2" />
                  My Activities ({transferActivities.length})
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={activityCategory === 'all' ? 'default' : 'outline'}
                    onClick={() => setActivityCategory('all')}
                  >
                    All
                  </Button>
                  <Button
                    size="sm"
                    variant={activityCategory === 'bought' ? 'default' : 'outline'}
                    onClick={() => setActivityCategory('bought')}
                  >
                    Bought
                  </Button>
                  <Button
                    size="sm"
                    variant={activityCategory === 'sold' ? 'default' : 'outline'}
                    onClick={() => setActivityCategory('sold')}
                  >
                    Sold
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {transferActivities.filter(a => {
                if (activityCategory === 'all') return true;
                if (activityCategory === 'bought') return ['offer_accepted', 'offer_rejected', 'offer_cancelled', 'listing_cancelled'].includes(a.activity_type);
                if (activityCategory === 'sold') return a.activity_type === 'player_sold';
                return true;
              }).length > 0 ? (
                <div className="space-y-3">
                  {transferActivities
                    .filter(a => {
                      if (activityCategory === 'all') return true;
                      if (activityCategory === 'bought') return ['offer_accepted', 'offer_rejected', 'offer_cancelled', 'listing_cancelled'].includes(a.activity_type);
                      if (activityCategory === 'sold') return a.activity_type === 'player_sold';
                      return true;
                    })
                    .map((activity: any) => (
                      <div
                        key={activity.activity_ID}
                        className={`p-3 rounded-lg border ${activity.is_read ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'}`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm">{activity.message}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              {activity.activity_day}/{activity.activity_month}/{activity.activity_year}
                            </p>
                          </div>
                          <Badge variant={
                            activity.activity_type === 'offer_accepted' ? 'default' :
                              activity.activity_type === 'player_sold' ? 'secondary' :
                                'destructive'
                          }>
                            {activity.activity_type === 'offer_accepted' ? '✅ Bought' :
                              activity.activity_type === 'player_sold' ? '💰 Sold' :
                                activity.activity_type === 'offer_rejected' ? '❌ Rejected' :
                                  activity.activity_type === 'offer_cancelled' ? '🚫 Cancelled' :
                                    '📴 Listing Cancelled'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-4">No transfer activities yet</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Buy Player Modal */}
        {buyModalPlayer && (
          <div className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-50">
            <Card className="w-full max-w-lg">
              <CardHeader>
                <CardTitle>Make Offer: {buyModalPlayer.player_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {modalError && (
                  <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
                    <span className="block sm:inline">{modalError}</span>
                  </div>
                )}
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
                  <Label htmlFor="contractEndDate">Contract End Date</Label>
                  <Input
                    id="contractEndDate"
                    type="date"
                    value={contractEndDate}
                    onChange={(e) => setContractEndDate(e.target.value)}
                    min={systemDate ? `${systemDate.year}-${String(systemDate.month).padStart(2, '0')}-${String(systemDate.day).padStart(2, '0')}` : ''}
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

        {/* View Offer Details Modal */}
        {viewOfferPlayer && (
          <div className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-50">
            <Card className="w-full max-w-lg mx-4">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                  Your Offer Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-bold text-lg">{viewOfferPlayer.player_name}</h4>
                    <p className="text-sm text-gray-600">{viewOfferPlayer.position} • Age: {viewOfferPlayer.age}</p>
                    <p className="text-sm text-gray-500">{viewOfferPlayer.current_team_name || 'Free Agent'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-500 text-xs">Your Offer Price</Label>
                      <p className="font-bold text-green-600">${viewOfferPlayer.offer?.offered_price?.toLocaleString()}</p>
                    </div>
                    <div>
                      <Label className="text-gray-500 text-xs">Wage Offer</Label>
                      <p className="font-bold">${viewOfferPlayer.offer?.offered_wage?.toLocaleString()}/yr</p>
                    </div>
                    <div>
                      <Label className="text-gray-500 text-xs">Contract Until</Label>
                      <p className="font-bold">
                        {viewOfferPlayer.offer?.contract_end_day}/{viewOfferPlayer.offer?.contract_end_month}/{viewOfferPlayer.offer?.contract_end_year}
                      </p>
                    </div>
                    <div>
                      <Label className="text-gray-500 text-xs">Status</Label>
                      <Badge className="bg-yellow-500">Pending</Badge>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-4 border-t">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={async () => {
                        try {
                          await coachApi.cancelOffer(viewOfferPlayer.offer?.offer_ID);
                          setSuccess('Offer cancelled');
                          setViewOfferPlayer(null);
                          loadData();
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to cancel offer');
                        }
                      }}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Cancel Offer
                    </Button>
                    <Button variant="outline" onClick={() => setViewOfferPlayer(null)}>
                      Close
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
