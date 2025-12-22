'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Users, Calendar, UserPlus, Send, X, CheckCircle, AlertCircle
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

export default function TrainingPage() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [squad, setSquad] = useState<Player[]>([]);
  const [showCreateTraining, setShowCreateTraining] = useState(false);
  const [newTrainingDate, setNewTrainingDate] = useState('');
  const [newTrainingTime, setNewTrainingTime] = useState('10:00');
  const [newTrainingType, setNewTrainingType] = useState('General');
  const [newTrainingDescription, setNewTrainingDescription] = useState('');
  const [newTrainingDuration, setNewTrainingDuration] = useState('90');
  const [expandedTraining, setExpandedTraining] = useState<string | null>(null);
  const [inviteTrainingId, setInviteTrainingId] = useState<string | null>(null);
  const [specificInvitePlayers, setSpecificInvitePlayers] = useState<string[]>([]);
  const [systemDate, setSystemDate] = useState<{ day: number; month: number; year: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load squad
      const squadRes = await coachApi.getSquad();
      setSquad(squadRes.squad || []);

      // Load trainings
      const trainingsRes = await coachApi.getTrainings();
      setTrainings(trainingsRes.trainings || []);

      // Load system date
      try {
        const appStateRes = await adminApi.getAppState();
        if (appStateRes.current_day) {
          setSystemDate({
            day: appStateRes.current_day,
            month: appStateRes.current_month,
            year: appStateRes.current_year
          });
        }
      } catch (dateErr) {
        console.error('Failed to load system date:', dateErr);
      }

      setLoading(false);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
      setLoading(false);
    }
  };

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
        player_ids: [],
      });
      setSuccess('Training session created successfully!');
      setShowCreateTraining(false);
      setNewTrainingDate('');
      setNewTrainingTime('10:00');
      setNewTrainingType('General');
      setNewTrainingDescription('');
      setNewTrainingDuration('90');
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

  // Check if training date is in the past based on system date
  const isTrainingCompleted = (training: Training) => {
    if (!systemDate) return false;
    const trainingDate = new Date(training.training_year, training.training_month - 1, training.training_day);
    const sysDate = new Date(systemDate.year, systemDate.month - 1, systemDate.day);
    return trainingDate < sysDate;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading training data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Success/Error Messages */}
      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 mr-2" />
          {error}
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-green-100 text-green-700 rounded-lg flex items-center">
          <CheckCircle className="h-5 w-5 mr-2" />
          {success}
        </div>
      )}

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
                        {squad.filter(p => !p.is_suspended).map((player) => {
                          const isSelected = specificInvitePlayers.includes(player.player_ID);
                          const isInjured = player.is_injured;
                          return (
                            <div
                              key={player.player_ID}
                              className={`p-2 border rounded cursor-pointer transition-all flex items-center gap-2 ${isSelected ? 'border-blue-500 bg-blue-50' : isInjured ? 'border-orange-300 bg-orange-50' : 'border-gray-200 hover:border-blue-300'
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
                                {isInjured && (
                                  <p className="text-xs text-orange-600 font-medium flex items-center gap-1">
                                    ⚠️ Injured
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {squad.filter(p => !p.is_suspended).length === 0 && (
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
    </div>
  );
}
