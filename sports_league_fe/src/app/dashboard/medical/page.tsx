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
  Heart, Users, ClipboardCheck, LogOut, AlertCircle, CheckCircle, Plus, Activity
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
  approval_type: string;
  status: string;
}

export default function MedicalDashboard() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'injuries' | 'approvals'>('overview');

  // Injury report modal state
  const [showInjuryModal, setShowInjuryModal] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [injuryDescription, setInjuryDescription] = useState('');
  const [recoveryDay, setRecoveryDay] = useState('');
  const [recoveryMonth, setRecoveryMonth] = useState('');
  const [recoveryYear, setRecoveryYear] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const playersRes = await medicalApi.getPlayers();
      setPlayers(playersRes.players || []);

      const injuriesRes = await medicalApi.getInjuries();
      setInjuries(injuriesRes.injuries || []);

      const approvalsRes = await medicalApi.getApprovals();
      setApprovals(approvalsRes.approvals || []);
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleReportInjury = async () => {
    if (!selectedPlayerId || !injuryDescription || !recoveryDay || !recoveryMonth || !recoveryYear) {
      setError('All injury fields are required');
      return;
    }

    setError('');
    setSuccess('');
    try {
      await medicalApi.reportInjury(
        selectedPlayerId,
        injuryDescription,
        parseInt(recoveryDay),
        parseInt(recoveryMonth),
        parseInt(recoveryYear)
      );
      setSuccess('Injury reported successfully');
      setShowInjuryModal(false);
      setSelectedPlayerId('');
      setInjuryDescription('');
      setRecoveryDay('');
      setRecoveryMonth('');
      setRecoveryYear('');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to report injury');
    }
  };

  const handleClearInjury = async (injuryId: string) => {
    setError('');
    setSuccess('');
    try {
      await medicalApi.clearInjury(injuryId);
      setSuccess('Player cleared for play');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to clear injury');
    }
  };

  const handleApproval = async (approvalId: string, approve: boolean) => {
    setError('');
    setSuccess('');
    try {
      await medicalApi.respondToApproval(approvalId, approve);
      setSuccess(approve ? 'Approval granted' : 'Approval denied');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to process approval');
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

  const injuredPlayers = players.filter(p => p.is_injured === 1);
  const healthyPlayers = players.filter(p => p.is_injured === 0);
  const activeInjuries = injuries.filter(i => i.is_cleared === 0);
  const pendingApprovals = approvals.filter(a => a.status === 'pending');

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Medical Staff Dashboard</h1>
            <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
              <span>{players.length} Total Players</span>
              <span className="text-red-600">{injuredPlayers.length} Injured</span>
              <span className="text-green-600">{healthyPlayers.length} Healthy</span>
            </div>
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
            Team Health
          </Button>
          <Button variant={activeTab === 'injuries' ? 'default' : 'outline'} onClick={() => setActiveTab('injuries')}>
            Active Injuries {activeInjuries.length > 0 && (
              <Badge variant="destructive" className="ml-2">{activeInjuries.length}</Badge>
            )}
          </Button>
          <Button variant={activeTab === 'approvals' ? 'default' : 'outline'} onClick={() => setActiveTab('approvals')}>
            Approvals {pendingApprovals.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingApprovals.length}</Badge>
            )}
          </Button>
        </div>

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Users className="h-5 w-5 mr-2" />
                  Total Players
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold">{players.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-green-600">
                  <CheckCircle className="h-5 w-5 mr-2" />
                  Healthy
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-green-600">{healthyPlayers.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-red-600">
                  <Heart className="h-5 w-5 mr-2" />
                  Injured
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-4xl font-bold text-red-600">{injuredPlayers.length}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2" />
                  Team Roster
                </CardTitle>
                <Button onClick={() => setShowInjuryModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Report Injury
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Jersey #</TableHead>
                      <TableHead>Player Name</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Injury Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {players.map((player) => (
                      <TableRow key={player.player_ID}>
                        <TableCell className="font-bold">#{player.jersey_number}</TableCell>
                        <TableCell className="font-medium">{player.user_name}</TableCell>
                        <TableCell>{player.position}</TableCell>
                        <TableCell>
                          {player.is_injured === 1 ? (
                            <Badge variant="destructive">Injured</Badge>
                          ) : (
                            <Badge variant="default">Healthy</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {player.is_injured === 1 && (
                            <div className="text-sm">
                              <div>{player.injury_description}</div>
                              {player.injury_recovery_day && (
                                <div className="text-gray-500">
                                  Recovery: {player.injury_recovery_day}/{player.injury_recovery_month}/{player.injury_recovery_year}
                                </div>
                              )}
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'injuries' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Heart className="h-5 w-5 mr-2" />
                Active Injuries
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeInjuries.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Injury Description</TableHead>
                      <TableHead>Injury Date</TableHead>
                      <TableHead>Expected Recovery</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activeInjuries.map((injury) => (
                      <TableRow key={injury.injury_ID}>
                        <TableCell className="font-medium">{injury.player_name}</TableCell>
                        <TableCell>{injury.injury_description}</TableCell>
                        <TableCell>
                          {injury.start_day}/{injury.start_month}/{injury.start_year}
                        </TableCell>
                        <TableCell>
                          {injury.expected_recovery_day}/{injury.expected_recovery_month}/{injury.expected_recovery_year}
                        </TableCell>
                        <TableCell>
                          <Button size="sm" onClick={() => handleClearInjury(injury.injury_ID)}>
                            <CheckCircle className="h-4 w-4 mr-1" />
                            Clear for Play
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-gray-500">No active injuries</p>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'approvals' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ClipboardCheck className="h-5 w-5 mr-2" />
                Pending Medical Approvals
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pendingApprovals.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Approval Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingApprovals.map((approval) => (
                      <TableRow key={approval.approval_ID}>
                        <TableCell className="font-medium">{approval.player_name}</TableCell>
                        <TableCell>{approval.approval_type}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{approval.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => handleApproval(approval.approval_ID, true)}>
                              Approve
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleApproval(approval.approval_ID, false)}>
                              Deny
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-gray-500">No pending approvals</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Report Injury Modal */}
        {showInjuryModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Report Player Injury</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label>Player</Label>
                    <select
                      className="w-full p-2 border rounded"
                      value={selectedPlayerId}
                      onChange={(e) => setSelectedPlayerId(e.target.value)}
                    >
                      <option value="">Select Player</option>
                      {players.filter(p => p.is_injured === 0).map((player) => (
                        <option key={player.player_ID} value={player.player_ID}>
                          #{player.jersey_number} - {player.user_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label>Injury Description</Label>
                    <Input
                      value={injuryDescription}
                      onChange={(e) => setInjuryDescription(e.target.value)}
                      placeholder="e.g., Hamstring strain"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <Label>Recovery Day</Label>
                      <Input
                        type="number"
                        value={recoveryDay}
                        onChange={(e) => setRecoveryDay(e.target.value)}
                        placeholder="Day"
                        min="1"
                        max="31"
                      />
                    </div>
                    <div>
                      <Label>Month</Label>
                      <Input
                        type="number"
                        value={recoveryMonth}
                        onChange={(e) => setRecoveryMonth(e.target.value)}
                        placeholder="Month"
                        min="1"
                        max="12"
                      />
                    </div>
                    <div>
                      <Label>Year</Label>
                      <Input
                        type="number"
                        value={recoveryYear}
                        onChange={(e) => setRecoveryYear(e.target.value)}
                        placeholder="Year"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setShowInjuryModal(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleReportInjury}>
                      Report Injury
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
