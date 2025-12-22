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
import { Calendar, Send, X, AlertCircle } from 'lucide-react';
import { coachApi } from '@/lib/api-helpers';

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

export default function CoachMatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [availablePlayers, setAvailablePlayers] = useState<Player[]>([]);
  const [unavailablePlayers, setUnavailablePlayers] = useState<any[]>([]);
  const [selectedLineup, setSelectedLineup] = useState<string[]>([]);
  const [viewLineupMatch, setViewLineupMatch] = useState<Match | null>(null);
  const [viewLineupData, setViewLineupData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const matchesRes = await coachApi.getMatches();
      const normalizedMatches = (matchesRes.matches || []).map((m: any) => ({
        ...m,
        is_home: m.team_side === 'home' || m.is_home === true,
      }));
      setMatches(normalizedMatches);
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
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

  const handleSelectMatchForLineup = async (match: Match) => {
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

  const handleViewLineup = async (match: Match) => {
    setError('');
    try {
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

  const getNextAllowedMatchId = (): string | null => {
    const sortedMatches = [...matches].sort((a, b) => {
      const dateA = new Date(a.match_year, a.match_month - 1, a.match_day);
      const dateB = new Date(b.match_year, b.match_month - 1, b.match_day);
      return dateA.getTime() - dateB.getTime();
    });

    let lastCompletedIndex = -1;
    for (let i = sortedMatches.length - 1; i >= 0; i--) {
      if (sortedMatches[i].status === 'completed') {
        lastCompletedIndex = i;
        break;
      }
    }

    const nextMatchIndex = lastCompletedIndex + 1;
    if (nextMatchIndex < sortedMatches.length && sortedMatches[nextMatchIndex].status !== 'completed') {
      return sortedMatches[nextMatchIndex].match_ID;
    }

    return null;
  };

  const nextAllowedMatchId = getNextAllowedMatchId();

  const isLineupSubmissionAllowed = (matchId: string): boolean => {
    return matchId === nextAllowedMatchId;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
          <span className="text-green-700">{success}</span>
        </div>
      )}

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
                  <TableHead>Result</TableHead>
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
                  const hasSubmittedLineup = Boolean((match.home_lineup_submitted && match.is_home) || (match.away_lineup_submitted && !match.is_home));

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
                        {match.status === 'completed' ? (
                          <span className="font-semibold text-lg">
                            {match.home_score ?? 0} - {match.away_score ?? 0}
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {needsLineup && canSubmitLineup ? (
                          <Button size="sm" onClick={() => handleSelectMatchForLineup(match)}>
                            Submit Lineup
                          </Button>
                        ) : null}
                        {needsLineup && !canSubmitLineup ? (
                          <span className="text-xs text-gray-400">Awaiting finalization</span>
                        ) : null}
                        {hasSubmittedLineup ? (
                          <Button size="sm" variant="outline" onClick={() => handleViewLineup(match)}>
                            View Lineup
                          </Button>
                        ) : null}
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

      {/* View Lineup Modal */}
      {viewLineupMatch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <CardTitle>
                Lineup: {viewLineupMatch.home_team_name} vs {viewLineupMatch.away_team_name}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {viewLineupData.map((player: any) => (
                    <TableRow key={player.player_ID}>
                      <TableCell>{player.player_name || player.user_name}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>
                        <Badge>{player.is_starter ? 'Starter' : 'Substitute'}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="mt-4">
                <Button onClick={() => setViewLineupMatch(null)}>Close</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
