'use client';

import { useState, useEffect } from 'react';
import { adminApi } from '@/lib/api-helpers';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Trash2, Shield, RefreshCw } from 'lucide-react';

interface Suspension {
  suspension_ID: string;
  player_ID: string;
  player_name: string;
  team_ID: string;
  team_name: string;
  league_ID: string;
  league_name: string;
  status: 'active' | 'served';
  is_double_yellow: boolean;
  red_card_match: {
    match_ID: string;
    date: string;
    teams: string;
  };
  suspended_for_match: {
    match_ID: string;
    date: string;
    teams: string;
    status: string;
  };
  created_at: string;
}

interface League {
  league_ID: string;
  name: string;
}

export default function SuspensionsPage() {
  const [suspensions, setSuspensions] = useState<Suspension[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchSuspensions = async () => {
    setLoading(true);
    setError(null);
    try {
      const leagueId = selectedLeague !== 'all' ? selectedLeague : undefined;
      const status = statusFilter !== 'all' ? statusFilter : undefined;
      const result = await adminApi.getSuspensions(leagueId, status);
      setSuspensions(result.suspensions || []);
    } catch (err) {
      console.error('Failed to fetch suspensions:', err);
      setError('Failed to load suspensions');
    } finally {
      setLoading(false);
    }
  };

  const fetchLeagues = async () => {
    try {
      const result = await adminApi.getLeagues();
      setLeagues(result.leagues || []);
    } catch (err) {
      console.error('Failed to fetch leagues:', err);
    }
  };

  useEffect(() => {
    fetchLeagues();
  }, []);

  useEffect(() => {
    fetchSuspensions();
  }, [selectedLeague, statusFilter]);

  const handleDeleteSuspension = async (suspensionId: string) => {
    setDeleting(suspensionId);
    setError(null);
    setSuccess(null);
    try {
      await adminApi.deleteSuspension(suspensionId);
      setSuccess('Suspension lifted successfully');
      fetchSuspensions();
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      console.error('Failed to delete suspension:', err);
      setError('Failed to lift suspension');
    } finally {
      setDeleting(null);
    }
  };

  const activeSuspensions = suspensions.filter((s) => s.status === 'active');
  const servedSuspensions = suspensions.filter((s) => s.status === 'served');

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8 text-red-500" />
            Red Card Suspensions
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage player suspensions from red cards and double yellow cards
          </p>
        </div>
        <Button variant="outline" onClick={fetchSuspensions} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded relative">
          {success}
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-4">
          <div className="w-64">
            <Select value={selectedLeague} onValueChange={setSelectedLeague}>
              <SelectTrigger>
                <SelectValue placeholder="Select League" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Leagues</SelectItem>
                {leagues.map((league) => (
                  <SelectItem key={league.league_ID} value={league.league_ID}>
                    {league.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="served">Served</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Suspensions</CardDescription>
            <CardTitle className="text-2xl">{suspensions.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-red-200 bg-red-50/50 dark:bg-red-950/20">
          <CardHeader className="pb-2">
            <CardDescription>Active Suspensions</CardDescription>
            <CardTitle className="text-2xl text-red-600">{activeSuspensions.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/20">
          <CardHeader className="pb-2">
            <CardDescription>Served Suspensions</CardDescription>
            <CardTitle className="text-2xl text-green-600">{servedSuspensions.length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Suspensions Table */}
      <Card>
        <CardHeader>
          <CardTitle>Suspension Records</CardTitle>
          <CardDescription>
            Click the lift button to remove a suspension from a player
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : suspensions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <AlertCircle className="h-12 w-12 mb-4" />
              <p className="text-lg font-medium">No suspensions found</p>
              <p className="text-sm">There are no suspension records matching your filters</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Player</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead>League</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Red Card Match</TableHead>
                  <TableHead>Suspended For</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suspensions.map((suspension) => (
                  <TableRow key={suspension.suspension_ID}>
                    <TableCell className="font-medium">{suspension.player_name}</TableCell>
                    <TableCell>{suspension.team_name}</TableCell>
                    <TableCell>{suspension.league_name}</TableCell>
                    <TableCell>
                      {suspension.is_double_yellow ? (
                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
                          2× Yellow
                        </Badge>
                      ) : (
                        <Badge variant="destructive">Red Card</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="font-medium">{suspension.red_card_match.teams}</div>
                        <div className="text-muted-foreground">{suspension.red_card_match.date}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="font-medium">{suspension.suspended_for_match.teams}</div>
                        <div className="text-muted-foreground">
                          {suspension.suspended_for_match.date}{' '}
                          <Badge variant="outline" className="ml-1 text-xs">
                            {suspension.suspended_for_match.status}
                          </Badge>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {suspension.status === 'active' ? (
                        <Badge variant="destructive">Active</Badge>
                      ) : (
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Served
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        disabled={deleting === suspension.suspension_ID}
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to lift the suspension for ${suspension.player_name}?\n\nThis will allow the player to participate in the match: ${suspension.suspended_for_match.teams}`)) {
                            handleDeleteSuspension(suspension.suspension_ID);
                          }
                        }}
                      >
                        {deleting === suspension.suspension_ID ? (
                          <RefreshCw className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        <span className="ml-1">Lift</span>
                      </Button>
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
