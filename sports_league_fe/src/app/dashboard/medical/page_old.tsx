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
  Heart, Users, ClipboardCheck, LogOut, AlertCircle, CheckCircle, Plus
} from 'lucide-react';
import { medicalApi } from '@/lib/api-helpers';

interface Player {
  player_ID: string;
  user_name: string;
  position: string;
  jersey_number: number;
  is_injured: number;
  injury_description: string | null;
  injury_recovery_day: number | null;
  injury_recovery_month: number | null;
  injury_recovery_year: number | null;
}

interface Injury {
  injury_ID: string;
  player_ID: string;
  player_name: string;
  injury_description: string;
  start_day: number;
  start_month: number;
  start_year: number;
  expected_recovery_day: number;
  expected_recovery_month: number;
  expected_recovery_year: number;
  is_cleared: number;
}

interface Approval {
  approval_ID: string;
  player_ID: string;
  player_name: string;
  match_ID: string;
  match_description: string;
  status: string;
  coach_name: string;
}

interface MedicalInfo {
  medical_ID: string;
  user_name: string;
  specialization: string;
  team_name: string;
}

export default function MedicalDashboard() {
  const [medicalInfo, setMedicalInfo] = useState<MedicalInfo | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'players' | 'injuries' | 'approvals'>('overview');

  // Report injury form
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [injuryType, setInjuryType] = useState('');
  const [recoveryDays, setRecoveryDays] = useState('');
  const [injuryDescription, setInjuryDescription] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const dashRes = await medicalApi.getDashboard();
      setMedicalInfo(dashRes.medical_staff || null);

      const playersRes = await medicalApi.getPlayers();
      setPlayers(playersRes.players || []);

      const injuriesRes = await medicalApi.getInjuries();
      setInjuries(injuriesRes.injuries || []);

      const approvalsRes = await medicalApi.getPendingApprovals();
      setApprovals(approvalsRes.approvals || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleReportInjury = async () => {
    if (!selectedPlayerId || !injuryType || !recoveryDays) {
      setError('Please fill in all required fields');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await medicalApi.reportInjury({
        player_ID: selectedPlayerId,
        injury_description: injuryType,
        recovery_days: parseInt(recoveryDays),
      });
      setSuccess('Injury reported successfully');
      loadData();
      // Clear form
      setSelectedPlayerId('');
      setInjuryType('');
      setRecoveryDays('');
      setInjuryDescription('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to report injury');
    }
  };

  const handleClearInjury = async (playerId: string) => {
    if (!confirm('Are you sure you want to clear this player\'s injury?')) return;
    setError('');
    setSuccess('');
    try {
      await medicalApi.clearInjury(playerId);
      setSuccess('Player cleared for play');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to clear injury');
    }
  };

  const handleRespondToApproval = async (approvalId: string, approved: boolean) => {
    setError('');
    setSuccess('');
    try {
      await medicalApi.respondToApproval(approvalId, approved);
      setSuccess(approved ? 'Player approved for match' : 'Player not approved for match');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to respond to approval');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('sport_league_user');
    window.location.href = '/login';
  };

  const injuredPlayers = players.filter(p => p.is_injured);
  const healthyPlayers = players.filter(p => !p.is_injured);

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
            <h1 className="text-2xl font-bold text-gray-900">Medical Staff Dashboard</h1>
            {medicalInfo && (
              <p className="text-sm text-gray-500">
                {medicalInfo.user_name} - {medicalInfo.team_name}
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
            <Heart className="h-4 w-4 mr-2" />
            Overview
          </Button>
          <Button
            variant={activeTab === 'players' ? 'default' : 'outline'}
            onClick={() => setActiveTab('players')}
          >
            <Users className="h-4 w-4 mr-2" />
            Players
          </Button>
          <Button
            variant={activeTab === 'injuries' ? 'default' : 'outline'}
            onClick={() => setActiveTab('injuries')}
          >
            <Plus className="h-4 w-4 mr-2" />
            Report Injury
          </Button>
          <Button
            variant={activeTab === 'approvals' ? 'default' : 'outline'}
            onClick={() => setActiveTab('approvals')}
          >
            <ClipboardCheck className="h-4 w-4 mr-2" />
            Approvals
            {approvals.filter(a => a.status === 'pending').length > 0 && (
              <Badge className="ml-2" variant="destructive">
                {approvals.filter(a => a.status === 'pending').length}
              </Badge>
            )}
          </Button>
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Team Health</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Players</span>
                    <span className="font-bold">{players.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Healthy</span>
                    <span className="font-bold text-green-600">{healthyPlayers.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Injured</span>
                    <span className="font-bold text-red-600">{injuredPlayers.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Injured Players</CardTitle>
              </CardHeader>
              <CardContent>
                {injuredPlayers.length === 0 ? (
                  <p className="text-green-600">All players are healthy!</p>
                ) : (
                  <div className="space-y-2">
                    {injuredPlayers.slice(0, 5).map((player) => (
                      <div key={player.player_ID} className="flex justify-between items-center">
                        <span>{player.user_name}</span>
                        <Badge variant="destructive">{player.injury_description}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pending Approvals</CardTitle>
              </CardHeader>
              <CardContent>
                {approvals.filter(a => a.status === 'pending').length === 0 ? (
                  <p className="text-gray-500">No pending approvals</p>
                ) : (
                  <div className="space-y-2">
                    {approvals.filter(a => a.status === 'pending').map((approval) => (
                      <div key={approval.approval_ID} className="p-2 border rounded">
                        <div className="font-medium">{approval.player_name}</div>
                        <div className="text-sm text-gray-500">{approval.match_description}</div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'players' && (
          <Card>
            <CardHeader>
              <CardTitle>Team Players</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Injury</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {players.map((player) => (
                    <TableRow key={player.player_ID}>
                      <TableCell>{player.jersey_number}</TableCell>
                      <TableCell className="font-medium">{player.user_name}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>
                        {player.is_injured ? (
                          <Badge variant="destructive">Injured</Badge>
                        ) : (
                          <Badge variant="default">Healthy</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {player.injury_description || '-'}
                      </TableCell>
                      <TableCell>
                        {player.is_injured && (
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleClearInjury(player.player_ID)}
                          >
                            Clear Injury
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

        {activeTab === 'injuries' && (
          <Card>
            <CardHeader>
              <CardTitle>Report New Injury</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Player</Label>
                <select 
                  className="w-full border rounded px-3 py-2 mt-1"
                  value={selectedPlayerId}
                  onChange={(e) => setSelectedPlayerId(e.target.value)}
                >
                  <option value="">Select player...</option>
                  {healthyPlayers.map((player) => (
                    <option key={player.player_ID} value={player.player_ID}>
                      #{player.jersey_number} {player.user_name} - {player.position}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Injury Type</Label>
                <select 
                  className="w-full border rounded px-3 py-2 mt-1"
                  value={injuryType}
                  onChange={(e) => setInjuryType(e.target.value)}
                >
                  <option value="">Select injury type...</option>
                  <option value="hamstring">Hamstring</option>
                  <option value="knee">Knee</option>
                  <option value="ankle">Ankle</option>
                  <option value="muscle_strain">Muscle Strain</option>
                  <option value="concussion">Concussion</option>
                  <option value="back">Back</option>
                  <option value="groin">Groin</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <Label>Expected Recovery (days)</Label>
                <Input 
                  type="number" 
                  value={recoveryDays}
                  onChange={(e) => setRecoveryDays(e.target.value)}
                  placeholder="e.g., 14"
                />
              </div>
              <div>
                <Label>Description (optional)</Label>
                <Input 
                  value={injuryDescription}
                  onChange={(e) => setInjuryDescription(e.target.value)}
                  placeholder="Additional details..."
                />
              </div>
              <Button onClick={handleReportInjury} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Report Injury
              </Button>
            </CardContent>
          </Card>
        )}

        {activeTab === 'approvals' && (
          <Card>
            <CardHeader>
              <CardTitle>Medical Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              {approvals.length === 0 ? (
                <p className="text-gray-500">No approval requests</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Match</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvals.map((approval) => (
                      <TableRow key={approval.approval_ID}>
                        <TableCell className="font-medium">{approval.player_name}</TableCell>
                        <TableCell>{approval.match_description}</TableCell>
                        <TableCell>{approval.coach_name}</TableCell>
                        <TableCell>
                          <Badge variant={
                            approval.status === 'approved' ? 'default' :
                            approval.status === 'rejected' ? 'destructive' :
                            'secondary'
                          }>
                            {approval.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {approval.status === 'pending' && (
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                onClick={() => handleRespondToApproval(approval.approval_ID, true)}
                              >
                                Approve
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleRespondToApproval(approval.approval_ID, false)}
                              >
                                Reject
                              </Button>
                            </div>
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
      </main>
    </div>
  );
}
