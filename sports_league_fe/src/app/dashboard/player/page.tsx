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
  User, Calendar, Activity, Trophy, LogOut, AlertCircle, CheckCircle,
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
  const [activeTab, setActiveTab] = useState<'overview' | 'stats' | 'trainings' | 'matches' | 'offers'>('overview');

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

  const upcomingMatches = matches.filter(m => m.status === 'scheduled' || m.status === 'lineup_pending').slice(0, 5);
  const pendingTrainings = trainings.filter(t => t.status === 'invited').slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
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
                {profile.is_suspended && (
                  <Badge variant="destructive">Suspended</Badge>
                )}
              </div>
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

        <div className="flex gap-2 mb-6 flex-wrap">
          <Button variant={activeTab === 'overview' ? 'default' : 'outline'} onClick={() => setActiveTab('overview')}>Overview</Button>
          <Button variant={activeTab === 'stats' ? 'default' : 'outline'} onClick={() => setActiveTab('stats')}>Statistics</Button>
          <Button variant={activeTab === 'trainings' ? 'default' : 'outline'} onClick={() => setActiveTab('trainings')}>Trainings</Button>
          <Button variant={activeTab === 'matches' ? 'default' : 'outline'} onClick={() => setActiveTab('matches')}>Matches</Button>
          <Button variant={activeTab === 'offers' ? 'default' : 'outline'} onClick={() => setActiveTab('offers')}>
            Transfer Offers {offers.filter(o => o.status === 'pending').length > 0 && (
              <Badge variant="destructive" className="ml-2">{offers.filter(o => o.status === 'pending').length}</Badge>
            )}
          </Button>
        </div>

        {activeTab === 'overview' && profile && (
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

        {activeTab === 'stats' && (
          <div className="grid grid-cols-1 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2" />
                  Match-by-Match Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                {matchPerformances.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Opponent</TableHead>
                        <TableHead className="text-center">Goals</TableHead>
                        <TableHead className="text-center">Assists</TableHead>
                        <TableHead className="text-center">Minutes</TableHead>
                        <TableHead className="text-center">Cards</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matchPerformances.map((perf, idx) => (
                        <TableRow key={idx}>
                          <TableCell>{perf.match_date}</TableCell>
                          <TableCell className="font-medium">{perf.opponent}</TableCell>
                          <TableCell className="text-center">
                            {perf.goals > 0 ? (
                              <Badge variant="default">{perf.goals}</Badge>
                            ) : (
                              <span className="text-gray-400">0</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {perf.assists > 0 ? (
                              <Badge variant="outline">{perf.assists}</Badge>
                            ) : (
                              <span className="text-gray-400">0</span>
                            )}
                          </TableCell>
                          <TableCell className="text-center">{perf.minutes_played}'</TableCell>
                          <TableCell className="text-center">
                            {perf.yellow_card && <Badge variant="outline" className="bg-yellow-100">Y</Badge>}
                            {perf.red_card && <Badge variant="destructive">R</Badge>}
                            {!perf.yellow_card && !perf.red_card && <span className="text-gray-400">-</span>}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-gray-500">No match performances recorded yet</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'trainings' && (
          <div className="space-y-6">
            {/* Training Attendance Summary */}
            {trainingStats && trainingStats.total_invitations > 0 && (
              <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-lg p-4 border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">{trainingStats.attendance_percentage}%</div>
                      <div className="text-xs text-gray-500">Attendance Rate</div>
                    </div>
                    <div className="h-12 w-px bg-gray-300"></div>
                    <div className="flex gap-6">
                      <div className="text-center">
                        <div className="text-xl font-bold text-green-600">{trainingStats.attended_count}</div>
                        <div className="text-xs text-gray-500">Attended</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-orange-600">{trainingStats.declined_count}</div>
                        <div className="text-xs text-gray-500">Declined</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xl font-bold text-red-600">{trainingStats.no_response_count}</div>
                        <div className="text-xs text-gray-500">No Response</div>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-semibold">{trainingStats.total_invitations}</div>
                    <div className="text-xs text-gray-500">Total Trainings</div>
                  </div>
                </div>
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Activity className="h-5 w-5 mr-2" />
                  Training Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {trainings.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No training sessions available</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Time</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Your Response</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {trainings.map((training) => (
                        <TableRow key={training.participation_ID}>
                          <TableCell>{training.day}/{training.month}/{training.year}</TableCell>
                          <TableCell>{training.training_time}</TableCell>
                          <TableCell className="font-medium">{training.training_type}</TableCell>
                          <TableCell>{training.duration_minutes} min</TableCell>
                          <TableCell className="max-w-xs truncate" title={training.description}>
                            {training.description || '-'}
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              training.status === 'accepted' ? 'default' :
                                training.status === 'declined' ? 'destructive' :
                                  'secondary'
                            }>
                              {training.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {training.status === 'invited' ? (
                              <div className="flex gap-2">
                                <Button size="sm" onClick={() => handleRespondToTraining(training.participation_ID, true)}>
                                  Accept
                                </Button>
                                <Button size="sm" variant="outline" onClick={() => handleRespondToTraining(training.participation_ID, false)}>
                                  Decline
                                </Button>
                              </div>
                            ) : training.status === 'accepted' ? (
                              <Button size="sm" disabled className="bg-green-100 text-green-800 border-green-300">
                                ✓ Accepted
                              </Button>
                            ) : training.status === 'declined' ? (
                              <Button size="sm" disabled variant="outline" className="text-red-600 border-red-300">
                                ✗ Declined
                              </Button>
                            ) : training.status === 'no_response' ? (
                              <span className="text-gray-500 text-sm">No Response</span>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calendar className="h-5 w-5 mr-2" />
                Matches
              </CardTitle>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No matches scheduled yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Home</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Away</TableHead>
                      <TableHead>Lineup</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.map((match) => (
                      <TableRow key={match.match_ID}>
                        <TableCell>{match.match_day}/{match.match_month}/{match.match_year}</TableCell>
                        <TableCell className={`font-medium ${match.is_home ? 'text-blue-600' : ''}`}>
                          {match.home_team_name}
                        </TableCell>
                        <TableCell className="text-center font-bold">
                          {match.status === 'completed'
                            ? `${match.home_score} - ${match.away_score}`
                            : '-'
                          }
                        </TableCell>
                        <TableCell className={`font-medium ${!match.is_home ? 'text-blue-600' : ''}`}>
                          {match.away_team_name}
                        </TableCell>
                        <TableCell>
                          {match.in_lineup ? (
                            <Badge variant="default" className="bg-green-600">In Lineup</Badge>
                          ) : (
                            <Badge variant="secondary">Not Selected</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={match.status === 'completed' ? 'default' : 'secondary'}>
                            {match.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'offers' && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Trophy className="h-5 w-5 mr-2" />
                Transfer Offers
              </CardTitle>
            </CardHeader>
            <CardContent>
              {offers.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>From Team</TableHead>
                      <TableHead>Transfer Fee</TableHead>
                      <TableHead>Annual Wage</TableHead>
                      <TableHead>Contract Length</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {offers.map((offer) => (
                      <TableRow key={offer.offer_ID}>
                        <TableCell className="font-medium">{offer.from_team_name}</TableCell>
                        <TableCell>${offer.offered_price?.toLocaleString()}</TableCell>
                        <TableCell>${offer.offered_wage?.toLocaleString()}/yr</TableCell>
                        <TableCell>{offer.contract_years} years</TableCell>
                        <TableCell>
                          <Badge variant={
                            offer.status === 'accepted' ? 'default' :
                              offer.status === 'rejected' ? 'destructive' :
                                'secondary'
                          }>
                            {offer.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {offer.status === 'pending' && (
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleRespondToOffer(offer.offer_ID, true)}>
                                Accept
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => handleRespondToOffer(offer.offer_ID, false)}>
                                Reject
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-gray-500">No transfer offers at the moment</p>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
