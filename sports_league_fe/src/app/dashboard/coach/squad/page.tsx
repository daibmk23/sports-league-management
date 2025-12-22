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
import { Users, AlertCircle, DollarSign, X } from 'lucide-react';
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
  match_week?: number;
  end_day?: number;
  end_month?: number;
  end_year?: number;
  suspended_until_match?: string;
}

export default function CoachSquadPage() {
  const [squad, setSquad] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [transferWindowStatus, setTransferWindowStatus] = useState<any>(null);
  const [sellModalPlayer, setSellModalPlayer] = useState<Player | null>(null);
  const [sellPrice, setSellPrice] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const squadRes = await coachApi.getSquad();
      setSquad(squadRes.squad || []);

      try {
        const transferRes = await coachApi.getTransferWindowStatus();
        setTransferWindowStatus(transferRes);
      } catch (transferErr) {
        console.error('Failed to load transfer window status:', transferErr);
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const getPlayerAvailability = (player: Player) => {
    if (player.is_injured) {
      const recoveryDate = player.injury_recovery_day && player.injury_recovery_month && player.injury_recovery_year
        ? `${player.injury_recovery_day}/${player.injury_recovery_month}/${player.injury_recovery_year}`
        : 'Unknown';
      return { available: false, reason: `Injured (${player.injury_description || 'Unknown injury'}) - Recovery: ${recoveryDate}` };
    }
    if (player.is_suspended) {
      const matchDate = player.suspended_until_match || 'next match';
      return { available: false, reason: `Suspended (Red Card) - Cannot play in match on ${matchDate}` };
    }
    return { available: true, reason: '' };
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
          <span className="text-green-700">{success}</span>
        </div>
      )}

      {/* Transfer Window Banner */}
      {transferWindowStatus && !transferWindowStatus.is_open && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-yellow-600" />
          <div>
            <p className="font-semibold text-yellow-800">Transfer Window Closed</p>
            <p className="text-sm text-yellow-700">
              Match season is in progress. You cannot sell team players until the season ends.
              Free agents and players from other leagues in transfer season are still available in the Market tab.
            </p>
          </div>
        </div>
      )}

      {/* Available Players */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="flex items-center text-green-600">
              <Users className="h-5 w-5 mr-2" />
              Available Players ({squad.filter(p => getPlayerAvailability(p).available).length})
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
                <TableHead>Contract End</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {squad.filter(p => getPlayerAvailability(p).available).map((player) => (
                <TableRow key={player.player_ID}>
                  <TableCell className="font-medium">{player.user_name}</TableCell>
                  <TableCell>{player.position}</TableCell>
                  <TableCell>{player.age}</TableCell>
                  <TableCell>{player.nationality}</TableCell>
                  <TableCell>${player.market_value?.toLocaleString() || 0}</TableCell>
                  <TableCell>${player.wage?.toLocaleString() || 0}/yr</TableCell>
                  <TableCell>{player.end_day}/{player.end_month}/{player.end_year}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {!player.is_listed ? (
                        transferWindowStatus?.can_sell_team_players !== false ? (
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
                          <Badge variant="secondary" className="text-gray-500">
                            Season Active
                          </Badge>
                        )
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUnlistPlayer(player.player_ID)}
                        >
                          <X className="h-3 w-3 mr-1" />
                          Cancel
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Unavailable Players */}
      {squad.filter(p => !getPlayerAvailability(p).available).length > 0 && (
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center text-red-600">
                <AlertCircle className="h-5 w-5 mr-2" />
                Unavailable Players ({squad.filter(p => !getPlayerAvailability(p).available).length})
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Position</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Contract End</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {squad.filter(p => !getPlayerAvailability(p).available).map((player) => {
                  const availability = getPlayerAvailability(player);
                  return (
                    <TableRow key={player.player_ID} className="bg-red-50">
                      <TableCell className="font-medium">{player.user_name}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>
                        <Badge variant="destructive">
                          {player.is_injured ? 'Injured' : player.is_suspended ? 'Suspended' : 'Unavailable'}
                        </Badge>
                      </TableCell>
                      <TableCell>{player.end_day}/{player.end_month}/{player.end_year}</TableCell>
                      <TableCell className="text-sm text-red-600">
                        {availability.reason}
                      </TableCell>
                    </TableRow>
                  );
                })}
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
              <CardTitle>List Player for Sale</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="font-medium">{sellModalPlayer.user_name}</p>
                <p className="text-sm text-gray-500">{sellModalPlayer.position} • {sellModalPlayer.age} years</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Asking Price ($)</label>
                <input
                  type="number"
                  className="w-full border rounded px-3 py-2"
                  value={sellPrice}
                  onChange={(e) => setSellPrice(e.target.value)}
                  placeholder="Enter asking price"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSellPlayer} disabled={!sellPrice}>
                  List for Sale
                </Button>
                <Button variant="outline" onClick={() => {
                  setSellModalPlayer(null);
                  setSellPrice('');
                }}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
