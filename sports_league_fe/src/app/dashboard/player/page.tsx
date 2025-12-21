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
import {
  User, Calendar, Activity, Trophy, AlertCircle, CheckCircle,
  TrendingUp, BarChart
} from 'lucide-react';
import { playerApi, adminApi } from '@/lib/api-helpers';

interface PlayerProfile {
  player_ID: string;
  user_name: string;
  email: string;
  position: string;
  jersey_number: number;
  nationality: string;
  age: number;
  market_value: number;
  wage: number;
  is_injured: boolean;
  injury_description: string | null;
  injury_recovery_day: number | null;
  injury_recovery_month: number | null;
  injury_recovery_year: number | null;
  is_suspended: boolean;
  team_name: string;
  league_name: string;
}

interface PlayerStats {
  total_matches: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes_played: number;
}

interface MatchPerformance {
  match_ID: string;
  opponent: string;
  match_date: string;
  goals: number;
  assists: number;
  yellow_card: boolean;
  red_card: boolean;
  minutes_played: number;
}

interface Training {
  participation_ID: string;
  training_ID: string;
  training_type: string;
  day: number;
  month: number;
  year: number;
  training_time: string;
  duration_minutes: number;
  description: string;
  status: string;
}

interface Match {
  match_ID: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  status: string;
  home_score: number;
  away_score: number;
  is_home: boolean;
  in_lineup: boolean;
}

interface Offer {
  offer_ID: string;
  from_team_name: string;
  offered_price: number;
  offered_wage: number;
  contract_years: number;
  status: string;
}

interface TrainingStats {
  total_invitations: number;
  attended_count: number;
  accepted_count: number;
  declined_count: number;
  no_response_count: number;
  attendance_percentage: number;
}

export default function PlayerDashboard() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [matchPerformances, setMatchPerformances] = useState<MatchPerformance[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [trainingStats, setTrainingStats] = useState<TrainingStats | null>(null);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    // Check if user is a player before loading data
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      const role = (u.role || '').toString().toLowerCase();
      if (role !== 'player') {
        // Not a player - don't load data, layout will redirect
        return;
      }
    }
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch system date
      try {
        const stateRes = await adminApi.getAppState();
        setSystemDate(stateRes.app_state || stateRes);
      } catch (e) {
        console.warn('System date not available:', e);
      }

      // Dashboard returns profile info
      const dashRes = await playerApi.getDashboard();
      setProfile(dashRes.profile?.player || null);

      // Stats endpoint returns statistics object
      try {
        const statsRes = await playerApi.getStats();
        setStats({
          total_matches: statsRes.statistics?.matches_played || 0,
          goals: statsRes.statistics?.goals || 0,
          assists: statsRes.statistics?.assists || 0,
          yellow_cards: statsRes.statistics?.yellow_cards || 0,
          red_cards: statsRes.statistics?.red_cards || 0,
          minutes_played: 0, // Not tracked in current schema
        });
      } catch (e) {
        console.warn('Stats not available:', e);
        setStats(null);
      }

      // Training invitations
      try {
        const trainingRes = await playerApi.getTrainings();
        // Map invitations to training format expected by UI
        const invitations = trainingRes.invitations || [];
        setTrainings(invitations.map((inv: any) => ({
          participation_ID: inv.participation_ID,
          training_ID: inv.training_ID,
          training_type: inv.training_type || 'General',
          day: inv.training_day,
          month: inv.training_month,
          year: inv.training_year,
          training_time: inv.training_time || '10:00',
          duration_minutes: inv.duration_minutes || 90,
          description: inv.description || '',
          status: inv.status || 'invited',
        })));
      } catch (e) {
        console.warn('Trainings not available:', e);
        setTrainings([]);
      }

      // Matches/Fixtures
      try {
        const matchRes = await playerApi.getMatches();
        const fixtures = matchRes.fixtures || [];
        setMatches(fixtures.map((m: any) => ({
          match_ID: m.match_ID,
          home_team_name: m.home_team_name,
          away_team_name: m.away_team_name,
          match_day: m.match_day,
          match_month: m.match_month,
          match_year: m.match_year,
          status: m.status,
          home_score: m.home_score || 0,
          away_score: m.away_score || 0,
          is_home: m.team_side === 'home',
          in_lineup: m.in_lineup || false,
        })));
      } catch (e) {
        console.warn('Matches not available:', e);
        setMatches([]);
      }

      // Transfer offers
      try {
        const offerRes = await playerApi.getTransferOffers();
        const rawOffers = offerRes.offers || [];
        setOffers(rawOffers.map((o: any) => ({
          offer_ID: o.offer_ID,
          from_team_name: o.offering_team_name,
          offered_price: o.offered_price,
          offered_wage: o.offered_wage,
          contract_years: calculateContractYears(o),
          status: o.status,
        })));
      } catch (e) {
        console.warn('Offers not available:', e);
        setOffers([]);
      }

      // Training attendance statistics
      try {
        const trainingStatsRes = await playerApi.getTrainingStats();
        setTrainingStats(trainingStatsRes.stats || null);
      } catch (e) {
        console.warn('Training stats not available:', e);
        setTrainingStats(null);
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Helper to calculate contract length from offer dates
  const calculateContractYears = (offer: any): number => {
    if (!offer.contract_end_year) return 3;
    const currentYear = new Date().getFullYear();
    return Math.max(1, offer.contract_end_year - currentYear);
  };

  const handleRespondToTraining = async (participationId: string, attending: boolean) => {
    setError('');
    setSuccess('');
    try {
      await playerApi.respondToTraining(participationId, attending);
      setSuccess(attending ? 'You will attend the training' : 'Training declined');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to respond to training');
    }
  };

  const handleRespondToOffer = async (offerId: string, accept: boolean) => {
    setError('');
    setSuccess('');
    try {
      await playerApi.respondToOffer(offerId, accept);
      setSuccess(accept ? 'Transfer offer accepted!' : 'Transfer offer rejected');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to respond to offer');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const upcomingMatches = matches.filter(m => m.status === 'scheduled' || m.status === 'lineup_pending').slice(0, 5);
  const pendingTrainings = trainings.filter(t => t.status === 'invited').slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Player Dashboard Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-gray-900">Player Dashboard</h1>
            {systemDate && (
              <p className="text-sm text-gray-500">
                System Date: {systemDate.day}/{systemDate.month}/{systemDate.year}
              </p>
            )}
            {profile && (
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                <span className="font-medium">{profile.user_name}</span>
                <span>{profile.position}</span>
                <span>#{profile.jersey_number}</span>
                <span className="font-medium">{profile.team_name}</span>
                {profile.is_injured ? (
                  <Badge variant="destructive" className="font-semibold">🏥 Injured</Badge>
                ) : (
                  <Badge variant="default" className="bg-green-600 font-semibold">✓ Fit</Badge>
                )}
                {profile.is_suspended ? (
                  <Badge variant="destructive" className="font-semibold"> Suspended</Badge>
                ) : (
                  <Badge variant="default" className="bg-green-600 font-semibold">Not Suspended</Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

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

      {profile && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Player Profile
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Position</span>
                    <span className="font-bold">{profile.position}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Jersey Number</span>
                    <span className="font-bold">#{profile.jersey_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Age</span>
                    <span className="font-bold">{profile.age} years</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Nationality</span>
                    <span className="font-bold">{profile.nationality}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Market Value</span>
                    <span className="font-bold">${profile.market_value?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Current Wage</span>
                    <span className="font-bold">${profile.wage?.toLocaleString()}/yr</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Team</span>
                    <span className="font-bold">{profile.team_name || 'Free Agent'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">League</span>
                    <span className="font-bold">{profile.league_name || 'N/A'}</span>
                  </div>

                  {/* Health Status - Always Visible */}
                  <div className={`p-3 rounded-lg border-2 ${profile.is_injured ? 'bg-red-50 border-red-300' : 'bg-green-50 border-green-300'}`}>
                    <div className={`font-medium ${profile.is_injured ? 'text-red-800' : 'text-green-800'}`}>
                      Health Status
                    </div>
                    {profile.is_injured ? (
                      <div className="text-sm text-red-700">
                        <div className="font-semibold">⚠️ {profile.injury_description || 'Injured'}</div>
                        {profile.injury_recovery_day && (
                          <div className="mt-1">
                            <span className="font-medium">Expected Recovery:</span> {profile.injury_recovery_day}/{profile.injury_recovery_month}/{profile.injury_recovery_year}
                          </div>
                        )}
                        <div className="mt-1 text-xs">You are currently unavailable for selection</div>
                      </div>
                    ) : (
                      <div className="text-sm text-green-700">
                        <div className="font-semibold">✓ Fit and Available</div>
                        <div className="mt-1 text-xs">You are available for team selection</div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart className="h-5 w-5 mr-2" />
                  Season Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Matches Played</span>
                      <span className="font-bold">{stats.total_matches}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Goals</span>
                      <span className="font-bold text-green-600">{stats.goals}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Assists</span>
                      <span className="font-bold text-blue-600">{stats.assists}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Minutes Played</span>
                      <span className="font-bold">{stats.minutes_played}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Yellow Cards</span>
                      <span className="font-bold text-yellow-600">{stats.yellow_cards}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Red Cards</span>
                      <span className="font-bold text-red-600">{stats.red_cards}</span>
                    </div>
                    {stats.total_matches > 0 && (
                      <>
                        <div className="flex justify-between border-t pt-2">
                          <span className="text-gray-500">Goals per Match</span>
                          <span className="font-bold">{(stats.goals / stats.total_matches).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Avg Minutes</span>
                          <span className="font-bold">{Math.round(stats.minutes_played / stats.total_matches)}</span>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500">No statistics available</p>
                )}
              </CardContent>
            </Card>

            {/* Training Attendance Statistics Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2" />
                  Training Attendance Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                {trainingStats && trainingStats.total_invitations > 0 ? (
                  <div className="space-y-4">
                    {/* Circular Progress Indicator */}
                    <div className="flex items-center justify-center">
                      <div className="relative w-32 h-32">
                        <svg className="w-32 h-32 transform -rotate-90">
                          <circle
                            cx="64"
                            cy="64"
                            r="56"
                            stroke="#e5e7eb"
                            strokeWidth="12"
                            fill="none"
                          />
                          <circle
                            cx="64"
                            cy="64"
                            r="56"
                            stroke={trainingStats.attendance_percentage >= 75 ? "#22c55e" :
                              trainingStats.attendance_percentage >= 50 ? "#eab308" : "#ef4444"}
                            strokeWidth="12"
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={`${(trainingStats.attendance_percentage / 100) * 351.86} 351.86`}
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-2xl font-bold">{trainingStats.attendance_percentage}%</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-center text-sm text-gray-500 mb-4">Overall Attendance Rate</div>

                    {/* Stats Breakdown */}
                    <div className="space-y-2 border-t pt-3">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total Invitations</span>
                        <span className="font-bold">{trainingStats.total_invitations}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Attended</span>
                        <span className="font-bold text-green-600">{trainingStats.attended_count}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Declined</span>
                        <span className="font-bold text-orange-600">{trainingStats.declined_count}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">No Response</span>
                        <span className="font-bold text-red-600">{trainingStats.no_response_count}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 text-center">No training history yet</p>
                )}
              </CardContent>
            </Card>

            {upcomingMatches.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Upcoming Matches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {upcomingMatches.map((match) => (
                      <div key={match.match_ID} className="p-3 border rounded-lg">
                        <div className="font-medium">
                          {match.home_team_name} vs {match.away_team_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {match.match_day}/{match.match_month}/{match.match_year}
                        </div>
                        <Badge variant="secondary">{match.status}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {pendingTrainings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="h-5 w-5 mr-2" />
                    Pending Training Invitations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {pendingTrainings.map((training) => (
                      <div key={training.participation_ID} className="p-3 border rounded-lg">
                        <div className="font-medium">{training.training_type}</div>
                        <div className="text-sm text-gray-500">
                          {training.day}/{training.month}/{training.year} at {training.training_time}
                        </div>
                        <div className="flex gap-2 mt-2">
                          <Button size="sm" onClick={() => handleRespondToTraining(training.participation_ID, true)}>
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleRespondToTraining(training.participation_ID, false)}>
                            Decline
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
      )}
    </div>
  );
}
