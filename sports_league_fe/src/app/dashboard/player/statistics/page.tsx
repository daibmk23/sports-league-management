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
import { TrendingUp, AlertCircle, BarChart, Target, Trophy } from 'lucide-react';
import { playerApi } from '@/lib/api-helpers';

interface PlayerStats {
  matches_played: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  corners: number;
  throw_ins: number;
  avg_rating: number;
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

export default function PlayerStatistics() {
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [matchPerformances, setMatchPerformances] = useState<MatchPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      // Stats endpoint returns statistics object
      const statsRes = await playerApi.getStats();
      console.log('Stats response:', statsRes);
      
      if (statsRes && statsRes.statistics) {
        setStats(statsRes.statistics);
      } else {
        console.warn('No statistics found in response');
        setStats(null);
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || err.message || 'Failed to load statistics');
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

      {/* Season Statistics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-500">Matches Played</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.matches_played || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Target className="w-4 h-4 mr-1" />
              Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats?.goals || 0}</div>
            {stats && stats.matches_played > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                {(stats.goals / stats.matches_played).toFixed(2)} per match
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-500">Assists</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{stats?.assists || 0}</div>
            {stats && stats.matches_played > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                {(stats.assists / stats.matches_played).toFixed(2)} per match
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Trophy className="w-4 h-4 mr-1" />
              Average Rating
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${
              (stats?.avg_rating || 0) >= 7 ? 'text-green-600' :
              (stats?.avg_rating || 0) >= 6 ? 'text-blue-600' :
              'text-orange-600'
            }`}>
              {stats?.avg_rating?.toFixed(1) || '0.0'}
            </div>
            <p className="text-xs text-gray-500 mt-1">Out of 10.0</p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart className="h-5 w-5 mr-2" />
              Performance Stats
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Goals</span>
                <span className="font-bold text-lg text-green-600">{stats?.goals || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Assists</span>
                <span className="font-bold text-lg text-blue-600">{stats?.assists || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Corners</span>
                <span className="font-bold text-lg">{stats?.corners || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Throw-ins</span>
                <span className="font-bold text-lg">{stats?.throw_ins || 0}</span>
              </div>
              <div className="border-t pt-3 mt-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Goal Contributions</span>
                  <span className="font-bold text-lg text-purple-600">
                    {(stats?.goals || 0) + (stats?.assists || 0)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" />
              Disciplinary Record
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Yellow Cards</span>
                <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">
                  {stats?.yellow_cards || 0}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Red Cards</span>
                <Badge variant="destructive">
                  {stats?.red_cards || 0}
                </Badge>
              </div>
              {stats && stats.matches_played > 0 && (
                <>
                  <div className="border-t pt-3 mt-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 text-sm">Cards per Match</span>
                      <span className="font-medium">
                        {((stats.yellow_cards + stats.red_cards) / stats.matches_played).toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600">
                      {stats.red_cards === 0 && stats.yellow_cards === 0
                        ? '✨ Clean disciplinary record!'
                        : stats.red_cards === 0
                        ? '👍 No red cards this season'
                        : '⚠️ Watch your discipline'}
                    </p>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
