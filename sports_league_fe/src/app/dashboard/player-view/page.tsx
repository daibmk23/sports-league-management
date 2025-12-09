'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  User, Trophy, Calendar, Activity, Heart, AlertTriangle, 
  CheckCircle, XCircle, Clock, Target, TrendingUp, 
  ShieldAlert, CreditCard
} from 'lucide-react';
import { playerApi } from '@/lib/api-helpers';

interface PlayerProfile {
  player_ID: string;
  name: string;
  surname: string;
  position: string;
  age: number;
  nationality: string;
  team_name?: string;
  contract_end_date?: string;
  market_value: number;
  is_free_agent: boolean;
}

interface PlayerStats {
  season: string;
  matches_played: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes_played: number;
}

interface Injury {
  injury_ID: string;
  injury_type: string;
  start_day: number;
  start_month: number;
  start_year: number;
  end_day?: number;
  end_month?: number;
  end_year?: number;
  status: string;
  medical_notes?: string;
}

interface CardStatus {
  card_ID: string;
  card_type: 'yellow' | 'red';
  match_name: string;
  issue_day: number;
  issue_month: number;
  issue_year: number;
  is_active: boolean;
  suspension_end?: string;
}

interface Training {
  training_ID: string;
  training_day: number;
  training_month: number;
  training_year: number;
  training_time: string;
  focus_area: string;
  coach_name: string;
  invitation_status: 'pending' | 'accepted' | 'rejected';
}

interface Match {
  match_ID: string;
  home_team: string;
  away_team: string;
  match_day: number;
  match_month: number;
  match_year: number;
  match_time: string;
  is_selected: boolean;
}

interface Standing {
  position: number;
  team_name: string;
  played: number;
  points: number;
}

export default function PlayerDashboard() {
  const [activeTab, setActiveTab] = useState<'overview' | 'stats' | 'injuries' | 'cards' | 'training' | 'fixtures'>('overview');
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [cards, setCards] = useState<CardStatus[]>([]);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [fixtures, setFixtures] = useState<Match[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      const [profileData, statsData] = await Promise.all([
        playerApi.getProfile(),
        playerApi.getStats(),
      ]);
      setProfile(profileData.player || null);
      setStats(statsData.stats || null);
    } catch (err) {
      console.error('Failed to load profile:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (activeTab === 'injuries') {
      loadInjuries();
    } else if (activeTab === 'cards') {
      loadCards();
    } else if (activeTab === 'training') {
      loadTrainings();
    } else if (activeTab === 'fixtures') {
      loadFixturesAndStandings();
    }
  }, [activeTab]);

  const loadInjuries = async () => {
    try {
      const data = await playerApi.getInjuries();
      setInjuries(data.injuries || []);
    } catch (err) {
      console.error('Failed to load injuries:', err);
    }
  };

  const loadCards = async () => {
    try {
      const data = await playerApi.getCards();
      setCards(data.cards || []);
    } catch (err) {
      console.error('Failed to load cards:', err);
    }
  };

  const loadTrainings = async () => {
    try {
      const data = await playerApi.getTrainingInvitations();
      setTrainings(data.invitations || []);
    } catch (err) {
      console.error('Failed to load trainings:', err);
    }
  };

  const loadFixturesAndStandings = async () => {
    try {
      const [fixturesData, standingsData] = await Promise.all([
        playerApi.getFixtures(),
        playerApi.getStandings(),
      ]);
      setFixtures(fixturesData.matches || []);
      setStandings(standingsData.standings || []);
    } catch (err) {
      console.error('Failed to load fixtures:', err);
    }
  };

  const handleTrainingResponse = async (trainingId: string, accept: boolean) => {
    try {
      await playerApi.respondToTraining(trainingId, accept);
      await loadTrainings();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      alert(error.response?.data?.error || 'Failed to respond to training');
    }
  };

  const formatDate = (day: number, month: number, year: number) => {
    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);
  };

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
        <h1 className="text-3xl font-bold text-gray-900">Player Dashboard</h1>
        {profile && (
          <div className="flex items-center gap-4 mt-2">
            <Badge variant="outline" className="text-base px-3 py-1">
              {profile.name} {profile.surname}
            </Badge>
            {profile.team_name ? (
              <Badge variant="secondary" className="text-base px-3 py-1">
                {profile.team_name}
              </Badge>
            ) : (
              <Badge variant="destructive" className="text-base px-3 py-1">
                Free Agent
              </Badge>
            )}
          </div>
        )}
      </div>

      {/* Navigation Tabs */}
      <div className="flex gap-2 mb-6 border-b pb-4 flex-wrap">
        <Button
          variant={activeTab === 'overview' ? 'default' : 'outline'}
          onClick={() => setActiveTab('overview')}
        >
          <User className="w-4 h-4 mr-2" />
          Overview
        </Button>
        <Button
          variant={activeTab === 'stats' ? 'default' : 'outline'}
          onClick={() => setActiveTab('stats')}
        >
          <TrendingUp className="w-4 h-4 mr-2" />
          Statistics
        </Button>
        <Button
          variant={activeTab === 'injuries' ? 'default' : 'outline'}
          onClick={() => setActiveTab('injuries')}
        >
          <Heart className="w-4 h-4 mr-2" />
          Injuries
        </Button>
        <Button
          variant={activeTab === 'cards' ? 'default' : 'outline'}
          onClick={() => setActiveTab('cards')}
        >
          <CreditCard className="w-4 h-4 mr-2" />
          Cards
        </Button>
        <Button
          variant={activeTab === 'training' ? 'default' : 'outline'}
          onClick={() => setActiveTab('training')}
        >
          <Activity className="w-4 h-4 mr-2" />
          Training
        </Button>
        <Button
          variant={activeTab === 'fixtures' ? 'default' : 'outline'}
          onClick={() => setActiveTab('fixtures')}
        >
          <Calendar className="w-4 h-4 mr-2" />
          Fixtures
        </Button>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && profile && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Player Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-start gap-6">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="w-12 h-12 text-gray-400" />
                </div>
                <div className="flex-1 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Full Name</p>
                    <p className="font-medium">{profile.name} {profile.surname}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Position</p>
                    <Badge variant="outline">{profile.position}</Badge>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Age</p>
                    <p className="font-medium">{profile.age} years</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Nationality</p>
                    <p className="font-medium">{profile.nationality}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Market Value</p>
                    <p className="font-medium text-green-600">{formatMoney(profile.market_value)}</p>
                  </div>
                  {profile.contract_end_date && (
                    <div>
                      <p className="text-sm text-gray-500">Contract Until</p>
                      <p className="font-medium">{profile.contract_end_date}</p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          {stats && (
            <Card>
              <CardHeader>
                <CardTitle>Season Stats</CardTitle>
                <CardDescription>{stats.season}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Matches</span>
                    <span className="text-2xl font-bold">{stats.matches_played}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Goals</span>
                    <span className="text-2xl font-bold text-green-600">{stats.goals}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Assists</span>
                    <span className="text-2xl font-bold text-blue-600">{stats.assists}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Yellow Cards</span>
                    <span className="text-xl font-bold text-yellow-600">{stats.yellow_cards}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Red Cards</span>
                    <span className="text-xl font-bold text-red-600">{stats.red_cards}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Stats Tab */}
      {activeTab === 'stats' && stats && (
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-full">
                  <Target className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{stats.matches_played}</p>
                  <p className="text-sm text-gray-500">Matches Played</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-full">
                  <Trophy className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{stats.goals}</p>
                  <p className="text-sm text-gray-500">Goals Scored</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-full">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{stats.assists}</p>
                  <p className="text-sm text-gray-500">Assists</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gray-100 rounded-full">
                  <Clock className="w-6 h-6 text-gray-600" />
                </div>
                <div>
                  <p className="text-3xl font-bold">{stats.minutes_played}</p>
                  <p className="text-sm text-gray-500">Minutes Played</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Injuries Tab */}
      {activeTab === 'injuries' && (
        <Card>
          <CardHeader>
            <CardTitle>Injury History</CardTitle>
            <CardDescription>Your injury records</CardDescription>
          </CardHeader>
          <CardContent>
            {injuries.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Heart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No injuries recorded</p>
                <p className="text-sm mt-1">Stay healthy!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {injuries.map((injury) => (
                  <div
                    key={injury.injury_ID}
                    className={`p-4 border rounded-lg ${
                      injury.status === 'active' ? 'border-red-200 bg-red-50' : 'border-gray-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <AlertTriangle className={`w-5 h-5 ${
                            injury.status === 'active' ? 'text-red-500' : 'text-gray-400'
                          }`} />
                          <span className="font-semibold">{injury.injury_type}</span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          Started: {formatDate(injury.start_day, injury.start_month, injury.start_year)}
                          {injury.end_day && ` - Ended: ${formatDate(injury.end_day, injury.end_month!, injury.end_year!)}`}
                        </p>
                        {injury.medical_notes && (
                          <p className="text-sm text-gray-600 mt-2 italic">
                            &ldquo;{injury.medical_notes}&rdquo;
                          </p>
                        )}
                      </div>
                      <Badge variant={injury.status === 'active' ? 'destructive' : 'secondary'}>
                        {injury.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Cards Tab */}
      {activeTab === 'cards' && (
        <Card>
          <CardHeader>
            <CardTitle>Card History</CardTitle>
            <CardDescription>Yellow and red cards received</CardDescription>
          </CardHeader>
          <CardContent>
            {cards.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <ShieldAlert className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No cards received</p>
                <p className="text-sm mt-1">Keep playing fair!</p>
              </div>
            ) : (
              <div className="space-y-4">
                {cards.map((card) => (
                  <div
                    key={card.card_ID}
                    className={`p-4 border rounded-lg flex items-center justify-between ${
                      card.card_type === 'red' ? 'border-red-200 bg-red-50' : 'border-yellow-200 bg-yellow-50'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-12 rounded ${
                        card.card_type === 'red' ? 'bg-red-500' : 'bg-yellow-400'
                      }`}></div>
                      <div>
                        <p className="font-semibold capitalize">{card.card_type} Card</p>
                        <p className="text-sm text-gray-500">
                          {card.match_name} • {formatDate(card.issue_day, card.issue_month, card.issue_year)}
                        </p>
                        {card.is_active && card.suspension_end && (
                          <p className="text-sm text-red-600 mt-1">
                            Suspended until: {card.suspension_end}
                          </p>
                        )}
                      </div>
                    </div>
                    {card.is_active && (
                      <Badge variant="destructive">Active Suspension</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Training Tab */}
      {activeTab === 'training' && (
        <Card>
          <CardHeader>
            <CardTitle>Training Invitations</CardTitle>
            <CardDescription>Respond to training sessions from your coach</CardDescription>
          </CardHeader>
          <CardContent>
            {trainings.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Activity className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No training invitations</p>
              </div>
            ) : (
              <div className="space-y-4">
                {trainings.map((training) => (
                  <div
                    key={training.training_ID}
                    className="p-4 border rounded-lg"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <Activity className="w-5 h-5 text-blue-600" />
                          <span className="font-semibold capitalize">{training.focus_area} Training</span>
                        </div>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(training.training_day, training.training_month, training.training_year)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {training.training_time}
                          </span>
                          <span>Coach: {training.coach_name}</span>
                        </div>
                      </div>
                      
                      {training.invitation_status === 'pending' ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleTrainingResponse(training.training_ID, true)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Accept
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleTrainingResponse(training.training_ID, false)}
                            className="border-red-300 text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Decline
                          </Button>
                        </div>
                      ) : (
                        <Badge variant={training.invitation_status === 'accepted' ? 'default' : 'secondary'}>
                          {training.invitation_status === 'accepted' ? (
                            <>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Accepted
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3 mr-1" />
                              Declined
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

      {/* Fixtures Tab */}
      {activeTab === 'fixtures' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Fixtures */}
          <Card>
            <CardHeader>
              <CardTitle>Upcoming Fixtures</CardTitle>
              <CardDescription>Your team&apos;s upcoming matches</CardDescription>
            </CardHeader>
            <CardContent>
              {fixtures.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No upcoming fixtures</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {fixtures.map((match) => (
                    <div
                      key={match.match_ID}
                      className="p-4 border rounded-lg"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold">
                            {match.home_team} vs {match.away_team}
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            {formatDate(match.match_day, match.match_month, match.match_year)} at {match.match_time}
                          </p>
                        </div>
                        {match.is_selected && (
                          <Badge className="bg-green-500">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            In Lineup
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Standings */}
          <Card>
            <CardHeader>
              <CardTitle>League Standings</CardTitle>
              <CardDescription>Current league table</CardDescription>
            </CardHeader>
            <CardContent>
              {standings.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Trophy className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No standings available</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {standings.slice(0, 10).map((team) => (
                    <div
                      key={team.team_name}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        profile?.team_name === team.team_name ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                          team.position === 1 ? 'bg-yellow-400 text-yellow-900' :
                          team.position <= 3 ? 'bg-gray-300 text-gray-700' :
                          'bg-gray-200 text-gray-600'
                        }`}>
                          {team.position}
                        </span>
                        <span className={`font-medium ${
                          profile?.team_name === team.team_name ? 'text-blue-700' : ''
                        }`}>
                          {team.team_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-gray-500">{team.played} played</span>
                        <span className="font-bold text-lg">{team.points} pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
