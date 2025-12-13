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
  User, Calendar, Activity, Trophy, LogOut, AlertCircle, CheckCircle
} from 'lucide-react';
import { playerApi } from '@/lib/api-helpers';

interface PlayerProfile {
  player_ID: string;
  user_name: string;
  email: string;
  position: string;
  jersey_number: number;
  nationality: string;
  age: number;
  market_value: string;
  is_injured: number;
  injury_description: string | null;
  is_suspended: number;
  team_name: string;
  league_name: string;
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
}

interface Offer {
  offer_ID: string;
  from_team_name: string;
  offered_price: string;
  offered_wage: string;
  status: string;
}

export default function PlayerDashboard() {
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'profile' | 'trainings' | 'matches' | 'offers'>('profile');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const dashRes = await playerApi.getDashboard();
      setProfile(dashRes.player || null);

      const trainingRes = await playerApi.getTrainings();
      setTrainings(trainingRes.trainings || []);

      const matchRes = await playerApi.getMatches();
      setMatches(matchRes.matches || []);

      const offerRes = await playerApi.getTransferOffers();
      setOffers(offerRes.offers || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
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

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Player Dashboard</h1>
            {profile && (
              <p className="text-sm text-gray-500">{profile.user_name} - {profile.team_name}</p>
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

        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === 'profile' ? 'default' : 'outline'}
            onClick={() => setActiveTab('profile')}
          >
            <User className="h-4 w-4 mr-2" />
            Profile
          </Button>
          <Button
            variant={activeTab === 'trainings' ? 'default' : 'outline'}
            onClick={() => setActiveTab('trainings')}
          >
            <Activity className="h-4 w-4 mr-2" />
            Trainings
          </Button>
          <Button
            variant={activeTab === 'matches' ? 'default' : 'outline'}
            onClick={() => setActiveTab('matches')}
          >
            <Calendar className="h-4 w-4 mr-2" />
            Matches
          </Button>
          <Button
            variant={activeTab === 'offers' ? 'default' : 'outline'}
            onClick={() => setActiveTab('offers')}
          >
            <Trophy className="h-4 w-4 mr-2" />
            Offers
            {offers.filter(o => o.status === 'pending').length > 0 && (
              <Badge className="ml-2" variant="destructive">
                {offers.filter(o => o.status === 'pending').length}
              </Badge>
            )}
          </Button>
        </div>

        {activeTab === 'profile' && profile && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Player Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Name</span>
                  <span className="font-medium">{profile.user_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Position</span>
                  <span className="font-medium">{profile.position}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Jersey Number</span>
                  <span className="font-medium">#{profile.jersey_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Age</span>
                  <span className="font-medium">{profile.age}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Nationality</span>
                  <span className="font-medium">{profile.nationality}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Market Value</span>
                  <span className="font-medium">€{parseInt(profile.market_value).toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-500">Team</span>
                  <span className="font-medium">{profile.team_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">League</span>
                  <span className="font-medium">{profile.league_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Health Status</span>
                  {profile.is_injured ? (
                    <Badge variant="destructive">Injured</Badge>
                  ) : (
                    <Badge variant="default">Fit</Badge>
                  )}
                </div>
                {profile.is_injured && profile.injury_description && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Injury</span>
                    <span className="text-red-500">{profile.injury_description}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500">Suspension</span>
                  {profile.is_suspended ? (
                    <Badge variant="destructive">Suspended</Badge>
                  ) : (
                    <Badge variant="default">None</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'trainings' && (
          <Card>
            <CardHeader>
              <CardTitle>Training Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              {trainings.length === 0 ? (
                <p className="text-gray-500">No training invitations</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {trainings.map((training) => (
                      <TableRow key={training.participation_ID}>
                        <TableCell>
                          {training.day}/{training.month}/{training.year}
                        </TableCell>
                        <TableCell>{training.training_type}</TableCell>
                        <TableCell>{training.training_time}</TableCell>
                        <TableCell>{training.duration_minutes} min</TableCell>
                        <TableCell>
                          <Badge variant={
                            training.status === 'attending' ? 'default' :
                            training.status === 'not_attending' ? 'destructive' :
                            'secondary'
                          }>
                            {training.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {training.status === 'invited' && (
                            <div className="flex gap-2">
                              <Button 
                                size="sm" 
                                onClick={() => handleRespondToTraining(training.participation_ID, true)}
                              >
                                Attend
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleRespondToTraining(training.participation_ID, false)}
                              >
                                Decline
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'matches' && (
          <Card>
            <CardHeader>
              <CardTitle>Team Matches</CardTitle>
            </CardHeader>
            <CardContent>
              {matches.length === 0 ? (
                <p className="text-gray-500">No matches scheduled</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Home</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Away</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.map((match) => (
                      <TableRow key={match.match_ID}>
                        <TableCell>
                          {match.match_day}/{match.match_month}/{match.match_year}
                        </TableCell>
                        <TableCell className="font-medium">{match.home_team_name}</TableCell>
                        <TableCell>
                          {match.status === 'completed' 
                            ? `${match.home_score} - ${match.away_score}`
                            : '-'
                          }
                        </TableCell>
                        <TableCell className="font-medium">{match.away_team_name}</TableCell>
                        <TableCell>
                          <Badge variant={
                            match.status === 'completed' ? 'default' :
                            match.status === 'in_progress' ? 'destructive' :
                            'secondary'
                          }>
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
              <CardTitle>Transfer Offers</CardTitle>
            </CardHeader>
            <CardContent>
              {offers.length === 0 ? (
                <p className="text-gray-500">No transfer offers</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>From Team</TableHead>
                      <TableHead>Offered Price</TableHead>
                      <TableHead>Offered Wage</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {offers.map((offer) => (
                      <TableRow key={offer.offer_ID}>
                        <TableCell className="font-medium">{offer.from_team_name}</TableCell>
                        <TableCell>€{parseInt(offer.offered_price).toLocaleString()}</TableCell>
                        <TableCell>€{parseInt(offer.offered_wage).toLocaleString()}/week</TableCell>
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
                              <Button 
                                size="sm" 
                                onClick={() => handleRespondToOffer(offer.offer_ID, true)}
                              >
                                Accept
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleRespondToOffer(offer.offer_ID, false)}
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
