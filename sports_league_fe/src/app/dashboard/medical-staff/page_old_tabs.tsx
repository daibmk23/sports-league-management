'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Heart, User, CheckCircle, XCircle, Clock,
  AlertTriangle, FileText, Users, Plus
} from 'lucide-react';
import { medicalApi, adminApi } from '@/lib/api-helpers';

interface MedicalRequest {
  request_ID: string;
  player_ID: string;
  player_name: string;
  player_surname: string;
  injury_type: string;
  request_day: number;
  request_month: number;
  request_year: number;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface Injury {
  injury_ID: string;
  player_ID: string;
  player_name: string;
  player_surname: string;
  player_position?: string;
  injury_type: string;
  severity: 'minor' | 'moderate' | 'serious' | 'severe' | 'critical';
  start_day: number;
  start_month: number;
  start_year: number;
  end_day?: number;
  end_month?: number;
  end_year?: number;
  expected_recovery_day?: number;
  expected_recovery_month?: number;
  expected_recovery_year?: number;
  recovery_days?: number;
  status: 'active' | 'recovered';
  medical_notes?: string;
  estimated_recovery?: number;
}

interface TeamPlayer {
  player_ID: string;
  name: string;
  surname: string;
  position: string;
  is_injured: boolean;
  current_injury?: string;
}

interface TeamInfo {
  team_ID: string;
  name: string;
}

interface ClearanceRequest {
  request_ID: string;
  player_ID: string;
  player_name: string;
  player_position: string;
  match_ID: string;
  match_day: number;
  match_month: number;
  match_year: number;
  home_team_name: string;
  away_team_name: string;
  injury_type?: string;
  severity?: string;
  recovery_day?: number;
  recovery_month?: number;
  recovery_year?: number;
  reason?: string;
  status: 'pending' | 'approved' | 'denied' | 'auto_denied';
  request_day: number;
  request_month: number;
  request_year: number;
  coach_name?: string;
  response_notes?: string;
}

export default function MedicalStaffDashboard() {
  const [activeTab, setActiveTab] = useState<'requests' | 'clearance' | 'injuries' | 'players' | 'add-injury'>('clearance');
  const [requests, setRequests] = useState<MedicalRequest[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [players, setPlayers] = useState<TeamPlayer[]>([]);
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearanceRequests, setClearanceRequests] = useState<ClearanceRequest[]>([]);

  // State for editing recovery date
  const [editingRecoveryDate, setEditingRecoveryDate] = useState<string | null>(null);
  const [newRecoveryDate, setNewRecoveryDate] = useState({ day: 1, month: 1, year: 2025 });

  // Add injury form
  const [newInjury, setNewInjury] = useState({
    player_id: '',
    injury_type: '',
    start_day: 9,
    start_month: 12,
    start_year: 2025,
    estimated_recovery_days: 14,
    medical_notes: '',
  });

  const [systemDate, setSystemDate] = useState<{ current_day: number; current_month: number; current_year: number } | null>(null);

  // fetch app_state and set defaults for injury form
  useEffect(() => {
    (async () => {
      try {
        const st = await adminApi.getAppState();
        const app = st.app_state || null;
        if (app) {
          setSystemDate(app);
          setNewInjury(prev => ({
            ...prev,
            start_day: app.current_day,
            start_month: app.current_month,
            start_year: app.current_year,
          }));
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [requestsData, teamData, playersData, injuriesData, clearanceData] = await Promise.all([
        medicalApi.getApprovalRequests(),
        medicalApi.getTeamInfo(),
        medicalApi.getTeamPlayers(),
        medicalApi.getInjuries(),
        medicalApi.getClearanceRequests(),
      ]);
      setRequests(requestsData.requests || []);
      setTeamInfo(teamData.team || null);
      setPlayers(playersData.players || []);
      setInjuries(injuriesData.injuries || []);
      setClearanceRequests(clearanceData.requests || []);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Check if user is medical staff before loading data
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      const role = (u.role || '').toString().toLowerCase();
      if (role !== 'medical_staff' && role !== 'medical staff') {
        // Not medical staff - don't load data, layout will redirect
        return;
      }
    }
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (activeTab === 'injuries') {
      loadInjuries();
    } else if (activeTab === 'players' || activeTab === 'add-injury') {
      loadPlayers();
    } else if (activeTab === 'clearance') {
      loadClearanceRequests();
    }
  }, [activeTab]);

  const loadClearanceRequests = async () => {
    try {
      const data = await medicalApi.getClearanceRequests();
      setClearanceRequests(data.requests || []);
    } catch (err) {
      console.error('Failed to load clearance requests:', err);
    }
  };

  const handleProcessClearance = async (requestId: string, approve: boolean, notes?: string) => {
    try {
      await medicalApi.processClearanceRequest(requestId, approve, notes);
      await loadClearanceRequests();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to process request');
    }
  };

  const loadInjuries = async () => {
    try {
      const data = await medicalApi.getInjuries();
      setInjuries(data.injuries || []);
    } catch (err) {
      console.error('Failed to load injuries:', err);
    }
  };

  const loadPlayers = async () => {
    try {
      const data = await medicalApi.getTeamPlayers();
      setPlayers(data.players || []);
    } catch (err) {
      console.error('Failed to load players:', err);
    }
  };

  const handleApprovalDecision = async (requestId: string, approve: boolean, notes?: string) => {
    try {
      await medicalApi.processApproval(requestId, approve, notes);
      await loadData();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to process request');
    }
  };

  const handleRecoverPlayer = async (injuryId: string) => {
    try {
      await medicalApi.markInjuryRecovered(injuryId);
      await loadInjuries();
      await loadPlayers();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to mark as recovered');
    }
  };

  const handleShortenRecovery = async (playerId: string) => {
    try {
      const result = await medicalApi.updateRecoveryDate(
        playerId,
        newRecoveryDate.day,
        newRecoveryDate.month,
        newRecoveryDate.year
      );
      alert(result.message || 'Recovery date updated successfully');
      setEditingRecoveryDate(null);
      await loadInjuries();
      await loadPlayers();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to update recovery date');
    }
  };

  const handleAddInjury = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await medicalApi.addInjury(newInjury);
      alert('Injury recorded successfully');
      setNewInjury({
        player_id: '',
        injury_type: '',
        start_day: systemDate?.current_day ?? 9,
        start_month: systemDate?.current_month ?? 12,
        start_year: systemDate?.current_year ?? 2025,
        estimated_recovery_days: 14,
        medical_notes: '',
      });
      setActiveTab('injuries');
      await loadInjuries();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to add injury');
    }
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const pendingClearanceRequests = clearanceRequests.filter(r => r.status === 'pending');
  const activeInjuries = injuries.filter(i => i.status === 'active');
  const injuredPlayersCount = players.filter(p => p.is_injured).length;
  const healthyPlayersCount = players.filter(p => !p.is_injured).length;
  
  // Find players who are marked injured but don't have an active injury record
  const injuredPlayerIds = activeInjuries.map(i => i.player_ID);
  const playersWithoutInjuryRecord = players.filter(
    p => p.is_injured && !injuredPlayerIds.includes(p.player_ID)
  );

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
        <h1 className="text-3xl font-bold text-gray-900">Medical Staff Dashboard</h1>
        {systemDate && (
          <p className="text-sm text-gray-500">
            System Date: {systemDate.current_day}/{systemDate.current_month}/{systemDate.current_year}
          </p>
        )}
        {teamInfo && (
          <div className="flex items-center gap-4 mt-2">
            <Badge variant="outline" className="text-base px-3 py-1">
              {teamInfo.name}
            </Badge>
            {pendingRequests.length > 0 && (
              <Badge variant="destructive" className="text-base px-3 py-1">
                {pendingRequests.length} Pending Requests
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-red-100 rounded-full">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{injuredPlayersCount}</p>
                <p className="text-sm text-gray-500">Injured Players</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-yellow-100 rounded-full">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{pendingRequests.length}</p>
                <p className="text-sm text-gray-500">Pending Requests</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-green-100 rounded-full">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {healthyPlayersCount}
                </p>
                <p className="text-sm text-gray-500">Healthy Players</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-100 rounded-full">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{players.length}</p>
                <p className="text-sm text-gray-500">Total Players</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-6 border-b pb-4 flex-wrap">
        <Button
          variant={activeTab === 'clearance' ? 'default' : 'outline'}
          onClick={() => setActiveTab('clearance')}
        >
          <CheckCircle className="w-4 h-4 mr-2" />
          Clearance Requests
          {pendingClearanceRequests.length > 0 && (
            <Badge variant="destructive" className="ml-2">
              {pendingClearanceRequests.length}
            </Badge>
          )}
        </Button>
        <Button
          variant={activeTab === 'injuries' ? 'default' : 'outline'}
          onClick={() => setActiveTab('injuries')}
        >
          <Heart className="w-4 h-4 mr-2" />
          Injuries
        </Button>
        <Button
          variant={activeTab === 'players' ? 'default' : 'outline'}
          onClick={() => setActiveTab('players')}
        >
          <Users className="w-4 h-4 mr-2" />
          Players
        </Button>
        <Button
          variant={activeTab === 'add-injury' ? 'default' : 'outline'}
          onClick={() => setActiveTab('add-injury')}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Injury
        </Button>
      </div>

      {/* Clearance Requests Tab */}
      {activeTab === 'clearance' && (
        <Card>
          <CardHeader>
            <CardTitle>Clearance Requests from Coach</CardTitle>
            <CardDescription>
              Coach requests to clear injured players for specific matches. 
              Pending requests auto-expire after 1 day.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {clearanceRequests.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No clearance requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {clearanceRequests.map((req) => (
                  <div
                    key={req.request_ID}
                    className={`p-4 border rounded-lg ${
                      req.status === 'pending' ? 'border-yellow-200 bg-yellow-50' :
                      req.status === 'approved' ? 'border-green-200 bg-green-50' :
                      'border-red-200 bg-red-50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-full ${
                          req.status === 'pending' ? 'bg-yellow-100' :
                          req.status === 'approved' ? 'bg-green-100' : 'bg-red-100'
                        }`}>
                          <User className={`w-6 h-6 ${
                            req.status === 'pending' ? 'text-yellow-600' :
                            req.status === 'approved' ? 'text-green-600' : 'text-red-600'
                          }`} />
                        </div>
                        <div>
                          <h4 className="font-semibold">
                            {req.player_name}
                            <span className="text-gray-500 font-normal ml-2">({req.player_position})</span>
                          </h4>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            {req.injury_type && (
                              <Badge variant="destructive">{req.injury_type}</Badge>
                            )}
                            {req.severity && (
                              <Badge variant="outline">{req.severity}</Badge>
                            )}
                            {req.recovery_day && (
                              <span className="text-xs text-gray-500">
                                Recovers: {req.recovery_day}/{req.recovery_month}/{req.recovery_year}
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mt-2">
                            <strong>Match:</strong> {req.home_team_name} vs {req.away_team_name} 
                            <span className="text-gray-500 ml-1">
                              ({req.match_day}/{req.match_month}/{req.match_year})
                            </span>
                          </p>
                          {req.reason && (
                            <p className="text-sm text-gray-600 mt-1 italic">
                              &ldquo;{req.reason}&rdquo;
                            </p>
                          )}
                          <p className="text-xs text-gray-400 mt-1">
                            Requested by {req.coach_name || 'Coach'} on {req.request_day}/{req.request_month}/{req.request_year}
                          </p>
                          {req.response_notes && (
                            <p className="text-sm mt-2 text-gray-700">
                              <strong>Your Response:</strong> {req.response_notes}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        {req.status === 'pending' ? (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() => handleProcessClearance(req.request_ID, true, 'Player cleared for match')}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleProcessClearance(req.request_ID, false, 'Not cleared - risk of further injury')}
                              className="border-red-300 text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Deny
                            </Button>
                          </div>
                        ) : (
                          <Badge
                            variant={req.status === 'approved' ? 'default' : 'destructive'}
                          >
                            {req.status === 'auto_denied' ? 'Expired' : req.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Injuries Tab */}
      {activeTab === 'injuries' && (
        <Card>
          <CardHeader>
            <CardTitle>Injury Records</CardTitle>
            <CardDescription>All current and past injuries with severity levels</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Players marked injured without injury records */}
            {playersWithoutInjuryRecord.length > 0 && (
              <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-semibold text-yellow-800 mb-2">
                  ⚠️ Players Marked Injured Without Records ({playersWithoutInjuryRecord.length})
                </h4>
                <p className="text-sm text-yellow-700 mb-3">
                  These players are marked as injured but have no injury record. Please add injury details.
                </p>
                <div className="grid md:grid-cols-2 gap-2">
                  {playersWithoutInjuryRecord.map((player) => (
                    <div key={player.player_ID} className="flex items-center justify-between p-2 bg-white rounded border border-yellow-100">
                      <span className="font-medium">{player.name} {player.surname}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setNewInjury(prev => ({ ...prev, player_id: player.player_ID }));
                          setActiveTab('add-injury');
                        }}
                      >
                        Add Injury
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {injuries.length === 0 && playersWithoutInjuryRecord.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No injury records</p>
              </div>
            ) : injuries.length > 0 ? (
              <div className="space-y-4">
                {injuries.map((injury) => {
                  const severityColors: Record<string, string> = {
                    minor: 'bg-green-100 text-green-800',
                    moderate: 'bg-yellow-100 text-yellow-800',
                    serious: 'bg-orange-100 text-orange-800',
                    severe: 'bg-red-100 text-red-800',
                    critical: 'bg-purple-100 text-purple-800',
                  };
                  return (
                  <div
                    key={injury.injury_ID}
                    className={`p-4 border rounded-lg ${injury.status === 'active' ? 'border-red-200 bg-red-50' : 'border-gray-200'
                      }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-full ${injury.status === 'active' ? 'bg-red-100' : 'bg-green-100'
                          }`}>
                          <Heart className={`w-6 h-6 ${injury.status === 'active' ? 'text-red-600' : 'text-green-600'
                            }`} />
                        </div>
                        <div>
                          <h4 className="font-semibold">
                            {injury.player_name} {injury.player_surname}
                            {injury.player_position && <span className="text-gray-500 font-normal ml-2">({injury.player_position})</span>}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant={injury.status === 'active' ? 'destructive' : 'secondary'}>
                              {injury.injury_type}
                            </Badge>
                            {injury.severity && (
                              <Badge className={severityColors[injury.severity] || 'bg-gray-100 text-gray-800'}>
                                {injury.severity.charAt(0).toUpperCase() + injury.severity.slice(1)}
                              </Badge>
                            )}
                            {injury.recovery_days && (
                              <span className="text-xs text-gray-500">({injury.recovery_days} days)</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            Started: {formatDate(injury.start_day, injury.start_month, injury.start_year)}
                            {injury.status === 'active' && injury.expected_recovery_day && (
                              <> → Expected: {formatDate(injury.expected_recovery_day, injury.expected_recovery_month!, injury.expected_recovery_year!)}</>
                            )}
                            {injury.end_day && (
                              <> → Recovered: {formatDate(injury.end_day, injury.end_month!, injury.end_year!)}</>
                            )}
                          </p>
                          {injury.medical_notes && (
                            <p className="text-sm text-gray-600 mt-2 italic">
                              Notes: &ldquo;{injury.medical_notes}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-2">
                        <Badge variant={injury.status === 'active' ? 'destructive' : 'default'}>
                          {injury.status}
                        </Badge>
                        {injury.status === 'active' && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleRecoverPlayer(injury.injury_ID)}
                              className="bg-green-600 hover:bg-green-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Mark Recovered
                            </Button>
                            {injury.expected_recovery_day && editingRecoveryDate !== injury.injury_ID && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingRecoveryDate(injury.injury_ID);
                                  setNewRecoveryDate({
                                    day: injury.expected_recovery_day!,
                                    month: injury.expected_recovery_month!,
                                    year: injury.expected_recovery_year!,
                                  });
                                }}
                              >
                                <Clock className="w-4 h-4 mr-1" />
                                Shorten Recovery
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {/* Inline form for shortening recovery date */}
                    {editingRecoveryDate === injury.injury_ID && (
                      <div className="mt-4 p-4 bg-white border rounded-lg">
                        <h5 className="font-medium mb-2">Shorten Recovery Date</h5>
                        <p className="text-sm text-gray-500 mb-3">
                          Current recovery: {formatDate(injury.expected_recovery_day!, injury.expected_recovery_month!, injury.expected_recovery_year!)}
                          <br />You can only set an earlier date (shorten recovery, not extend it).
                        </p>
                        <div className="flex gap-2 items-end flex-wrap">
                          <div>
                            <Label className="text-xs">Day</Label>
                            <Input
                              type="number"
                              min={1}
                              max={31}
                              value={newRecoveryDate.day}
                              onChange={(e) => setNewRecoveryDate(prev => ({ ...prev, day: parseInt(e.target.value) || 1 }))}
                              className="w-20"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Month</Label>
                            <Input
                              type="number"
                              min={1}
                              max={12}
                              value={newRecoveryDate.month}
                              onChange={(e) => setNewRecoveryDate(prev => ({ ...prev, month: parseInt(e.target.value) || 1 }))}
                              className="w-20"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Year</Label>
                            <Input
                              type="number"
                              min={2020}
                              max={2030}
                              value={newRecoveryDate.year}
                              onChange={(e) => setNewRecoveryDate(prev => ({ ...prev, year: parseInt(e.target.value) || 2025 }))}
                              className="w-24"
                            />
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleShortenRecovery(injury.player_ID)}
                          >
                            Save
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setEditingRecoveryDate(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* Players Tab */}
      {activeTab === 'players' && (
        <Card>
          <CardHeader>
            <CardTitle>Team Players</CardTitle>
            <CardDescription>Health status of all team players</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {players.map((player) => (
                <div
                  key={player.player_ID}
                  className={`p-4 border rounded-lg ${player.is_injured ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${player.is_injured ? 'bg-red-200' : 'bg-green-200'
                      }`}>
                      <User className={`w-5 h-5 ${player.is_injured ? 'text-red-600' : 'text-green-600'
                        }`} />
                    </div>
                    <div>
                      <p className="font-medium">{player.name} {player.surname}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">{player.position}</Badge>
                        {player.is_injured ? (
                          <Badge variant="destructive" className="text-xs">
                            {player.current_injury || 'Injured'}
                          </Badge>
                        ) : (
                          <Badge className="bg-green-500 text-xs">Healthy</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Injury Tab */}
      {activeTab === 'add-injury' && (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Record New Injury</CardTitle>
            <CardDescription>Add a new injury record for a player</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddInjury} className="space-y-4">
              <div>
                <Label htmlFor="player">Player</Label>
                <select
                  id="player"
                  className="w-full p-2 border rounded-md"
                  value={newInjury.player_id}
                  onChange={(e) => setNewInjury({ ...newInjury, player_id: e.target.value })}
                  required
                >
                  <option value="">Select a player...</option>
                  {/* Show players without active injury records - includes healthy players and injured players missing records */}
                  {players.filter(p => !injuredPlayerIds.includes(p.player_ID)).map((player) => (
                    <option key={player.player_ID} value={player.player_ID}>
                      {player.name} {player.surname} ({player.position}){player.is_injured ? ' ⚠️ Needs Record' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="injury-type">Injury Type</Label>
                <select
                  id="injury-type"
                  className="w-full p-2 border rounded-md"
                  value={newInjury.injury_type}
                  onChange={(e) => setNewInjury({ ...newInjury, injury_type: e.target.value })}
                  required
                >
                  <option value="">Select injury type...</option>
                  <option value="Muscle Strain">Muscle Strain</option>
                  <option value="Ligament Sprain">Ligament Sprain</option>
                  <option value="Fracture">Fracture</option>
                  <option value="Concussion">Concussion</option>
                  <option value="Tendonitis">Tendonitis</option>
                  <option value="Hamstring Injury">Hamstring Injury</option>
                  <option value="Knee Injury">Knee Injury</option>
                  <option value="Ankle Injury">Ankle Injury</option>
                  <option value="Back Injury">Back Injury</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="start-day">Day</Label>
                  <Input
                    id="start-day"
                    type="number"
                    min={1}
                    max={31}
                    value={newInjury.start_day}
                    onChange={(e) => setNewInjury({ ...newInjury, start_day: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="start-month">Month</Label>
                  <Input
                    id="start-month"
                    type="number"
                    min={1}
                    max={12}
                    value={newInjury.start_month}
                    onChange={(e) => setNewInjury({ ...newInjury, start_month: parseInt(e.target.value) })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="start-year">Year</Label>
                  <Input
                    id="start-year"
                    type="number"
                    min={systemDate?.current_year ?? 2025}
                    value={newInjury.start_year}
                    onChange={(e) => setNewInjury({ ...newInjury, start_year: parseInt(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="recovery-days">Estimated Recovery (days)</Label>
                <Input
                  id="recovery-days"
                  type="number"
                  min={1}
                  max={365}
                  value={newInjury.estimated_recovery_days}
                  onChange={(e) => setNewInjury({ ...newInjury, estimated_recovery_days: parseInt(e.target.value) })}
                  required
                />
              </div>

              <div>
                <Label htmlFor="notes">Medical Notes</Label>
                <textarea
                  id="notes"
                  className="w-full p-2 border rounded-md min-h-[100px]"
                  value={newInjury.medical_notes}
                  onChange={(e) => setNewInjury({ ...newInjury, medical_notes: e.target.value })}
                  placeholder="Add any medical notes or observations..."
                />
              </div>

              <Button type="submit" className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Record Injury
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
