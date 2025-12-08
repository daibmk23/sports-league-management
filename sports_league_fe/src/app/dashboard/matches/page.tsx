"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Match } from "@/lib/mock-data";
import { statusCodeFrom, statusLabelFrom } from "@/lib/match-utils";
import api from "@/lib/api";
import { ArrowRight, Filter, Calendar } from "lucide-react";

// Helper to get today's date in YYYY-MM-DD format for comparison
const getTodayDateString = () => new Date().toISOString().split('T')[0];

export default function LogMatchResultPage() {
  // Filters: Status, Round, and default to Today's date
  const [matches, setMatches] = useState<Match[]>([]);
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [roundFilter, setRoundFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("today"); // Default to today's matches

  useEffect(() => {
    const fetchMatches = async () => {
      try {
        const res = await api.get("/matches/list/");
        const apiMatches: Match[] = (res.data?.matches || res.data || []).map((m: any) => ({
          id: m.id || m.match_id,
          round: m.round || m.week || 1,
          week: m.week,
          date: m.date_iso || m.date,
          league: m.league,
          status: m.status || "Pending",
          status_code: m.status_code ?? statusCodeFrom(m.status),
          teamHome: m.teamHome || { id: m.home_id, name: m.home_name, roster: [] },
          teamAway: m.teamAway || { id: m.away_id, name: m.away_name, roster: [] },
          score: m.score,
        }));
        setMatches(apiMatches);
      } catch (err) {
        setMatches([]);
      }
    };
    fetchMatches();
  }, []);
  const todayDate = getTodayDateString();

  const filteredMatches = matches
    // FIRST: Filter by date (Today's assigned matches)
    .filter((match) => {
        if (dateFilter === 'today') {
            // Checks if the match date matches today's date
            return match.date === todayDate;
        }
        return true; // Show all matches if filter is 'all'
    })
    // SECOND: Filter by status
    .filter((match) => {
      const statusLabel = statusLabelFrom(match.status_code, match.status);
      return statusFilter === "all" || statusLabel === statusFilter;
    })
    // THIRD: Filter by round
    .filter((match) => {
      return roundFilter === "all" || match.round.toString() === roundFilter;
    });

  const rounds = [...new Set(matches.map((m) => m.round))];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Assigned Matches</CardTitle>
          <CardDescription>
            Select a match to log events or view results.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <span className="text-sm font-medium">Filters</span>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">

            {/* Date Filter (1.a) */}
            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today" className="font-semibold flex items-center">
                    <Calendar className="w-4 h-4 mr-2" />
                    Today's Matches
                </SelectItem>
                <SelectItem value="all">All Matches</SelectItem>
              </SelectContent>
            </Select>

            {/* Status Filter (1.a) */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
                <SelectItem value="Roster Uploaded">Roster Uploaded</SelectItem>
                <SelectItem value="Playing">Playing</SelectItem>
                <SelectItem value="Ended">Ended</SelectItem>
              </SelectContent>
            </Select>

            {/* Round Filter (1.a) */}
            <Select value={roundFilter} onValueChange={setRoundFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Filter by round" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Rounds</SelectItem>
                {rounds.map((round) => (
                  <SelectItem key={round} value={round.toString()}>
                    Round {round}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredMatches.length > 0 ? (
          filteredMatches.map((match) => {
            const statusLabel = statusLabelFrom(match.status_code, match.status);
            const code = match.status_code ?? statusCodeFrom(match.status);
            const isEnded = code === 3;
            return (
              <Card key={match.id} className="flex flex-col justify-between">
                <CardHeader>
                  <CardDescription>Round {match.round} | Date: {match.date}</CardDescription>
                  <CardTitle className="text-2xl">
                    {match.teamHome.name} vs {match.teamAway.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Badge variant={isEnded ? "secondary" : "default"}>
                    {statusLabel} {isEnded && match.score ? `(${match.score})` : ""}
                  </Badge>
                </CardContent>
                <CardFooter>
                  <Button asChild>
                    <Link href={`/dashboard/matches/${match.id}`}>
                      {isEnded ? "View Result" : "Open Match"}
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Link>
                  </Button>
                </CardFooter>
              </Card>
            );
          })
        ) : (
          <p className="text-gray-500">No matches found for the selected filters.</p>
        )}
      </div>
    </div>
  );
}
