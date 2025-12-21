'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Heart, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { medicalApi } from '@/lib/api-helpers';
import { useRouter } from 'next/navigation';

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
}

interface TeamPlayer {
  player_ID: string;
  name: string;
  surname: string;
  position: string;
  is_injured: boolean;
  current_injury?: string;
}

export default function InjuriesPage() {
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [players, setPlayers] = useState<TeamPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingRecoveryDate, setEditingRecoveryDate] = useState<string | null>(null);
  const [newRecoveryDate, setNewRecoveryDate] = useState({ day: 1, month: 1, year: 2025 });
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      const role = (u.role || '').toString().toLowerCase();
      if (role !== 'medical_staff' && role !== 'medical staff') {
        router.push('/dashboard');
        return;
      }
      loadData();
    }
  }, [router]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [injuriesRes, playersRes] = await Promise.all([
        medicalApi.getInjuries(),
        medicalApi.getTeamPlayers(),
      ]);
      setInjuries(injuriesRes.injuries || []);
      setPlayers(playersRes.players || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load injuries');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverPlayer = async (injuryId: string) => {
    setError('');
    setSuccess('');
    try {
      await medicalApi.markInjuryRecovered(injuryId);
      setSuccess('Player marked as recovered');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to mark as recovered');
    }
  };

  const handleShortenRecovery = async (playerId: string) => {
    setError('');
    setSuccess('');
    try {
      const result = await medicalApi.updateRecoveryDate(
        playerId,
        newRecoveryDate.day,
        newRecoveryDate.month,
        newRecoveryDate.year
      );
      setSuccess(result.message || 'Recovery date updated successfully');
      setEditingRecoveryDate(null);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update recovery date');
    }
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const activeInjuries = injuries.filter(i => i.status === 'active');
  const injuredPlayerIds = activeInjuries.map(i => i.player_ID);
  const playersWithoutInjuryRecord = players.filter(
    p => p.is_injured && !injuredPlayerIds.includes(p.player_ID)
  );

  const severityColors: Record<string, string> = {
    minor: 'bg-green-100 text-green-800',
    moderate: 'bg-yellow-100 text-yellow-800',
    serious: 'bg-orange-100 text-orange-800',
    severe: 'bg-red-100 text-red-800',
    critical: 'bg-purple-100 text-purple-800',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Injury Records</h2>
        <p className="text-sm text-gray-500 mt-1">All current and past injuries with severity levels</p>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">{success}</span>
        </div>
      )}

      {/* Players marked injured without injury records */}
      {playersWithoutInjuryRecord.length > 0 && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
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
                  onClick={() => router.push('/dashboard/medical-staff/add-injury')}
                >
                  Add Injury
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Injury Records</CardTitle>
          <CardDescription>Active and recovered injuries</CardDescription>
        </CardHeader>
        <CardContent>
          {injuries.length === 0 && playersWithoutInjuryRecord.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No injury records</p>
            </div>
          ) : injuries.length > 0 ? (
            <div className="space-y-4">
              {injuries.map((injury) => (
                <div
                  key={injury.injury_ID}
                  className={`p-4 border rounded-lg ${
                    injury.status === 'active' ? 'border-red-200 bg-red-50' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={`p-2 rounded-full ${
                        injury.status === 'active' ? 'bg-red-100' : 'bg-green-100'
                      }`}>
                        <Heart className={`w-6 h-6 ${
                          injury.status === 'active' ? 'text-red-600' : 'text-green-600'
                        }`} />
                      </div>
                      <div>
                        <h4 className="font-semibold">
                          {injury.player_name} {injury.player_surname}
                          {injury.player_position && (
                            <span className="text-gray-500 font-normal ml-2">({injury.player_position})</span>
                          )}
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
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
