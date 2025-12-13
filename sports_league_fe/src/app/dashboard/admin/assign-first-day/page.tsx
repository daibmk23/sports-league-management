"use client";

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { adminApi } from '@/lib/api-helpers';
import { Calendar, Clock, Users, User } from 'lucide-react';

interface League {
  league_ID: string;
  name: string;
  start_day: number;
  start_month: number;
  start_year: number;
}

interface Match {
  match_ID: string;
  home_team: string;
  away_team: string;
  match_day: number;
  match_month: number;
  match_year: number;
  status: string;
  referee_name?: string;
  referee_id?: string;
}

interface Referee {
  user_ID?: string;
  referee_ID?: string;
  user_name?: string;
  name?: string;
  surname?: string;
  licence_no?: string;
}

export default function AssignFirstDay() {
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>('');
  const [leagueDetail, setLeagueDetail] = useState<League | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [firstDayMatches, setFirstDayMatches] = useState<Match[]>([]);
  const [referees, setReferees] = useState<Referee[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigningMatch, setAssigningMatch] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await adminApi.getLeagues();
        const ls = data.leagues || [];
        setLeagues(ls);
        if (ls.length > 0) {
          setSelectedLeague(ls[0].league_ID);
        }
      } catch (e) {
        console.error('Failed to load leagues', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedLeague) return;
    (async () => {
      setLoading(true);
      try {
        const [leagueResp, fixturesResp, refsResp] = await Promise.all([
          adminApi.getLeague(selectedLeague),
          adminApi.getFixtures(selectedLeague),
          adminApi.getReferees(selectedLeague),
        ]);

        const lg = leagueResp.league as League;
        setLeagueDetail(lg);
        const allMatches: Match[] = fixturesResp.matches || [];
        setMatches(allMatches);
        setReferees(refsResp.referees || []);

        // compute first playing day = start_date + 1 day
        const startDate = new Date(lg.start_year, lg.start_month - 1, lg.start_day);
        const firstPlay = new Date(startDate);
        firstPlay.setDate(startDate.getDate() + 1);

        const fMatches = allMatches.filter((m) => (
          m.match_day === firstPlay.getDate() &&
          m.match_month === firstPlay.getMonth() + 1 &&
          m.match_year === firstPlay.getFullYear()
        ));
        setFirstDayMatches(fMatches);
      } catch (e) {
        console.error('Failed to load first-day matches', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedLeague]);

  const handleAssignReferee = async (matchId: string, refereeId: string) => {
    try {
      await adminApi.assignReferee(matchId, refereeId);
      // refresh matches
      const fixturesResp = await adminApi.getFixtures(selectedLeague);
      const allMatches: Match[] = fixturesResp.matches || [];
      setMatches(allMatches);

      // recompute first day matches
      if (leagueDetail) {
        const startDate = new Date(leagueDetail.start_year, leagueDetail.start_month - 1, leagueDetail.start_day);
        const firstPlay = new Date(startDate);
        firstPlay.setDate(startDate.getDate() + 1);
        const fMatches = allMatches.filter((m) => (
          m.match_day === firstPlay.getDate() &&
          m.match_month === firstPlay.getMonth() + 1 &&
          m.match_year === firstPlay.getFullYear()
        ));
        setFirstDayMatches(fMatches);
      }
      setAssigningMatch(null);
    } catch (e: unknown) {
      console.error('Failed to assign referee', e);
      const err = e as { response?: { data?: { error?: string } } };
      alert(err.response?.data?.error || 'Failed to assign referee. See console for details.');
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center gap-4">
        <h1 className="text-2xl font-semibold">Assign First-Day Referees</h1>
        <div className="ml-auto">
          <select
            value={selectedLeague}
            onChange={(e) => setSelectedLeague(e.target.value)}
            className="p-2 border rounded"
          >
            {leagues.map((l) => (
              <option key={l.league_ID} value={l.league_ID}>{l.name}</option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Matches on the First Playing Day</CardTitle>
          <CardDescription>
            List of matches scheduled on the day after the league start date.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {firstDayMatches.length === 0 ? (
            <div>No matches scheduled for the league's first playing day.</div>
          ) : (
            <div className="grid gap-4">
              {firstDayMatches.map((m) => {
                // compute referees already assigned on the same calendar day (across all fixtures)
                const assignedOnSameDay = matches
                  .filter(x => x.match_day === m.match_day && x.match_month === m.match_month && x.match_year === m.match_year)
                  .map(x => x.referee_id || (x as any).referee_ID)
                  .filter(Boolean);
                return (
                  <div key={m.match_ID} className="flex items-center justify-between p-4 border rounded">
                    <div>
                      <div className="font-medium">{m.home_team} vs {m.away_team}</div>
                      <div className="text-sm text-gray-500">{m.match_day}/{m.match_month}/{m.match_year}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {m.referee_name ? (
                        <div className="px-3 py-1 rounded bg-green-50 border text-green-700">{m.referee_name}</div>
                      ) : assigningMatch === m.match_ID ? (
                        <div className="bg-white border rounded shadow p-2">
                          {referees.map((ref) => {
                            const refId = (ref as any).referee_ID || (ref as any).user_ID;
                            const alreadyAssigned = assignedOnSameDay.includes(refId);
                            return (
                              <button
                                key={refId}
                                onClick={() => !alreadyAssigned && handleAssignReferee(m.match_ID, refId)}
                                disabled={alreadyAssigned}
                                className={`block w-full text-left px-2 py-1 rounded ${alreadyAssigned ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-100'}`}
                              >
                                {(ref as any).user_name || (ref as any).name} {(ref as any).surname || ''}
                                <span className="text-gray-400 text-xs ml-2">{(ref as any).licence_no || ''}</span>
                                {alreadyAssigned && <span className="text-red-500 text-xs ml-2">(assigned)</span>}
                              </button>
                            );
                          })}
                          <div className="mt-2">
                            <Button variant="outline" onClick={() => setAssigningMatch(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <Button onClick={() => setAssigningMatch(m.match_ID)} variant="outline">
                          <User className="w-4 h-4 mr-2" /> Assign Referee
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
