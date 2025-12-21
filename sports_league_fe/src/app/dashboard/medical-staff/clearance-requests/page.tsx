'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { User, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { medicalApi } from '@/lib/api-helpers';
import { useRouter } from 'next/navigation';

interface ClearanceRequest {
  request_ID: string;
  player_ID: string;
  player_name: string;
  player_position: string;
  match_ID: string;
  match_day: number;
  match_month: number;
  match_year: number;
  home_team_name: string;
  away_team_name: string;
  injury_type?: string;
  severity?: string;
  recovery_day?: number;
  recovery_month?: number;
  recovery_year?: number;
  reason?: string;
  status: 'pending' | 'approved' | 'denied' | 'auto_denied';
  request_day: number;
  request_month: number;
  request_year: number;
  coach_name?: string;
  response_notes?: string;
}

export default function ClearanceRequestsPage() {
  const [clearanceRequests, setClearanceRequests] = useState<ClearanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();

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
      const data = await medicalApi.getClearanceRequests();
      setClearanceRequests(data.requests || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load clearance requests');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessClearance = async (requestId: string, approve: boolean, notes?: string) => {
    setError('');
    setSuccess('');
    try {
      await medicalApi.processClearanceRequest(requestId, approve, notes);
      setSuccess(approve ? 'Clearance request approved' : 'Clearance request denied');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to process request');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const pendingRequests = clearanceRequests.filter(r => r.status === 'pending');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Clearance Requests from Coach</h2>
        <p className="text-sm text-gray-500 mt-1">
          Coach requests to clear injured players for specific matches. Pending requests auto-expire after 1 day.
        </p>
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

      {/* Stats */}
      {pendingRequests.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">
            <strong>{pendingRequests.length}</strong> pending clearance request{pendingRequests.length !== 1 ? 's' : ''} awaiting your decision
          </p>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>All Clearance Requests</CardTitle>
          <CardDescription>Review and approve/deny clearance requests from coaches</CardDescription>
        </CardHeader>
        <CardContent>
          {clearanceRequests.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No clearance requests</p>
            </div>
          ) : (
            <div className="space-y-4">
              {clearanceRequests.map((req) => (
                <div
                  key={req.request_ID}
                  className={`p-4 border rounded-lg ${
                    req.status === 'pending' ? 'border-yellow-200 bg-yellow-50' :
                    req.status === 'approved' ? 'border-green-200 bg-green-50' :
                    'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-4">
                      <div className={`p-2 rounded-full ${
                        req.status === 'pending' ? 'bg-yellow-100' :
                        req.status === 'approved' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        <User className={`w-6 h-6 ${
                          req.status === 'pending' ? 'text-yellow-600' :
                          req.status === 'approved' ? 'text-green-600' : 'text-red-600'
                        }`} />
                      </div>
                      <div>
                        <h4 className="font-semibold">
                          {req.player_name}
                          <span className="text-gray-500 font-normal ml-2">({req.player_position})</span>
                        </h4>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {req.injury_type && (
                            <Badge variant="destructive">{req.injury_type}</Badge>
                          )}
                          {req.severity && (
                            <Badge variant="outline">{req.severity}</Badge>
                          )}
                          {req.recovery_day && (
                            <span className="text-xs text-gray-500">
                              Recovers: {req.recovery_day}/{req.recovery_month}/{req.recovery_year}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-2">
                          <strong>Match:</strong> {req.home_team_name} vs {req.away_team_name} 
                          <span className="text-gray-500 ml-1">
                            ({req.match_day}/{req.match_month}/{req.match_year})
                          </span>
                        </p>
                        {req.reason && (
                          <p className="text-sm text-gray-600 mt-1 italic">
                            &ldquo;{req.reason}&rdquo;
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          Requested by {req.coach_name || 'Coach'} on {req.request_day}/{req.request_month}/{req.request_year}
                        </p>
                        {req.response_notes && (
                          <p className="text-sm mt-2 text-gray-700">
                            <strong>Your Response:</strong> {req.response_notes}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      {req.status === 'pending' ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleProcessClearance(req.request_ID, true, 'Player cleared for match')}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleProcessClearance(req.request_ID, false, 'Not cleared - risk of further injury')}
                            className="border-red-300 text-red-600 hover:bg-red-50"
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Deny
                          </Button>
                        </div>
                      ) : (
                        <Badge
                          variant={req.status === 'approved' ? 'default' : 'destructive'}
                        >
                          {req.status === 'auto_denied' ? 'Expired' : req.status}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
