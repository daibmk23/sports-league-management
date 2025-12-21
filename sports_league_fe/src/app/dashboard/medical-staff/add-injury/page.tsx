'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, AlertCircle, CheckCircle } from 'lucide-react';
import { medicalApi, adminApi } from '@/lib/api-helpers';
import { useRouter } from 'next/navigation';

interface TeamPlayer {
  player_ID: string;
  name: string;
  surname: string;
  position: string;
  is_injured: boolean;
  current_injury?: string;
}

interface Injury {
  injury_ID: string;
  player_ID: string;
  status: 'active' | 'recovered';
}

export default function AddInjuryPage() {
  const [players, setPlayers] = useState<TeamPlayer[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [systemDate, setSystemDate] = useState<{ current_day: number; current_month: number; current_year: number } | null>(null);
  const router = useRouter();

  const [newInjury, setNewInjury] = useState({
    player_id: '',
    injury_type: '',
    start_day: 1,
    start_month: 1,
    start_year: 2025,
    estimated_recovery_days: 14,
    medical_notes: '',
  });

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
      const [playersRes, injuriesRes, appStateRes] = await Promise.all([
        medicalApi.getTeamPlayers(),
        medicalApi.getInjuries(),
        adminApi.getAppState().catch(() => null),
      ]);

      setPlayers(playersRes.players || []);
      setInjuries(injuriesRes.injuries || []);

      if (appStateRes) {
        setSystemDate({
          current_day: appStateRes.day,
          current_month: appStateRes.month,
          current_year: appStateRes.year,
        });
        setNewInjury(prev => ({
          ...prev,
          start_day: appStateRes.day,
          start_month: appStateRes.month,
          start_year: appStateRes.year,
        }));
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddInjury = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await medicalApi.addInjury(newInjury);
      setSuccess('Injury recorded successfully');
      setNewInjury({
        player_id: '',
        injury_type: '',
        start_day: systemDate?.current_day ?? 1,
        start_month: systemDate?.current_month ?? 1,
        start_year: systemDate?.current_year ?? 2025,
        estimated_recovery_days: 14,
        medical_notes: '',
      });
      // Reload data to update the player list
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add injury');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  // Filter out players who already have active injury records
  const activeInjuries = injuries.filter(i => i.status === 'active');
  const injuredPlayerIds = activeInjuries.map(i => i.player_ID);
  const availablePlayers = players.filter(p => !injuredPlayerIds.includes(p.player_ID));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Record New Injury</h2>
        <p className="text-sm text-gray-500 mt-1">Add a new injury record for a player</p>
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

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Injury Details</CardTitle>
          <CardDescription>Fill in the injury information below</CardDescription>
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
                {availablePlayers.map((player) => (
                  <option key={player.player_ID} value={player.player_ID}>
                    {player.name} {player.surname} ({player.position})
                    {player.is_injured ? ' ⚠️ Needs Record' : ''}
                  </option>
                ))}
              </select>
              {availablePlayers.length === 0 && (
                <p className="text-sm text-gray-500 mt-1">
                  All players already have active injury records
                </p>
              )}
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

            <div>
              <Label className="mb-2 block">Injury Date</Label>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="start-day" className="text-xs">Day</Label>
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
                  <Label htmlFor="start-month" className="text-xs">Month</Label>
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
                  <Label htmlFor="start-year" className="text-xs">Year</Label>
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
              <p className="text-xs text-gray-500 mt-1">
                Severity will be calculated based on recovery days (1-3: minor, 4-7: moderate, 8-14: serious, 15-30: severe, 30+: critical)
              </p>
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

            <Button type="submit" className="w-full" disabled={availablePlayers.length === 0}>
              <Plus className="w-4 h-4 mr-2" />
              Record Injury
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
