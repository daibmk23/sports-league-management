'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Calendar, AlertCircle } from 'lucide-react';
import { playerApi } from '@/lib/api-helpers';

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

export default function PlayerMatches() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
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
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load matches');
    } finally {
      setLoading(false);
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
    </div>
  );
}
