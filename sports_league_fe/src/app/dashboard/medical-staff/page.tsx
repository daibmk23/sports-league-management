'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  AlertTriangle, Clock, CheckCircle, Users, Heart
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
  const [medicalStaff, setMedicalStaff] = useState<MedicalStaff | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [pendingClearanceCount, setPendingClearanceCount] = useState(0);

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
      const [dashboardRes, playersRes, appStateRes] = await Promise.all([
        medicalApi.getDashboard(),
        medicalApi.getTeamPlayers(),
        adminApi.getAppState().catch(() => null),
      ]);

      if (dashboardRes.medical_staff) {
        setMedicalStaff(dashboardRes.medical_staff);
      }

      setPlayers(playersRes.players || []);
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {players.map((player) => (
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
                            {player.current_injury && (
                              <p className="text-xs text-gray-500 mt-1">{player.current_injury}</p>
                            )}
                            {player.injury_recovery_day && (
                              <p className="text-xs text-gray-500">
                                Recovers: {player.injury_recovery_day}/{player.injury_recovery_month}/{player.injury_recovery_year}
                              </p>
                            )}
                          </div>
                        ) : (
                          <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                            Healthy
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
