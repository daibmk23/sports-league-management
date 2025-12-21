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
  injury_type: string;
  start_day: number;
  start_month: number;
  start_year: number;
  end_day?: number;
  end_month?: number;
  end_year?: number;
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

export default function MedicalStaffDashboard() {
  const [activeTab, setActiveTab] = useState<'requests' | 'injuries' | 'players' | 'add-injury'>('requests');
  const [requests, setRequests] = useState<MedicalRequest[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [players, setPlayers] = useState<TeamPlayer[]>([]);
  const [teamInfo, setTeamInfo] = useState<TeamInfo | null>(null);
  const [loading, setLoading] = useState(true);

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
      const [requestsData, teamData] = await Promise.all([
        medicalApi.getApprovalRequests(),
        medicalApi.getTeamInfo(),
      ]);
      setRequests(requestsData.requests || []);
      setTeamInfo(teamData.team || null);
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
    }
  }, [activeTab]);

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
      await medicalApi.markRecovered(injuryId);
      await loadInjuries();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to mark as recovered');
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
  const activeInjuries = injuries.filter(i => i.status === 'active');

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
                <p className="text-2xl font-bold">{activeInjuries.length}</p>
                <p className="text-sm text-gray-500">Active Injuries</p>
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
                  {players.filter(p => !p.is_injured).length}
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
      <div className="flex gap-2 mb-6 border-b pb-4">
        <Button
          variant={activeTab === 'requests' ? 'default' : 'outline'}
          onClick={() => setActiveTab('requests')}
        >
          <FileText className="w-4 h-4 mr-2" />
          Approval Requests
          {pendingRequests.length > 0 && (
            <Badge variant="destructive" className="ml-2">
              {pendingRequests.length}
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

      {/* Approval Requests Tab */}
      {activeTab === 'requests' && (
        <Card>
          <CardHeader>
            <CardTitle>Injury Approval Requests</CardTitle>
            <CardDescription>Review and approve/reject player injury requests</CardDescription>
          </CardHeader>
          <CardContent>
            {requests.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No approval requests</p>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((request) => (
                  <div
                    key={request.request_ID}
                    className={`p-4 border rounded-lg ${request.status === 'pending' ? 'border-yellow-200 bg-yellow-50' : 'border-gray-200'
                      }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="p-2 bg-white rounded-full border">
                          <User className="w-6 h-6 text-gray-600" />
                        </div>
                        <div>
                          <h4 className="font-semibold">
                            {request.player_name} {request.player_surname}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="destructive">{request.injury_type}</Badge>
                            <span className="text-sm text-gray-500">
                              Requested: {formatDate(request.request_day, request.request_month, request.request_year)}
                            </span>
                          </div>
                          {request.notes && (
                            <p className="text-sm text-gray-600 mt-2 italic">
                              &ldquo;{request.notes}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      {request.status === 'pending' ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleApprovalDecision(request.request_ID, true)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleApprovalDecision(request.request_ID, false)}
                            className="border-red-300 text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </div>
                      ) : (
                        <Badge variant={request.status === 'approved' ? 'default' : 'secondary'}>
                          {request.status === 'approved' ? (
                            <>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Approved
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 mr-1" />
                              Rejected
                            </>
                          )}
                        </Badge>
                      )}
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
            <CardDescription>All current and past injuries</CardDescription>
          </CardHeader>
          <CardContent>
            {injuries.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No injury records</p>
              </div>
            ) : (
              <div className="space-y-4">
                {injuries.map((injury) => (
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
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant={injury.status === 'active' ? 'destructive' : 'secondary'}>
                              {injury.injury_type}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">
                            Started: {formatDate(injury.start_day, injury.start_month, injury.start_year)}
                            {injury.end_day && (
                              <> - Recovered: {formatDate(injury.end_day, injury.end_month!, injury.end_year!)}</>
                            )}
                          </p>
                          {injury.estimated_recovery && injury.status === 'active' && (
                            <p className="text-sm text-orange-600 mt-1">
                              Est. recovery: {injury.estimated_recovery} days
                            </p>
                          )}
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
                          <Button
                            size="sm"
                            onClick={() => handleRecoverPlayer(injury.injury_ID)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Mark Recovered
                          </Button>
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
                  {players.filter(p => !p.is_injured).map((player) => (
                    <option key={player.player_ID} value={player.player_ID}>
                      {player.name} {player.surname} ({player.position})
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
