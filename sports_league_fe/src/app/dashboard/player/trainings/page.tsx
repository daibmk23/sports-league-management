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
import { Activity, AlertCircle, CheckCircle } from 'lucide-react';
import { playerApi } from '@/lib/api-helpers';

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

interface TrainingStats {
  total_invitations: number;
  attended_count: number;
  accepted_count: number;
  declined_count: number;
  no_response_count: number;
  attendance_percentage: number;
}

export default function PlayerTrainings() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [trainingStats, setTrainingStats] = useState<TrainingStats | null>(null);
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
      // Training invitations
      try {
        const trainingRes = await playerApi.getTrainings();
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
      setError(err.response?.data?.error || 'Failed to load trainings');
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
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">{success}</span>
        </div>
      )}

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
  );
}
