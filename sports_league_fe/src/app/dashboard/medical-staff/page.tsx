'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertTriangle, Clock, CheckCircle, Users, Heart, Plus, X, AlertCircle, Edit
} from 'lucide-react';
import { medicalApi, adminApi } from '@/lib/api-helpers';

interface TeamPlayer {
  player_ID: string;
  name: string;
  surname: string;
  position: string;
  jersey_number: number;
  nationality: string;
  age: number;
  market_value: number;
  is_injured: boolean;
  current_injury?: string;
  injury_recovery_day?: number;
  injury_recovery_month?: number;
  injury_recovery_year?: number;
}

interface InjuryRecord {
  injury_ID: string;
  player_ID: string;
  status: 'active' | 'recovered';
  injury_type?: string;
  start_day?: number;
  start_month?: number;
  start_year?: number;
  recovery_days?: number;
  medical_details_filled?: boolean;
}

interface MedicalStaff {
  medical_staff_ID: string;
  user_ID: string;
  user_name: string;
  team_ID: string;
  team_name: string;
  specialization?: string;
  years_of_experience?: number;
}

export default function MedicalDashboard() {
  const [players, setPlayers] = useState<TeamPlayer[]>([]);
  const [injuries, setInjuries] = useState<InjuryRecord[]>([]);
  const [medicalStaff, setMedicalStaff] = useState<MedicalStaff | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [pendingClearanceCount, setPendingClearanceCount] = useState(0);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<TeamPlayer | null>(null);
  const [existingInjury, setExistingInjury] = useState<InjuryRecord | null>(null);
  const [isUpdateMode, setIsUpdateMode] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  // Form state for injury details
  const [injuryForm, setInjuryForm] = useState({
    injury_type: '',
    estimated_recovery_days: 14,
    medical_notes: '',
  });
  const [originalRecoveryDays, setOriginalRecoveryDays] = useState<number | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      const role = (u.role || '').toString().toLowerCase();
      if (role !== 'medical_staff' && role !== 'medical staff') {
        window.location.href = '/dashboard';
        return;
      }
      loadData();
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashboardRes, playersRes, injuriesRes, appStateRes] = await Promise.all([
        medicalApi.getDashboard(),
        medicalApi.getTeamPlayers(),
        medicalApi.getInjuries().catch(() => ({ injuries: [] })),
        adminApi.getAppState().catch(() => null),
      ]);

      if (dashboardRes.medical_staff) {
        setMedicalStaff(dashboardRes.medical_staff);
      }

      setPlayers(playersRes.players || []);
      setInjuries(injuriesRes.injuries || []);
      setPendingRequestsCount(dashboardRes.pending_approvals?.length || 0);
      
      // Get clearance requests count
      try {
        const clearanceRes = await medicalApi.getClearanceRequests();
        const pending = (clearanceRes.requests || []).filter((r: any) => r.status === 'pending');
        setPendingClearanceCount(pending.length);
      } catch (err) {
        console.error('Failed to load clearance requests:', err);
      }

      if (appStateRes) {
        setSystemDate({
          day: appStateRes.day,
          month: appStateRes.month,
          year: appStateRes.year
        });
      }
    } catch (err: any) {
      console.error('Load data error:', err);
    } finally {
      setLoading(false);
    }
  };

  // Check if an injured player has an active injury record with details filled in
  const playerHasInjuryDetails = (playerId: string): boolean => {
    const injury = injuries.find(i => i.player_ID === playerId && i.status === 'active');
    // Use the medical_details_filled field from backend
    return injury ? !!injury.medical_details_filled : false;
  };

  // Get existing injury record for a player
  const getPlayerInjuryRecord = (playerId: string): InjuryRecord | null => {
    return injuries.find(i => i.player_ID === playerId && i.status === 'active') || null;
  };

  const openAddDetailsModal = (player: TeamPlayer, updateMode: boolean = false) => {
    setSelectedPlayer(player);
    const existingRecord = getPlayerInjuryRecord(player.player_ID);
    setExistingInjury(existingRecord);
    setIsUpdateMode(updateMode);
    const recoveryDays = existingRecord?.recovery_days || 14;
    setOriginalRecoveryDays(updateMode ? recoveryDays : null);
    setInjuryForm({
      injury_type: existingRecord?.injury_type || '',
      estimated_recovery_days: recoveryDays,
      medical_notes: '',
    });
    setModalError('');
    setModalSuccess('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedPlayer(null);
    setExistingInjury(null);
    setIsUpdateMode(false);
    setOriginalRecoveryDays(null);
    setModalError('');
    setModalSuccess('');
  };

  const handleSubmitInjuryDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayer || !systemDate) return;

    // Validation: When updating, don't allow lengthening recovery period
    if (isUpdateMode && originalRecoveryDays !== null && injuryForm.estimated_recovery_days > originalRecoveryDays) {
      setModalError('You can only shorten the recovery period, not lengthen it.');
      return;
    }

    setModalLoading(true);
    setModalError('');
    setModalSuccess('');

    try {
      // Call the backend to update injury details
      // The backend will either create a new record or update existing one
      await medicalApi.addInjuryDetails({
        player_id: selectedPlayer.player_ID,
        injury_type: injuryForm.injury_type,
        estimated_recovery_days: injuryForm.estimated_recovery_days,
        medical_notes: injuryForm.medical_notes,
      });

      setModalSuccess(isUpdateMode ? 'Injury details updated successfully' : 'Injury details recorded successfully');
      
      // Reload data after a short delay
      setTimeout(async () => {
        await loadData();
        closeModal();
      }, 1000);
    } catch (err: any) {
      setModalError(err.response?.data?.error || 'Failed to record injury details');
    } finally {
      setModalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const injuredPlayers = players.filter(p => p.is_injured);
  const healthyPlayers = players.filter(p => !p.is_injured);

  return (
    <div className="space-y-6">
      {/* Dashboard Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Medical Staff Dashboard</h2>
            {systemDate && (
              <p className="text-sm text-gray-500 mt-1">
                System Date: {systemDate.day}/{systemDate.month}/{systemDate.year}
              </p>
            )}
            {medicalStaff && (
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-2">
                <span className="font-medium">{medicalStaff.user_name}</span>
                {medicalStaff.specialization && (
                  <span className="flex items-center gap-1">
                    <Heart className="h-4 w-4" />
                    {medicalStaff.specialization}
                  </span>
                )}
                {medicalStaff.years_of_experience && (
                  <span>Experience: {medicalStaff.years_of_experience} years</span>
                )}
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {medicalStaff.team_name}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-red-100 rounded-full">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{injuredPlayers.length}</p>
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
                <p className="text-2xl font-bold">{pendingRequestsCount + pendingClearanceCount}</p>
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
                <p className="text-2xl font-bold">{healthyPlayers.length}</p>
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

      {/* Team Players List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Team Players
          </CardTitle>
        </CardHeader>
        <CardContent>
          {players.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No players in the team</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Player</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Position</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Jersey</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Age</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nationality</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {players.map((player) => {
                    const hasDetails = playerHasInjuryDetails(player.player_ID);
                    const injuryRecord = getPlayerInjuryRecord(player.player_ID);
                    
                    return (
                      <tr key={player.player_ID} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${player.is_injured ? 'bg-red-500' : 'bg-green-500'}`} />
                            <span className="font-medium">{player.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm">{player.position}</td>
                        <td className="px-4 py-3 text-sm">#{player.jersey_number}</td>
                        <td className="px-4 py-3 text-sm">{player.age}</td>
                        <td className="px-4 py-3 text-sm">{player.nationality}</td>
                        <td className="px-4 py-3">
                          {player.is_injured ? (
                            <div>
                              <Badge variant="destructive">Injured</Badge>
                              {hasDetails && injuryRecord && (
                                <div className="mt-1 text-xs text-gray-600">
                                  {injuryRecord.injury_type && (
                                    <p>{injuryRecord.injury_type}</p>
                                  )}
                                  {player.injury_recovery_day && (
                                    <p className="text-gray-500">
                                      Recovers: {player.injury_recovery_day}/{player.injury_recovery_month}/{player.injury_recovery_year}
                                    </p>
                                  )}
                                  {injuryRecord.start_day && (
                                    <p className="text-blue-600">
                                      Injured on: {injuryRecord.start_day}/{injuryRecord.start_month}/{injuryRecord.start_year}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              Healthy
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3">
                           {player.is_injured && hasDetails ? (
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-xs text-green-600">✓ Details recorded</span>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openAddDetailsModal(player, true)}
                                className="border-blue-500 text-blue-600 hover:bg-blue-50"
                              >
                                <Edit className="w-4 h-4 mr-1" />
                                Update
                              </Button>
                            </div>
                          ): <span className="text-xs text-gray-400">—</span>}
                          {player.is_injured && !hasDetails ? (
                            <Button
                              size="sm"
                              onClick={() => openAddDetailsModal(player, false)}
                              className="bg-orange-500 hover:bg-orange-600 text-white"
                            >
                              <Plus className="w-4 h-4 mr-1" />
                              Add Details
                            </Button>
                          ) : <span className="text-xs text-gray-400">—</span>
                          }
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add/Update Injury Details Modal */}
      {modalOpen && selectedPlayer && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">{isUpdateMode ? 'Update Injury Details' : 'Add Injury Details'}</h3>
              <button
                onClick={closeModal}
                className="p-1 hover:bg-gray-100 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4">
              {/* Player Info */}
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <p className="font-medium">{selectedPlayer.name}</p>
                <p className="text-sm text-gray-600">{selectedPlayer.position} • #{selectedPlayer.jersey_number}</p>
                {existingInjury && existingInjury.start_day && (
                  <p className="text-sm text-blue-600 mt-1">
                    Injury Date (from match): {existingInjury.start_day}/{existingInjury.start_month}/{existingInjury.start_year}
                  </p>
                )}
                {!existingInjury && systemDate && (
                  <p className="text-sm text-blue-600 mt-1">
                    Injury Date: {systemDate.day}/{systemDate.month}/{systemDate.year} (current date)
                  </p>
                )}
              </div>

              {/* Error/Success Messages */}
              {modalError && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center">
                  <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
                  <span className="text-red-700 text-sm">{modalError}</span>
                </div>
              )}
              {modalSuccess && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
                  <span className="text-green-700 text-sm">{modalSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmitInjuryDetails} className="space-y-4">
                <div>
                  <Label htmlFor="injury-type">Injury Type *</Label>
                  <select
                    id="injury-type"
                    className="w-full p-2 border rounded-md mt-1"
                    value={injuryForm.injury_type}
                    onChange={(e) => setInjuryForm({ ...injuryForm, injury_type: e.target.value })}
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

                <div>
                  <Label htmlFor="recovery-days">Estimated Recovery (days) *</Label>
                  <Input
                    id="recovery-days"
                    type="number"
                    min={1}
                    max={365}
                    value={injuryForm.estimated_recovery_days}
                    onChange={(e) => setInjuryForm({ ...injuryForm, estimated_recovery_days: parseInt(e.target.value) || 14 })}
                    required
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Severity: {injuryForm.estimated_recovery_days <= 3 ? 'Minor' : 
                              injuryForm.estimated_recovery_days <= 7 ? 'Moderate' :
                              injuryForm.estimated_recovery_days <= 14 ? 'Serious' :
                              injuryForm.estimated_recovery_days <= 30 ? 'Severe' : 'Critical'}
                  </p>
                  {isUpdateMode && originalRecoveryDays !== null && injuryForm.estimated_recovery_days > originalRecoveryDays && (
                    <p className="text-xs text-red-600 mt-2">
                      ⚠️ You can only shorten recovery time ({originalRecoveryDays} days), not extend it.
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="medical-notes">Medical Notes (optional)</Label>
                  <textarea
                    id="medical-notes"
                    className="w-full p-2 border rounded-md min-h-20 mt-1"
                    value={injuryForm.medical_notes}
                    onChange={(e) => setInjuryForm({ ...injuryForm, medical_notes: e.target.value })}
                    placeholder="Add any medical notes or observations..."
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeModal}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={modalLoading || !injuryForm.injury_type || (isUpdateMode && originalRecoveryDays !== null && injuryForm.estimated_recovery_days > originalRecoveryDays)}
                  >
                    {modalLoading ? 'Saving...' : (isUpdateMode ? 'Update Details' : 'Save Details')}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
