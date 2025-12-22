'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertCircle, Send } from 'lucide-react';
import { coachApi } from '@/lib/api-helpers';

interface InjuredPlayer {
  player_ID: string;
  name: string;
  position: string;
  injury_type?: string;
  injury_description?: string;
  severity?: string;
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
}

interface ClearanceRequest {
  request_ID: string;
  player_name: string;
  player_position: string;
  injury_type?: string;
  severity?: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  reason?: string;
  response_notes?: string;
  status: 'pending' | 'approved' | 'rejected' | 'auto_denied';
}

interface SquadPlayer {
  player_ID: string;
  user_name: string;
  position: string;
  is_injured: boolean;
  injury_description?: string;
  injury_recovery_day?: number;
  injury_recovery_month?: number;
  injury_recovery_year?: number;
}

export default function InjuryClearancePage() {
  const [injuredPlayersForClearance, setInjuredPlayersForClearance] = useState<InjuredPlayer[]>([]);
  const [matchesForClearance, setMatchesForClearance] = useState<Match[]>([]);
  const [myClearanceRequests, setMyClearanceRequests] = useState<ClearanceRequest[]>([]);
  const [clearancePlayerId, setClearancePlayerId] = useState('');
  const [clearanceMatchId, setClearanceMatchId] = useState('');
  const [clearanceReason, setClearanceReason] = useState('');
  const [squad, setSquad] = useState<SquadPlayer[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadClearanceData();
    loadSquad();
  }, []);

  const loadClearanceData = async () => {
    try {
      const [injuredRes, matchesRes, requestsRes] = await Promise.all([
        coachApi.getInjuredPlayersForClearance(),
        coachApi.getMatchesForClearance(),
        coachApi.getMyClearanceRequests(),
      ]);
      setInjuredPlayersForClearance(injuredRes.players || []);
      setMatchesForClearance(matchesRes.matches || []);
      setMyClearanceRequests(requestsRes.requests || []);
    } catch (err) {
      console.error('Failed to load clearance data:', err);
      setError('Failed to load clearance data');
    } finally {
      setLoading(false);
    }
  };

  const loadSquad = async () => {
    try {
      const response = await coachApi.getSquad();
      setSquad(response.squad || []);
    } catch (err) {
      console.error('Failed to load squad:', err);
    }
  };

  const handleRequestClearance = async () => {
    if (!clearancePlayerId || !clearanceMatchId) {
      setError('Please select a player and a match');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.requestClearance(clearancePlayerId, clearanceMatchId, clearanceReason);
      setSuccess('Clearance request submitted successfully');
      setClearancePlayerId('');
      setClearanceMatchId('');
      setClearanceReason('');
      await loadClearanceData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit clearance request');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">Loading clearance data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Injury Clearance Requests</h1>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      {/* Request Clearance Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-orange-500" />
            Request Clearance for Injured Player
          </CardTitle>
        </CardHeader>
        <CardContent>
          {injuredPlayersForClearance.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No injured players in your squad/No further requests can be sent</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Select Injured Player</Label>
                <select
                  className="w-full p-2 border rounded-md mt-1"
                  value={clearancePlayerId}
                  onChange={(e) => setClearancePlayerId(e.target.value)}
                >
                  <option value="">Select player...</option>
                  {injuredPlayersForClearance.map((player) => (
                    <option key={player.player_ID} value={player.player_ID}>
                      {player.name} ({player.position}) - {player.injury_type || player.injury_description || 'Injured'}
                      {player.injury_recovery_day && ` (recovers ${player.injury_recovery_day}/${player.injury_recovery_month}/${player.injury_recovery_year})`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Select Match</Label>
                <select
                  className="w-full p-2 border rounded-md mt-1"
                  value={clearanceMatchId}
                  onChange={(e) => setClearanceMatchId(e.target.value)}
                >
                  <option value="">Select match...</option>
                  {matchesForClearance.map((match) => (
                    <option key={match.match_ID} value={match.match_ID}>
                      {match.home_team_name} vs {match.away_team_name} ({match.match_day}/{match.match_month}/{match.match_year})
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <Label>Reason (optional)</Label>
                <Input
                  value={clearanceReason}
                  onChange={(e) => setClearanceReason(e.target.value)}
                  placeholder="Why do you need this player cleared for this match?"
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2">
                <Button onClick={handleRequestClearance} className="w-full">
                  <Send className="h-4 w-4 mr-2" />
                  Submit Clearance Request
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* My Clearance Requests */}
      <Card>
        <CardHeader>
          <CardTitle>My Clearance Requests</CardTitle>
        </CardHeader>
        <CardContent>
          {myClearanceRequests.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No clearance requests submitted</p>
          ) : (
            <div className="space-y-3">
              {myClearanceRequests.map((req) => (
                <div
                  key={req.request_ID}
                  className={`p-4 border rounded-lg ${
                    req.status === 'pending' ? 'border-yellow-200 bg-yellow-50' :
                    req.status === 'approved' ? 'border-green-200 bg-green-50' :
                    'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold">{req.player_name}</h4>
                      <p className="text-sm text-gray-600">
                        {req.player_position} • {req.injury_type || 'Injured'}
                        {req.severity && <Badge variant="outline" className="ml-2">{req.severity}</Badge>}
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        Match: {req.home_team_name} vs {req.away_team_name} ({req.match_day}/{req.match_month}/{req.match_year})
                      </p>
                      {req.reason && (
                        <p className="text-sm text-gray-600 mt-1 italic">&ldquo;{req.reason}&rdquo;</p>
                      )}
                      {req.response_notes && (
                        <p className="text-sm mt-2 text-gray-700">
                          <strong>Medical Response:</strong> {req.response_notes}
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        req.status === 'pending' ? 'secondary' :
                        req.status === 'approved' ? 'default' :
                        'destructive'
                      }
                    >
                      {req.status === 'auto_denied' ? 'Expired' : req.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Injured Players Overview */}
      <Card>
        <CardHeader>
          <CardTitle>Injured Players</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {squad.filter(p => p.is_injured).map((player) => (
              <div key={player.player_ID} className="p-4 border border-red-200 bg-red-50 rounded-lg">
                <h4 className="font-semibold">{player.user_name}</h4>
                <p className="text-sm text-gray-600">{player.position}</p>
                <p className="text-sm text-red-600 mt-1">
                  {player.injury_description || 'Injured'}
                </p>
                {player.injury_recovery_day && (
                  <p className="text-xs text-gray-500 mt-1">
                    Expected recovery: {player.injury_recovery_day}/{player.injury_recovery_month}/{player.injury_recovery_year}
                  </p>
                )}
              </div>
            ))}
            {squad.filter(p => p.is_injured).length === 0 && (
              <p className="text-gray-500 col-span-full text-center py-4">No injured players - all healthy!</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
