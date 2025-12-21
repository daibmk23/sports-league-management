'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Users, Calendar, ShoppingCart, LogOut, AlertCircle, CheckCircle,
  DollarSign, Trophy, TrendingUp, UserPlus, UserMinus, Send, X, Tag, Check
} from 'lucide-react';
import { coachApi, adminApi } from '@/lib/api-helpers';

interface Player {
  player_ID: string;
  user_name: string;
  position: string;
  jersey_number: number;
  nationality: string;
  age: number;
  market_value: number;
  wage: number;
  is_injured: boolean;
  is_suspended: boolean;
  is_listed: boolean;
  injury_description?: string;
  injury_recovery_day?: number;
  injury_recovery_month?: number;
  injury_recovery_year?: number;
  match_week?: number;
  end_day?: number;
  end_month?: number;
  end_year?: number;
  suspended_until_match?: string;
}

interface Match {
  match_ID: string;
  home_team_name: string;
  away_team_name: string;
  match_day: number;
  match_month: number;
  match_year: number;
  match_week?: number;
  status: string;
  is_home: boolean;
  team_side?: string;
  home_lineup_submitted: boolean;
  away_lineup_submitted: boolean;
  stadium_name?: string;
  stadium_city?: string;
  referee_name?: string;
  home_score?: number;
  away_score?: number;
}

interface MarketPlayer {
  player_ID: string;
  listing_ID?: string;
  listed_by_team_ID?: string;
  player_name: string;
  position: string;
  age: number;
  market_value: number;
  asking_price: number;
  current_team_name: string;
  nationality: string;
}

interface Standing {
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  position: number;
}

interface Training {
  training_ID: string;
  training_day: number;
  training_month: number;
  training_year: number;
  training_time: string;
  training_type: string;
  description: string;
  duration_minutes: number;
  status: string;
  is_cancelled?: boolean;
  total_invited?: number;
  accepted_count?: number;
  declined_count?: number;
  no_response_count?: number;
  participants?: TrainingParticipant[];
}

interface TrainingParticipant {
  participation_ID: string;
  player_ID: string;
  user_name: string;
  position: string;
  status: string;
}

export default function CoachDashboard() {
  const [squad, setSquad] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [marketPlayers, setMarketPlayers] = useState<MarketPlayer[]>([]);
  const [standings, setStandings] = useState<Standing[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [unavailablePlayers, setUnavailablePlayers] = useState<any[]>([]);
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  const [viewLineupMatch, setViewLineupMatch] = useState<Match | null>(null);
  const [viewLineupData, setViewLineupData] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'squad' | 'matches' | 'market' | 'training' | 'clearance'>('overview');

  // Training state
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [showCreateTraining, setShowCreateTraining] = useState(false);
  const [newTrainingDate, setNewTrainingDate] = useState('');
  const [newTrainingTime, setNewTrainingTime] = useState('10:00');
  const [newTrainingType, setNewTrainingType] = useState('General');
  const [newTrainingDescription, setNewTrainingDescription] = useState('');
  const [newTrainingDuration, setNewTrainingDuration] = useState('90');
  const [selectedTrainingPlayers, setSelectedTrainingPlayers] = useState<string[]>([]);
  const [expandedTraining, setExpandedTraining] = useState<string | null>(null);

  // Invite specific players (inline)
  const [inviteTrainingId, setInviteTrainingId] = useState<string | null>(null);
  const [specificInvitePlayers, setSpecificInvitePlayers] = useState<string[]>([]);

  const [user, setUser] = useState<any>(null);
  const [teamBudget, setTeamBudget] = useState<number>(0);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);

  // Sell player modal
  const [sellModalPlayer, setSellModalPlayer] = useState<Player | null>(null);
  const [sellPrice, setSellPrice] = useState('');

  // Buy player modal
  const [buyModalPlayer, setBuyModalPlayer] = useState<MarketPlayer | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerWage, setOfferWage] = useState('');
  const [contractEndDate, setContractEndDate] = useState('');

  // Incoming offers (for players I listed for sale)
  const [incomingOffers, setIncomingOffers] = useState<any[]>([]);

  // Transfer activities log
  const [transferActivities, setTransferActivities] = useState<any[]>([]);
  const [activityCategory, setActivityCategory] = useState<'all' | 'bought' | 'sold'>('all');

  // Outgoing offers (my pending offers on other players)
  const [outgoingOffers, setOutgoingOffers] = useState<any[]>([]);
  const [viewOfferPlayer, setViewOfferPlayer] = useState<any>(null);

  // Transfer window status
  const [transferWindowStatus, setTransferWindowStatus] = useState<any>(null);

  // Clearance requests state
  const [injuredPlayersForClearance, setInjuredPlayersForClearance] = useState<any[]>([]);
  const [matchesForClearance, setMatchesForClearance] = useState<any[]>([]);
  const [myClearanceRequests, setMyClearanceRequests] = useState<any[]>([]);
  const [clearancePlayerId, setClearancePlayerId] = useState('');
  const [clearanceMatchId, setClearanceMatchId] = useState('');
  const [clearanceReason, setClearanceReason] = useState('');

  // Modal error state (for displaying errors inside modals)
  const [modalError, setModalError] = useState<string>('');

  useEffect(() => {
    const storedUser = localStorage.getItem('sport_league_user');
    if (storedUser) {
      const u = JSON.parse(storedUser);
      // Check if user is a coach before loading data
      const role = (u.role || '').toString().toLowerCase();
      if (role !== 'coach') {
        // Not a coach - don't load data, layout will redirect
        return;
      }
      setUser(u);
      loadData();
    }
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      // Load dashboard first to get team info and budget
      const dashboardRes = await coachApi.getDashboard();
      if (dashboardRes.coach) {
        setTeamBudget(dashboardRes.team_budget || dashboardRes.coach.budget || 0);
        // Update user with team info INCLUDING team_ID
        setUser((prev: any) => ({
          ...prev,
          team_ID: dashboardRes.coach.team_ID,  // Critical for marketplace filtering!
          role_data: {
            ...prev?.role_data,
            team_ID: dashboardRes.coach.team_ID,
            team_name: dashboardRes.coach.team_name,
            budget: dashboardRes.team_budget || dashboardRes.coach.budget || 0
          }
        }));
      }

      const squadRes = await coachApi.getSquad();
      setSquad(squadRes.squad || []);

      const matchesRes = await coachApi.getMatches();
      // Normalize matches: backend returns team_side as 'home'/'away', frontend expects is_home boolean
      const normalizedMatches = (matchesRes.matches || []).map((m: any) => ({
        ...m,
        is_home: m.team_side === 'home' || m.is_home === true,
      }));
      setMatches(normalizedMatches);

      const marketRes = await coachApi.getMarket();
      setMarketPlayers(marketRes.listings || []);

      // Load trainings
      try {
        const trainingsRes = await coachApi.getTrainings();
        setTrainings(trainingsRes.trainings || []);
      } catch (trainErr) {
        console.error('Failed to load trainings:', trainErr);
      }

      // Load system date
      try {
        const appState = await adminApi.getAppState();
        setSystemDate({
          day: appState.day,
          month: appState.month,
          year: appState.year
        });
      } catch (dateErr) {
        console.error('Failed to load system date:', dateErr);
      }

      // Load incoming offers for listed players
      try {
        const offersRes = await coachApi.getIncomingOffers();
        setIncomingOffers(offersRes.offers || []);
      } catch (offersErr) {
        console.error('Failed to load incoming offers:', offersErr);
      }

      // Load transfer activities
      try {
        const activitiesRes = await coachApi.getMyActivities();
        setTransferActivities(activitiesRes.activities || []);
      } catch (actErr) {
        console.error('Failed to load transfer activities:', actErr);
      }

      // Load outgoing offers (my pending offers)
      try {
        const outgoingRes = await coachApi.getOutgoingOffers();
        setOutgoingOffers(outgoingRes.offers || []);
      } catch (outErr) {
        console.error('Failed to load outgoing offers:', outErr);
      }

      // Load transfer window status
      try {
        const transferRes = await coachApi.getTransferWindowStatus();
        setTransferWindowStatus(transferRes);
      } catch (transferErr) {
        console.error('Failed to load transfer status:', transferErr);
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Clearance request handlers
  const loadClearanceData = async () => {
    try {
      const [injuredRes, matchesRes, requestsRes] = await Promise.all([
        coachApi.getInjuredPlayersForClearance(),
        coachApi.getMatchesForClearance(),
        coachApi.getMyClearanceRequests(),
      ]);
      setInjuredPlayersForClearance(injuredRes.players || []);
      setMatchesForClearance(matchesRes.matches || []);
      setMyClearanceRequests(requestsRes.requests || []);
    } catch (err) {
      console.error('Failed to load clearance data:', err);
    }
  };

  const handleRequestClearance = async () => {
    if (!clearancePlayerId || !clearanceMatchId) {
      setError('Please select a player and a match');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.requestClearance(clearancePlayerId, clearanceMatchId, clearanceReason);
      setSuccess('Clearance request submitted successfully');
      setClearancePlayerId('');
      setClearanceMatchId('');
      setClearanceReason('');
      await loadClearanceData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit clearance request');
    }
  };

  // Training handlers
  const loadTrainings = async () => {
    try {
      const trainingsRes = await coachApi.getTrainings();
      setTrainings(trainingsRes.trainings || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load trainings');
    }
  };

  const handleCreateTraining = async () => {
    if (!newTrainingDate) {
      setError('Please select a date for the training');
      return;
    }

    const [year, month, day] = newTrainingDate.split('-').map(Number);

    setError('');
    setSuccess('');
    try {
      await coachApi.createTraining({
        training_day: day,
        training_month: month,
        training_year: year,
        training_time: newTrainingTime,
        training_type: newTrainingType,
        description: newTrainingDescription,
        duration_minutes: parseInt(newTrainingDuration),
        player_ids: selectedTrainingPlayers,
      });
      setSuccess('Training session created successfully!');
      setShowCreateTraining(false);
      setNewTrainingDate('');
      setNewTrainingTime('10:00');
      setNewTrainingType('General');
      setNewTrainingDescription('');
      setNewTrainingDuration('90');
      setSelectedTrainingPlayers([]);
      loadTrainings();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create training');
    }
  };

  const handleLoadTrainingParticipants = async (trainingId: string) => {
    if (expandedTraining === trainingId) {
      // Toggle off
      setExpandedTraining(null);
      return;
    }
    try {
      const response = await coachApi.getTraining(trainingId);
      // Update the training in the list with its participants
      setTrainings(prev => prev.map(t =>
        t.training_ID === trainingId
          ? { ...t, participants: response.participants || [] }
          : t
      ));
      setExpandedTraining(trainingId);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load participants');
    }
  };

  const handleInviteAllPlayers = async (trainingId: string) => {
    const availablePlayerIds = squad.filter(p => !p.is_injured && !p.is_suspended).map(p => p.player_ID);
    if (availablePlayerIds.length === 0) {
      setError('No available players to invite');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.invitePlayersToTraining(trainingId, availablePlayerIds);
      setSuccess('All available players invited');
      loadTrainings();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to invite players');
    }
  };



  const handleInviteSpecificPlayers = async () => {
    if (!inviteTrainingId || specificInvitePlayers.length === 0) {
      setError('Please select at least one player');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.invitePlayersToTraining(inviteTrainingId, specificInvitePlayers);
      setSuccess(`${specificInvitePlayers.length} player(s) invited to training`);
      setInviteTrainingId(null);
      setSpecificInvitePlayers([]);
      loadTrainings();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to invite players');
    }
  };

  const toggleSpecificInvitePlayer = (playerId: string) => {
    if (specificInvitePlayers.includes(playerId)) {
      setSpecificInvitePlayers(specificInvitePlayers.filter(id => id !== playerId));
    } else {
      setSpecificInvitePlayers([...specificInvitePlayers, playerId]);
    }
  };

  const toggleTrainingPlayerSelection = (playerId: string) => {
    if (selectedTrainingPlayers.includes(playerId)) {
      setSelectedTrainingPlayers(selectedTrainingPlayers.filter(id => id !== playerId));
    } else {
      setSelectedTrainingPlayers([...selectedTrainingPlayers, playerId]);
    }
  };

  const handleSelectMatchForLineup = async (match: Match) => {
    // If clicking the same match, toggle off
    if (selectedMatch?.match_ID === match.match_ID) {
      setSelectedMatch(null);
      setSelectedLineup([]);
      setAvailablePlayers([]);
      setUnavailablePlayers([]);
      return;
    }

    setSelectedMatch(match);
    setSelectedLineup([]);
    try {
      const res = await coachApi.getAvailablePlayers(match.match_ID);
      // Backend returns { available: [...], unavailable: [...] }
      setAvailablePlayers(res.available || res.players || []);
      setUnavailablePlayers(res.unavailable || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load available players');
    }
  };

  const togglePlayerInLineup = (playerId: string) => {
    if (selectedLineup.includes(playerId)) {
      setSelectedLineup(selectedLineup.filter(id => id !== playerId));
    } else if (selectedLineup.length < 5) {
      setSelectedLineup([...selectedLineup, playerId]);
    }
  };

  const handleViewLineup = async (match: Match) => {
    setError('');
    try {
      // Get token from user object (same as api.ts interceptor)
      const userJson = localStorage.getItem('sport_league_user');
      let token = '';
      if (userJson) {
        try {
          const user = JSON.parse(userJson);
          token = user.token || '';
        } catch (e) {
          console.error('Error parsing user token', e);
        }
      }

      const res = await fetch(`http://localhost:8000/api/coach/matches/${match.match_ID}/lineup/view`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch lineup');

      setViewLineupMatch(match);
      setViewLineupData(data.lineup || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSubmitLineup = async () => {
    if (!selectedMatch) return;
    if (selectedLineup.length !== 5) {
      setError('You must select exactly 5 players');
      return;
    }
    setError('');
    setSuccess('');
    try {
      await coachApi.submitLineup(selectedMatch.match_ID, selectedLineup);
      setSuccess('Lineup submitted successfully!');
      setSelectedMatch(null);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit lineup');
    }
  };

  const handleSellPlayer = () => {
    if (!sellModalPlayer || !sellPrice) return;
    setError('');
    setSuccess('');
    coachApi.listPlayer(sellModalPlayer.player_ID, parseInt(sellPrice))
      .then(() => {
        setSuccess(`${sellModalPlayer.user_name} listed for sale at $${sellPrice}`);
        setSellModalPlayer(null);
        setSellPrice('');
        loadData();
      })
      .catch((err: any) => {
        setError(err.response?.data?.error || 'Failed to list player');
      });
  };

  const handleUnlistPlayer = async (playerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.unlistPlayer(playerId);
      setSuccess(`Player removed from market`);
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to unlist player');
    }
  };

  const handleMakeOffer = () => {
    if (!buyModalPlayer || !offerPrice || !offerWage || !contractEndDate) {
      setModalError('Please fill in all fields');
      return;
    }
    setModalError('');
    setError('');
    setSuccess('');

    // Parse the contract end date manually to avoid timezone issues
    const [endYear, endMonth, endDay] = contractEndDate.split('-').map(Number);

    coachApi.makeOfferWithDates(
      buyModalPlayer.player_ID,
      parseFloat(offerPrice),
      parseFloat(offerWage),
      endDay,
      endMonth,
      endYear,
      buyModalPlayer.listing_ID
    )
      .then(() => {
        setSuccess(`Offer sent for ${buyModalPlayer.player_name}`);
        setBuyModalPlayer(null);
        setOfferPrice('');
        setOfferWage('');
        setContractEndDate('');
        setModalError('');
        loadData();
      })
      .catch((err: any) => {
        setModalError(err.response?.data?.error || 'Failed to make offer');
      });
  };

  const handleAcceptIncomingOffer = async (offerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.respondToOffer(offerId, true);
      setSuccess('Offer accepted! Transfer completed.');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to accept offer');
    }
  };

  const handleRejectIncomingOffer = async (offerId: string) => {
    setError('');
    setSuccess('');
    try {
      await coachApi.respondToOffer(offerId, false);
      setSuccess('Offer rejected.');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to reject offer');
    }
  };

  const getPlayerAvailability = (player: Player) => {
    if (player.is_injured) {
      const recoveryDate = player.injury_recovery_day && player.injury_recovery_month && player.injury_recovery_year
        ? `${player.injury_recovery_day}/${player.injury_recovery_month}/${player.injury_recovery_year}`
        : 'Unknown';
      return { available: false, reason: `Injured (${player.injury_description || 'Unknown injury'}) - Recovery: ${recoveryDate}` };
    }
    if (player.is_suspended) {
      const matchDate = player.suspended_until_match || 'next match';
      return { available: false, reason: `Suspended (Red Card) - Cannot play in match on ${matchDate}` };
    }
    return { available: true, reason: '' };
  };

  // Check if training date is in the past based on system date
  const isTrainingCompleted = (training: Training) => {
    if (!systemDate) return false;
    const trainingDate = new Date(training.training_year, training.training_month - 1, training.training_day);
    const sysDate = new Date(systemDate.year, systemDate.month - 1, systemDate.day);
    return trainingDate < sysDate;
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

  // Filter matches - show all scheduled or pending matches, plus show completed ones in a separate view
  const upcomingMatches = matches.filter(m => m.status === 'scheduled' || m.status === 'lineup_pending' || !m.status).slice(0, 5);
  const completedMatches = matches.filter(m => m.status === 'completed');
  const allMatches = matches; // Keep reference to all matches for the matches tab
  const myPosition = standings.findIndex(s => s.team_name === user?.role_data?.team_name) + 1;

  // Find the next match allowed for lineup submission
  // Rule: Coach can only submit lineup for the immediate next match after the last finalized (completed) match
  // If no matches completed, only the first upcoming match is allowed
  const getNextAllowedMatchId = (): string | null => {
    // Sort all matches by date
    const sortedMatches = [...matches].sort((a, b) => {
      const dateA = new Date(a.match_year, a.match_month - 1, a.match_day);
      const dateB = new Date(b.match_year, b.match_month - 1, b.match_day);
      return dateA.getTime() - dateB.getTime();
    });
    
    // Find the last completed match
    let lastCompletedIndex = -1;
    for (let i = sortedMatches.length - 1; i >= 0; i--) {
      if (sortedMatches[i].status === 'completed') {
        lastCompletedIndex = i;
        break;
      }
    }
    
    // The next match after the last completed one is the allowed one
    // If no match is completed, the first match is allowed
    const nextMatchIndex = lastCompletedIndex + 1;
    if (nextMatchIndex < sortedMatches.length && sortedMatches[nextMatchIndex].status !== 'completed') {
      return sortedMatches[nextMatchIndex].match_ID;
    }
    
    return null;
  };
  
  const nextAllowedMatchId = getNextAllowedMatchId();
  
  // Helper to check if lineup submission is allowed for a match
  const isLineupSubmissionAllowed = (matchId: string): boolean => {
    return matchId === nextAllowedMatchId;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Coach Dashboard</h1>
            {systemDate && (
              <p className="text-sm text-gray-500">
                System Date: {systemDate.day}/{systemDate.month}/{systemDate.year}
              </p>
            )}
            {user?.role_data?.team_name && (
              <div className="flex items-center gap-4 text-sm text-gray-600 mt-1">
                <span className="font-medium">{user.role_data.team_name}</span>
                <span className="flex items-center gap-1">
                  <DollarSign className="h-4 w-4" />
                  Budget: ${teamBudget?.toLocaleString() || '0'}
                </span>
                {myPosition > 0 && (
                  <Badge variant="outline">League Position: {myPosition}</Badge>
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

        <div className="flex gap-2 mb-4 flex-wrap">
          <Button variant={activeTab === 'overview' ? 'default' : 'outline'} onClick={() => setActiveTab('overview')}>Overview</Button>
          <Button variant={activeTab === 'squad' ? 'default' : 'outline'} onClick={() => setActiveTab('squad')}>My Squad</Button>
          <Button variant={activeTab === 'matches' ? 'default' : 'outline'} onClick={() => setActiveTab('matches')}>Matches</Button>
          <Button variant={activeTab === 'market' ? 'default' : 'outline'} onClick={() => setActiveTab('market')}>Transfer Market</Button>
          <Button variant={activeTab === 'training' ? 'default' : 'outline'} onClick={() => setActiveTab('training')}>Training</Button>
          <Button variant={activeTab === 'clearance' ? 'default' : 'outline'} onClick={() => { setActiveTab('clearance'); loadClearanceData(); }}>
            Injury Clearance
            {squad.filter(p => p.is_injured).length > 0 && (
              <Badge variant="destructive" className="ml-2">{squad.filter(p => p.is_injured).length}</Badge>
            )}
          </Button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Lineup Selection Panel - Shows when a match is selected */}
            {selectedMatch && (
              <Card className="border-2 border-blue-500">
                <CardHeader className="bg-blue-50">
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center">
                      <Users className="h-5 w-5 mr-2" />
                      Submit Lineup: {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
                    </span>
                    <Button variant="outline" size="sm" onClick={() => { setSelectedMatch(null); setSelectedLineup([]); setAvailablePlayers([]); }}>
                      <X className="h-4 w-4 mr-1" /> Close
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="mb-4 p-3 bg-blue-50 rounded flex justify-between items-center">
                    <p className="text-sm font-medium">Selected: {selectedLineup.length}/5 players</p>
                    <Button
                      onClick={handleSubmitLineup}
                      disabled={selectedLineup.length !== 5}
                      size="sm"
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Submit Lineup
                    </Button>
                  </div>
                  {availablePlayers.length > 0 || unavailablePlayers.length > 0 ? (
                    <div className="space-y-4">
                      {/* Available Players */}
                      <div>
                        <p className="text-sm font-medium text-green-600 mb-2">✅ Available Players ({availablePlayers.length})</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                          {availablePlayers.map((player) => {
                            const isSelected = selectedLineup.includes(player.player_ID);
                            return (
                              <div
                                key={player.player_ID}
                                className={`p-3 border rounded-lg transition-all cursor-pointer ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'}`}
                                onClick={() => togglePlayerInLineup(player.player_ID)}
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="font-medium text-sm">{player.user_name}</p>
                                    <p className="text-xs text-gray-500">{player.position}</p>
                                  </div>
                                  {isSelected && <CheckCircle className="h-5 w-5 text-blue-500" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Unavailable Players */}
                      {unavailablePlayers.length > 0 && (
                        <div>
                          <p className="text-sm font-medium text-red-600 mb-2">❌ Unavailable Players ({unavailablePlayers.length})</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                            {unavailablePlayers.map((player) => {
                              const reasons = player.unavailable_reasons || [];
                              const isContractExpired = reasons.some((r: string) => r.toLowerCase().includes('contract'));
                              const isSuspended = reasons.some((r: string) => r.toLowerCase().includes('suspended'));
                              const isInjured = reasons.some((r: string) => r.toLowerCase().includes('injured'));
                              const isListed = reasons.some((r: string) => r.toLowerCase().includes('listed'));

                              return (
                                <div
                                  key={player.player_ID}
                                  className="p-3 border border-red-200 bg-red-50 rounded-lg opacity-60 cursor-not-allowed"
                                  title={reasons.join(', ')}
                                >
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <p className="font-medium text-sm line-through text-gray-500">{player.user_name}</p>
                                      <p className="text-xs text-gray-500">{player.position}</p>
                                    </div>
                                    <Badge variant="destructive" className="text-xs">
                                      {isContractExpired ? '📄 Contract Expires' :
                                        isSuspended ? '🟥 Red Card' :
                                          isInjured ? '🏥 Injured' :
                                            isListed ? '💰 For Sale' : '❌'}
                                    </Badge>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-4">Loading available players...</p>
                  )}
                </CardContent>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calendar className="h-5 w-5 mr-2" />
                    Upcoming Matches
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {upcomingMatches.length > 0 ? (
                    <div className="space-y-3">
                      {upcomingMatches.map((match) => {
                        const needsLineup = (match.is_home && !match.home_lineup_submitted) ||
                          (!match.is_home && !match.away_lineup_submitted);
                        const isCurrentlySelected = selectedMatch?.match_ID === match.match_ID;
                        const canSubmitLineup = isLineupSubmissionAllowed(match.match_ID);

                        return (
                          <div
                            key={match.match_ID}
                            className={`p-3 border rounded-lg ${isCurrentlySelected ? 'border-blue-500 bg-blue-50' : ''}`}
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="font-medium">{match.home_team_name} vs {match.away_team_name}</span>
                              <Badge variant={match.status === 'lineup_pending' ? 'destructive' : 'secondary'}>
                                {match.status || 'scheduled'}
                              </Badge>
                            </div>
                            <div className="text-sm text-gray-500 mb-2">
                              {match.match_day}/{match.match_month}/{match.match_year}
                              {match.stadium_name && ` • ${match.stadium_name}`}
                            </div>
                            {needsLineup && canSubmitLineup && (
                              <Button
                                size="sm"
                                variant={isCurrentlySelected ? 'default' : 'outline'}
                                onClick={() => handleSelectMatchForLineup(match)}
                              >
                                {isCurrentlySelected ? 'Selecting Lineup...' : 'Submit Lineup'}
                              </Button>
                            )}
                            {needsLineup && !canSubmitLineup && (
                              <Badge variant="outline" className="text-gray-500">
                                <AlertCircle className="h-3 w-3 mr-1" /> Awaiting previous match finalization
                              </Badge>
                            )}
                            {!needsLineup && (
                              <Badge variant="default" className="bg-green-500">
                                <CheckCircle className="h-3 w-3 mr-1" /> Lineup Submitted
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-gray-500">
                      {matches.length === 0
                        ? 'No matches found. The season may not have started yet.'
                        : 'No upcoming matches - all matches have been played.'}
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Users className="h-5 w-5 mr-2" />
                    Squad Overview
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Total Players</span>
                      <span className="font-bold">{squad.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Injured</span>
                      <span className="font-bold text-red-500">
                        {squad.filter(p => p.is_injured).length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Suspended</span>
                      <span className="font-bold text-orange-500">
                        {squad.filter(p => p.is_suspended).length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Listed for Sale</span>
                      <span className="font-bold">{squad.filter(p => p.is_listed).length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeTab === 'squad' && (
          <div className="space-y-4">
            {/* Transfer Window Banner */}
            {transferWindowStatus && !transferWindowStatus.is_open && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-yellow-600" />
                <div>
                  <p className="font-semibold text-yellow-800">Transfer Window Closed</p>
                  <p className="text-sm text-yellow-700">
                    Match season is in progress. You cannot sell team players until the season ends.
                    Free agents and players from other leagues in transfer season are still available in the Market tab.
                  </p>
                </div>
              </div>
            )}

            {/* Available Players */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center text-green-600">
                    <Users className="h-5 w-5 mr-2" />
                    Available Players ({squad.filter(p => getPlayerAvailability(p).available).length})
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Nationality</TableHead>
                      <TableHead>Market Value</TableHead>
                      <TableHead>Wage</TableHead>
                      <TableHead>Contract End</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {squad.filter(p => getPlayerAvailability(p).available).map((player) => (
                      <TableRow key={player.player_ID}>
                        <TableCell className="font-medium">{player.user_name}</TableCell>
                        <TableCell>{player.position}</TableCell>
                        <TableCell>{player.age}</TableCell>
                        <TableCell>{player.nationality}</TableCell>
                        <TableCell>${player.market_value?.toLocaleString() || 0}</TableCell>
                        <TableCell>${player.wage?.toLocaleString() || 0}/yr</TableCell>
                        <TableCell>{player.end_day}/{player.end_month}/{player.end_year}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {!player.is_listed ? (
                              transferWindowStatus?.can_sell_team_players !== false ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSellModalPlayer(player);
                                    setSellPrice(player.market_value?.toString() || '');
                                  }}
                                >
                                  <DollarSign className="h-3 w-3 mr-1" />
                                  Sell
                                </Button>
                              ) : (
                                <Badge variant="secondary" className="text-gray-500">
                                  Season Active
                                </Badge>
                              )
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleUnlistPlayer(player.player_ID)}
                              >
                                <X className="h-3 w-3 mr-1" />
                                Cancel
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Unavailable Players */}
            {squad.filter(p => !getPlayerAvailability(p).available).length > 0 && (
              <Card className="border-red-200">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center text-red-600">
                      <AlertCircle className="h-5 w-5 mr-2" />
                      Unavailable Players ({squad.filter(p => !getPlayerAvailability(p).available).length})
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Contract End</TableHead>
                        <TableHead>Reason</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {squad.filter(p => !getPlayerAvailability(p).available).map((player) => {
                        const availability = getPlayerAvailability(player);
                        return (
                          <TableRow key={player.player_ID} className="bg-red-50">
                            <TableCell className="font-medium">{player.user_name}</TableCell>
                            <TableCell>{player.position}</TableCell>
                            <TableCell>
                              <Badge variant="destructive">
                                {player.is_injured ? 'Injured' : player.is_suspended ? 'Suspended' : 'Unavailable'}
                              </Badge>
                            </TableCell>
                            <TableCell>{player.end_day}/{player.end_month}/{player.end_year}</TableCell>
                            <TableCell className="text-sm text-red-600">
                              {availability.reason}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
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
              {selectedMatch ? (
                <div>
                  <div className="mb-4 flex justify-between items-center">
                    <h3 className="text-lg font-bold">
                      Select Lineup: {selectedMatch.home_team_name} vs {selectedMatch.away_team_name}
                    </h3>
                    <Button variant="outline" onClick={() => setSelectedMatch(null)}>
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>
                  </div>
                  <div className="mb-4 p-3 bg-blue-50 rounded">
                    <p className="text-sm">Selected: {selectedLineup.length}/5 players</p>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Select</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {availablePlayers.map((player) => {
                        const availability = getPlayerAvailability(player);
                        const isSelected = selectedLineup.includes(player.player_ID);
                        return (
                          <TableRow key={player.player_ID}>
                            <TableCell>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => togglePlayerInLineup(player.player_ID)}
                                disabled={!availability.available}
                              />
                            </TableCell>
                            <TableCell>{player.user_name}</TableCell>
                            <TableCell>{player.position}</TableCell>
                            <TableCell>
                              {availability.available ? (
                                <Badge variant="default">Available</Badge>
                              ) : (
                                <Badge variant="destructive" title={availability.reason}>
                                  {availability.reason}
                                </Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  <div className="mt-4">
                    <Button onClick={handleSubmitLineup} disabled={selectedLineup.length !== 5}>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Lineup ({selectedLineup.length}/5)
                    </Button>
                  </div>
                </div>
              ) : matches.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Home</TableHead>
                      <TableHead>Away</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {matches.map((match) => {
                      const needsLineup = (match.status === 'scheduled' || match.status === 'lineup_pending' || !match.status) && (
                        (!match.home_lineup_submitted && match.is_home) ||
                        (!match.away_lineup_submitted && !match.is_home)
                      );
                      const canSubmitLineup = isLineupSubmissionAllowed(match.match_ID);
                      
                      return (
                        <TableRow key={match.match_ID}>
                          <TableCell>{match.match_day}/{match.match_month}/{match.match_year}</TableCell>
                          <TableCell className="font-medium">{match.home_team_name}</TableCell>
                          <TableCell className="font-medium">{match.away_team_name}</TableCell>
                          <TableCell>
                            <Badge variant={match.status === 'completed' ? 'default' : 'secondary'}>
                              {match.status || 'scheduled'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {needsLineup && canSubmitLineup && (
                              <Button size="sm" onClick={() => handleSelectMatchForLineup(match)}>
                                Submit Lineup
                              </Button>
                            )}
                            {needsLineup && !canSubmitLineup && (
                              <span className="text-xs text-gray-400">Awaiting finalization</span>
                            )}
                            {((match.home_lineup_submitted && match.is_home) || (match.away_lineup_submitted && !match.is_home)) && (
                              <Button size="sm" variant="outline" onClick={() => handleViewLineup(match)}>
                                View Lineup
                              </Button>
                            )}
                            {match.status === 'completed' && (
                              <span className="text-sm text-gray-500">
                                {match.home_score ?? 0} - {match.away_score ?? 0}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-gray-500 py-8">
                  No matches found. The season may not have started yet.
                </p>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'market' && (
          <div className="space-y-6">
            {/* My Listed Players Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Tag className="h-5 w-5 mr-2" />
                  My Listed Players ({marketPlayers.filter(p => p.listed_by_team_ID === user?.team_ID).length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {marketPlayers.filter(p => p.listed_by_team_ID === user?.team_ID).length > 0 ? (
                  <div className="space-y-4">
                    {marketPlayers.filter(p => p.listed_by_team_ID === user?.team_ID).map((player) => {
                      const playerOffers = incomingOffers.filter(o => o.player_ID === player.player_ID);
                      return (
                        <div key={player.player_ID} className="border rounded-lg p-4">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h4 className="font-bold">{player.player_name}</h4>
                              <p className="text-sm text-gray-600">{player.position} • Age: {player.age}</p>
                              <p className="text-sm text-gray-500">Asking Price: <span className="font-bold text-green-600">${player.asking_price?.toLocaleString()}</span></p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleUnlistPlayer(player.player_ID)}
                            >
                              <X className="h-3 w-3 mr-1" />
                              Cancel Listing
                            </Button>
                          </div>

                          {/* Incoming Offers for this player */}
                          {playerOffers.length > 0 ? (
                            <div className="mt-3 bg-blue-50 p-3 rounded">
                              <h5 className="font-semibold text-blue-800 mb-2">📩 Incoming Buy Offers ({playerOffers.length})</h5>
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Offering Team</TableHead>
                                    <TableHead>Coach</TableHead>
                                    <TableHead>Offer Price</TableHead>
                                    <TableHead>Wage Offer</TableHead>
                                    <TableHead>Contract End</TableHead>
                                    <TableHead>Actions</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {playerOffers.map((offer: any) => (
                                    <TableRow key={offer.offer_ID} className="bg-white">
                                      <TableCell className="font-medium">{offer.offering_team_name}</TableCell>
                                      <TableCell>{offer.buyer_coach_name}</TableCell>
                                      <TableCell className="font-bold text-green-600">${offer.offered_price?.toLocaleString()}</TableCell>
                                      <TableCell>${offer.offered_wage?.toLocaleString()}/yr</TableCell>
                                      <TableCell>{offer.contract_end_day}/{offer.contract_end_month}/{offer.contract_end_year}</TableCell>
                                      <TableCell>
                                        <div className="flex gap-2">
                                          <Button
                                            size="sm"
                                            onClick={() => handleAcceptIncomingOffer(offer.offer_ID)}
                                          >
                                            <Check className="h-3 w-3 mr-1" />
                                            Accept
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleRejectIncomingOffer(offer.offer_ID)}
                                          >
                                            <X className="h-3 w-3 mr-1" />
                                            Reject
                                          </Button>
                                        </div>
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500 mt-2 italic">No incoming offers yet</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4">You have no players listed for sale</p>
                )}
              </CardContent>
            </Card>

            {/* Available Players Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ShoppingCart className="h-5 w-5 mr-2" />
                  Available Players ({marketPlayers.filter(p => p.listed_by_team_ID !== user?.team_ID).length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {marketPlayers.filter(p => p.listed_by_team_ID !== user?.team_ID).length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Player</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead>Nationality</TableHead>
                        <TableHead>Current Team</TableHead>
                        <TableHead>Market Value</TableHead>
                        <TableHead>Asking Price</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {marketPlayers.filter(p => p.listed_by_team_ID !== user?.team_ID).map((player) => (
                        <TableRow key={player.player_ID}>
                          <TableCell className="font-medium">{player.player_name}</TableCell>
                          <TableCell>{player.position}</TableCell>
                          <TableCell>{player.age}</TableCell>
                          <TableCell>{player.nationality}</TableCell>
                          <TableCell>{player.current_team_name || 'Free Agent'}</TableCell>
                          <TableCell>${player.market_value?.toLocaleString() || 0}</TableCell>
                          <TableCell className="font-bold">${player.asking_price?.toLocaleString() || 0}</TableCell>
                          <TableCell>
                            {(() => {
                              const existingOffer = outgoingOffers.find(o => o.player_ID === player.player_ID);
                              if (existingOffer) {
                                return (
                                  <div className="flex flex-col gap-1">
                                    <Button
                                      size="sm"
                                      className="bg-green-600 hover:bg-green-700"
                                      onClick={() => setViewOfferPlayer({ ...player, offer: existingOffer })}
                                    >
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      Offer Made
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setBuyModalPlayer(player);
                                        setOfferPrice(player.asking_price?.toString() || '');
                                        setOfferWage('50000');
                                        const futureDate = new Date();
                                        futureDate.setFullYear(futureDate.getFullYear() + 2);
                                        setContractEndDate(futureDate.toISOString().split('T')[0]);
                                      }}
                                    >
                                      <UserPlus className="h-3 w-3 mr-1" />
                                      New Offer
                                    </Button>
                                  </div>
                                );
                              }
                              return (
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    setBuyModalPlayer(player);
                                    setOfferPrice(player.asking_price?.toString() || '');
                                    setOfferWage('50000');
                                    const futureDate = new Date();
                                    futureDate.setFullYear(futureDate.getFullYear() + 2);
                                    setContractEndDate(futureDate.toISOString().split('T')[0]);
                                  }}
                                >
                                  <UserPlus className="h-3 w-3 mr-1" />
                                  Make Offer
                                </Button>
                              );
                            })()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center text-gray-500 py-4">No players available on market</p>
                )}
              </CardContent>
            </Card>

            {/* My Activities Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <TrendingUp className="h-5 w-5 mr-2" />
                    My Activities ({transferActivities.length})
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={activityCategory === 'all' ? 'default' : 'outline'}
                      onClick={() => setActivityCategory('all')}
                    >
                      All
                    </Button>
                    <Button
                      size="sm"
                      variant={activityCategory === 'bought' ? 'default' : 'outline'}
                      onClick={() => setActivityCategory('bought')}
                    >
                      Bought
                    </Button>
                    <Button
                      size="sm"
                      variant={activityCategory === 'sold' ? 'default' : 'outline'}
                      onClick={() => setActivityCategory('sold')}
                    >
                      Sold
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {transferActivities.filter(a => {
                  if (activityCategory === 'all') return true;
                  if (activityCategory === 'bought') return ['offer_accepted', 'offer_rejected', 'offer_cancelled', 'listing_cancelled'].includes(a.activity_type);
                  if (activityCategory === 'sold') return a.activity_type === 'player_sold';
                  return true;
                }).length > 0 ? (
                  <div className="space-y-3">
                    {transferActivities
                      .filter(a => {
                        if (activityCategory === 'all') return true;
                        if (activityCategory === 'bought') return ['offer_accepted', 'offer_rejected', 'offer_cancelled', 'listing_cancelled'].includes(a.activity_type);
                        if (activityCategory === 'sold') return a.activity_type === 'player_sold';
                        return true;
                      })
                      .map((activity: any) => (
                        <div
                          key={activity.activity_ID}
                          className={`p-3 rounded-lg border ${activity.is_read ? 'bg-gray-50' : 'bg-blue-50 border-blue-200'}`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="text-sm">{activity.message}</p>
                              <p className="text-xs text-gray-500 mt-1">
                                {activity.activity_day}/{activity.activity_month}/{activity.activity_year}
                              </p>
                            </div>
                            <Badge variant={
                              activity.activity_type === 'offer_accepted' ? 'default' :
                                activity.activity_type === 'player_sold' ? 'secondary' :
                                  'destructive'
                            }>
                              {activity.activity_type === 'offer_accepted' ? '✅ Bought' :
                                activity.activity_type === 'player_sold' ? '💰 Sold' :
                                  activity.activity_type === 'offer_rejected' ? '❌ Rejected' :
                                    activity.activity_type === 'offer_cancelled' ? '🚫 Cancelled' :
                                      '📴 Listing Cancelled'}
                            </Badge>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-center text-gray-500 py-4">No transfer activities yet</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'training' && (
          <div className="space-y-6">
            {/* Create Training Button */}
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Training Sessions</h2>
              <Button onClick={() => setShowCreateTraining(!showCreateTraining)}>
                {showCreateTraining ? 'Cancel' : '+ New Training'}
              </Button>
            </div>

            {/* Create Training Form */}
            {showCreateTraining && (
              <Card>
                <CardHeader>
                  <CardTitle>Create New Training Session</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="trainingDate">Date</Label>
                      <Input
                        id="trainingDate"
                        type="date"
                        value={newTrainingDate}
                        onChange={(e) => setNewTrainingDate(e.target.value)}
                      />
                    </div>
                    <div>
                      <Label htmlFor="trainingTime">Time</Label>
                      <Input
                        id="trainingTime"
                        type="time"
                        value={newTrainingTime}
                        onChange={(e) => setNewTrainingTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="trainingType">Training Type</Label>
                    <select
                      id="trainingType"
                      className="w-full p-2 border rounded"
                      value={newTrainingType}
                      onChange={(e) => setNewTrainingType(e.target.value)}
                    >
                      <option value="General">General</option>
                      <option value="Tactical">Tactical</option>
                      <option value="Physical">Physical</option>
                      <option value="Technical">Technical</option>
                      <option value="Recovery">Recovery</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="trainingDesc">Description</Label>
                    <Input
                      id="trainingDesc"
                      value={newTrainingDescription}
                      onChange={(e) => setNewTrainingDescription(e.target.value)}
                      placeholder="Training session description"
                    />
                  </div>
                  <div>
                    <Label htmlFor="trainingDuration">Duration (minutes)</Label>
                    <Input
                      id="trainingDuration"
                      type="number"
                      value={newTrainingDuration}
                      onChange={(e) => setNewTrainingDuration(e.target.value)}
                      placeholder="90"
                    />
                  </div>
                  <Button onClick={handleCreateTraining} className="w-full">
                    Create Training Session
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Training List */}
            <div className="grid gap-4">
              {trainings.length === 0 ? (
                <Card>
                  <CardContent className="py-8 text-center text-gray-500">
                    No training sessions scheduled. Create one to get started!
                  </CardContent>
                </Card>
              ) : (
                trainings.map((training) => (
                  <Card key={training.training_ID}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Calendar className="h-5 w-5" />
                            {training.training_type} Training
                            {training.is_cancelled && (
                              <span className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">Cancelled</span>
                            )}
                            {isTrainingCompleted(training) && !training.is_cancelled && (
                              <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" />
                                Training Completed
                              </span>
                            )}
                          </CardTitle>
                          <p className="text-gray-500 mt-1">
                            {training.training_day}/{training.training_month}/{training.training_year} at {training.training_time}
                          </p>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {/* Show invite buttons only for future trainings */}
                          {!isTrainingCompleted(training) && !training.is_cancelled && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleInviteAllPlayers(training.training_ID)}
                              >
                                <UserPlus className="h-4 w-4 mr-1" />
                                Invite All
                              </Button>
                              <Button
                                size="sm"
                                variant={inviteTrainingId === training.training_ID ? "default" : "secondary"}
                                onClick={() => {
                                  if (inviteTrainingId === training.training_ID) {
                                    setInviteTrainingId(null);
                                    setSpecificInvitePlayers([]);
                                  } else {
                                    setInviteTrainingId(training.training_ID);
                                    setSpecificInvitePlayers([]);
                                  }
                                }}
                              >
                                <Users className="h-4 w-4 mr-1" />
                                {inviteTrainingId === training.training_ID ? 'Cancel' : 'Invite Specific'}
                              </Button>
                            </>
                          )}
                          {/* Show Attendance Details button for completed trainings */}
                          {isTrainingCompleted(training) && !training.is_cancelled && (training.total_invited ?? 0) > 0 && (
                            <Button
                              size="sm"
                              variant={expandedTraining === training.training_ID ? "default" : "outline"}
                              onClick={() => handleLoadTrainingParticipants(training.training_ID)}
                            >
                              <Users className="h-4 w-4 mr-1" />
                              {expandedTraining === training.training_ID ? 'Hide Details' : 'Attendance Details'}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {training.description && (
                        <p className="text-gray-600 mb-4">{training.description}</p>
                      )}
                      {training.duration_minutes && (
                        <p className="text-sm text-gray-500 mb-4">Duration: {training.duration_minutes} minutes</p>
                      )}

                      {/* Attendance Summary */}
                      {(training.total_invited ?? 0) > 0 && (
                        <div className="mb-4 flex flex-wrap gap-4 text-sm">
                          <span className="bg-gray-100 px-3 py-1 rounded">
                            👥 Invited: {training.total_invited}
                          </span>
                          <span className="bg-green-100 text-green-800 px-3 py-1 rounded">
                            ✓ Accepted: {training.accepted_count || 0}
                          </span>
                          <span className="bg-red-100 text-red-800 px-3 py-1 rounded">
                            ✗ Declined: {training.declined_count || 0}
                          </span>
                          {(training.no_response_count || 0) > 0 && (
                            <span className="bg-gray-200 text-gray-700 px-3 py-1 rounded">
                              ⚠ No Response: {training.no_response_count}
                            </span>
                          )}
                          <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded">
                            ⏳ Pending: {(training.total_invited || 0) - (training.accepted_count || 0) - (training.declined_count || 0) - (training.no_response_count || 0)}
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleLoadTrainingParticipants(training.training_ID)}
                          >
                            {expandedTraining === training.training_ID ? 'Hide Details' : 'View Details'}
                          </Button>
                        </div>
                      )}

                      {/* Participants (shown when expanded) */}
                      {expandedTraining === training.training_ID && training.participants && training.participants.length > 0 && (
                        <div className="mb-4 space-y-4">
                          <h4 className="font-semibold">Attendance Details ({training.participants.length} players)</h4>

                          {/* Accepted Players */}
                          {training.participants.filter(p => p.status === 'accepted').length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium text-green-700 mb-2 flex items-center gap-1">
                                <CheckCircle className="h-4 w-4" />
                                Accepted ({training.participants.filter(p => p.status === 'accepted').length})
                              </h5>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                {training.participants.filter(p => p.status === 'accepted').map((p) => (
                                  <div key={p.player_ID} className="p-2 rounded text-sm bg-green-100 text-green-800 flex justify-between items-center">
                                    <span>{p.user_name}</span>
                                    <span className="text-xs">{p.position}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Declined Players */}
                          {training.participants.filter(p => p.status === 'declined').length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium text-red-700 mb-2 flex items-center gap-1">
                                <X className="h-4 w-4" />
                                Declined ({training.participants.filter(p => p.status === 'declined').length})
                              </h5>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                {training.participants.filter(p => p.status === 'declined').map((p) => (
                                  <div key={p.player_ID} className="p-2 rounded text-sm bg-red-100 text-red-800 flex justify-between items-center">
                                    <span>{p.user_name}</span>
                                    <span className="text-xs">{p.position}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* No Response Players */}
                          {training.participants.filter(p => p.status !== 'accepted' && p.status !== 'declined').length > 0 && (
                            <div>
                              <h5 className="text-sm font-medium text-gray-600 mb-2 flex items-center gap-1">
                                <AlertCircle className="h-4 w-4" />
                                No Response ({training.participants.filter(p => p.status !== 'accepted' && p.status !== 'declined').length})
                              </h5>
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                {training.participants.filter(p => p.status !== 'accepted' && p.status !== 'declined').map((p) => (
                                  <div key={p.player_ID} className="p-2 rounded text-sm bg-gray-100 text-gray-600 flex justify-between items-center">
                                    <span>{p.user_name}</span>
                                    <span className="text-xs">{p.position}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Inline Invite Specific Players Section */}
                      {inviteTrainingId === training.training_ID && (
                        <div className="border-t pt-4 mt-4">
                          <div className="flex items-center justify-between mb-3">
                            <h4 className="font-semibold flex items-center">
                              <Users className="h-4 w-4 mr-2" />
                              Select Players to Invite ({specificInvitePlayers.length} selected)
                            </h4>
                            <Button
                              size="sm"
                              onClick={handleInviteSpecificPlayers}
                              disabled={specificInvitePlayers.length === 0}
                            >
                              <Send className="h-4 w-4 mr-1" />
                              Send Invites
                            </Button>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 max-h-60 overflow-y-auto">
                            {squad.filter(p => !p.is_injured && !p.is_suspended).map((player) => {
                              const isSelected = specificInvitePlayers.includes(player.player_ID);
                              return (
                                <div
                                  key={player.player_ID}
                                  className={`p-2 border rounded cursor-pointer transition-all flex items-center gap-2 ${isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300'
                                    }`}
                                  onClick={() => toggleSpecificInvitePlayer(player.player_ID)}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => { }}
                                    className="h-4 w-4"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="font-medium text-sm truncate">{player.user_name}</p>
                                    <p className="text-xs text-gray-500">{player.position}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                          {squad.filter(p => !p.is_injured && !p.is_suspended).length === 0 && (
                            <p className="text-center text-gray-500 py-4">No available players to invite</p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {/* Clearance Tab */}
        {activeTab === 'clearance' && (
          <div className="space-y-6">
            {/* Request Clearance Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-orange-500" />
                  Request Clearance for Injured Player
                </CardTitle>
              </CardHeader>
              <CardContent>
                {injuredPlayersForClearance.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No injured players in your squad/No further requests can be sent</p>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Select Injured Player</Label>
                      <select
                        className="w-full p-2 border rounded-md mt-1"
                        value={clearancePlayerId}
                        onChange={(e) => setClearancePlayerId(e.target.value)}
                      >
                        <option value="">Select player...</option>
                        {injuredPlayersForClearance.map((player) => (
                          <option key={player.player_ID} value={player.player_ID}>
                            {player.name} ({player.position}) - {player.injury_type || player.injury_description || 'Injured'}
                            {player.injury_recovery_day && ` (recovers ${player.injury_recovery_day}/${player.injury_recovery_month}/${player.injury_recovery_year})`}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <Label>Select Match</Label>
                      <select
                        className="w-full p-2 border rounded-md mt-1"
                        value={clearanceMatchId}
                        onChange={(e) => setClearanceMatchId(e.target.value)}
                      >
                        <option value="">Select match...</option>
                        {matchesForClearance.map((match) => (
                          <option key={match.match_ID} value={match.match_ID}>
                            {match.home_team_name} vs {match.away_team_name} ({match.match_day}/{match.match_month}/{match.match_year})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <Label>Reason (optional)</Label>
                      <Input
                        value={clearanceReason}
                        onChange={(e) => setClearanceReason(e.target.value)}
                        placeholder="Why do you need this player cleared for this match?"
                        className="mt-1"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Button onClick={handleRequestClearance} className="w-full">
                        <Send className="h-4 w-4 mr-2" />
                        Submit Clearance Request
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* My Clearance Requests */}
            <Card>
              <CardHeader>
                <CardTitle>My Clearance Requests</CardTitle>
              </CardHeader>
              <CardContent>
                {myClearanceRequests.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No clearance requests submitted</p>
                ) : (
                  <div className="space-y-3">
                    {myClearanceRequests.map((req) => (
                      <div
                        key={req.request_ID}
                        className={`p-4 border rounded-lg ${
                          req.status === 'pending' ? 'border-yellow-200 bg-yellow-50' :
                          req.status === 'approved' ? 'border-green-200 bg-green-50' :
                          'border-red-200 bg-red-50'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold">{req.player_name}</h4>
                            <p className="text-sm text-gray-600">
                              {req.player_position} • {req.injury_type || 'Injured'}
                              {req.severity && <Badge variant="outline" className="ml-2">{req.severity}</Badge>}
                            </p>
                            <p className="text-sm text-gray-500 mt-1">
                              Match: {req.home_team_name} vs {req.away_team_name} ({req.match_day}/{req.match_month}/{req.match_year})
                            </p>
                            {req.reason && (
                              <p className="text-sm text-gray-600 mt-1 italic">&ldquo;{req.reason}&rdquo;</p>
                            )}
                            {req.response_notes && (
                              <p className="text-sm mt-2 text-gray-700">
                                <strong>Medical Response:</strong> {req.response_notes}
                              </p>
                            )}
                          </div>
                          <Badge
                            variant={
                              req.status === 'pending' ? 'secondary' :
                              req.status === 'approved' ? 'default' :
                              'destructive'
                            }
                          >
                            {req.status === 'auto_denied' ? 'Expired' : req.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Injured Players Overview */}
            <Card>
              <CardHeader>
                <CardTitle>Injured Players</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {squad.filter(p => p.is_injured).map((player) => (
                    <div key={player.player_ID} className="p-4 border border-red-200 bg-red-50 rounded-lg">
                      <h4 className="font-semibold">{player.user_name}</h4>
                      <p className="text-sm text-gray-600">{player.position}</p>
                      <p className="text-sm text-red-600 mt-1">
                        {player.injury_description || 'Injured'}
                      </p>
                      {player.injury_recovery_day && (
                        <p className="text-xs text-gray-500 mt-1">
                          Expected recovery: {player.injury_recovery_day}/{player.injury_recovery_month}/{player.injury_recovery_year}
                        </p>
                      )}
                    </div>
                  ))}
                  {squad.filter(p => p.is_injured).length === 0 && (
                    <p className="text-gray-500 col-span-full text-center py-4">No injured players - all healthy!</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Sell Player Modal */}
        {sellModalPlayer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Sell Player: {sellModalPlayer.user_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Market Value: ${sellModalPlayer.market_value?.toLocaleString()}</Label>
                </div>
                <div>
                  <Label htmlFor="sellPrice">Asking Price ($)</Label>
                  <Input
                    id="sellPrice"
                    type="number"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="Enter price"
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setSellModalPlayer(null)}>Cancel</Button>
                  <Button onClick={handleSellPlayer}>List for Sale</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Buy Player Modal */}
        {buyModalPlayer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Make Offer: {buyModalPlayer.player_name}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {modalError && (
                  <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
                    <span className="block sm:inline">{modalError}</span>
                  </div>
                )}
                <div>
                  <Label>Asking Price: ${buyModalPlayer.asking_price?.toLocaleString()}</Label>
                </div>
                <div>
                  <Label htmlFor="offerPrice">Your Offer ($)</Label>
                  <Input
                    id="offerPrice"
                    type="number"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    placeholder="Enter offer"
                  />
                </div>
                <div>
                  <Label htmlFor="offerWage">Annual Wage ($)</Label>
                  <Input
                    id="offerWage"
                    type="number"
                    value={offerWage}
                    onChange={(e) => setOfferWage(e.target.value)}
                    placeholder="Enter wage"
                  />
                </div>
                <div>
                  <Label htmlFor="contractEndDate">Contract End Date</Label>
                  <Input
                    id="contractEndDate"
                    type="date"
                    value={contractEndDate}
                    onChange={(e) => setContractEndDate(e.target.value)}
                    min={systemDate ? `${systemDate.year}-${String(systemDate.month).padStart(2, '0')}-${String(systemDate.day).padStart(2, '0')}` : ''}
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button variant="outline" onClick={() => setBuyModalPlayer(null)}>Cancel</Button>
                  <Button onClick={handleMakeOffer}>Send Offer</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* View Lineup Modal */}
        {viewLineupMatch && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-lg">
              <CardHeader>
                <CardTitle>Lineup: {viewLineupMatch.home_team_name} vs {viewLineupMatch.away_team_name}</CardTitle>
              </CardHeader>
              <CardContent>
                {viewLineupData.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600 mb-3">Starting 5:</p>
                    {viewLineupData.map((player, idx) => (
                      <div key={player.lineup_ID} className="p-3 border rounded-lg flex justify-between items-center">
                        <div>
                          <p className="font-medium">{player.user_name}</p>
                          <p className="text-sm text-gray-500">{player.position}</p>
                        </div>
                        <div className="flex gap-2">
                          {player.is_injured && <Badge variant="destructive">Injured</Badge>}
                          {player.is_suspended && <Badge variant="destructive">Suspended</Badge>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4">No lineup submitted yet</p>
                )}
                <div className="mt-4 flex justify-end">
                  <Button variant="outline" onClick={() => { setViewLineupMatch(null); setViewLineupData([]); }}>
                    Close
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* View Offer Details Modal */}
        {viewOfferPlayer && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md mx-4">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
                  Your Offer Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-green-50 p-4 rounded-lg">
                    <h4 className="font-bold text-lg">{viewOfferPlayer.player_name}</h4>
                    <p className="text-sm text-gray-600">{viewOfferPlayer.position} • Age: {viewOfferPlayer.age}</p>
                    <p className="text-sm text-gray-500">{viewOfferPlayer.current_team_name || 'Free Agent'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-500 text-xs">Your Offer Price</Label>
                      <p className="font-bold text-green-600">${viewOfferPlayer.offer?.offered_price?.toLocaleString()}</p>
                    </div>
                    <div>
                      <Label className="text-gray-500 text-xs">Wage Offer</Label>
                      <p className="font-bold">${viewOfferPlayer.offer?.offered_wage?.toLocaleString()}/yr</p>
                    </div>
                    <div>
                      <Label className="text-gray-500 text-xs">Contract Until</Label>
                      <p className="font-bold">
                        {viewOfferPlayer.offer?.contract_end_day}/{viewOfferPlayer.offer?.contract_end_month}/{viewOfferPlayer.offer?.contract_end_year}
                      </p>
                    </div>
                    <div>
                      <Label className="text-gray-500 text-xs">Status</Label>
                      <Badge className="bg-yellow-500">Pending</Badge>
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end pt-4 border-t">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={async () => {
                        try {
                          await coachApi.cancelOffer(viewOfferPlayer.offer?.offer_ID);
                          setSuccess('Offer cancelled');
                          setViewOfferPlayer(null);
                          loadData();
                        } catch (err: any) {
                          setError(err.response?.data?.error || 'Failed to cancel offer');
                        }
                      }}
                    >
                      <X className="h-3 w-3 mr-1" />
                      Cancel Offer
                    </Button>
                    <Button variant="outline" onClick={() => setViewOfferPlayer(null)}>
                      Close
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
