"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  User,
  Dumbbell,
  TrendingUp,
  Calendar,
  Loader2,
  Check,
  X,
  Trophy,
  Target,
  Activity,
  DollarSign,
} from "lucide-react";
import { playerApi } from "@/lib/api-helpers";

interface Profile {
  user_ID: string;
  user_name: string;
  email: string;
  position: string;
  age: number;
  nationality: string;
  height?: number;
  weight?: number;
  market_value: number;
  overall_rating: number;
  team_name?: string;
  jersey_number?: number;
  contract_end_date?: string;
  wage?: number;
}

interface Stats {
  matches_played: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_cards: number;
  minutes_played: number;
  clean_sheets?: number;
}

interface Training {
  training_ID: string;
  training_date: string;
  training_type: string;
  status: string;
  notes?: string;
}

export default function PlayerDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [transferListed, setTransferListed] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [profileRes, statsRes, trainingsRes, transferRes] = await Promise.all([
        playerApi.getProfile(),
        playerApi.getStats(),
        playerApi.getTrainingInvitations(),
        playerApi.getTransferStatus(),
      ]);
      setProfile(profileRes.data?.profile || profileRes.data);
      setStats(statsRes.data?.stats || statsRes.data);
      setTrainings(trainingsRes.data?.invitations || trainingsRes.data || []);
      setTransferListed(transferRes.data?.is_listed || false);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const raw = localStorage.getItem("sport_league_user");
    if (!raw) {
      router.replace("/login");
      return;
    }
    try {
      const user = JSON.parse(raw);
      if (user.role?.toLowerCase() !== "player") {
        router.replace("/dashboard");
        return;
      }
    } catch {
      router.replace("/login");
      return;
    }
    fetchData();
  }, [router]);

  const handleTrainingResponse = async (trainingId: string, response: 'accept' | 'reject') => {
    try {
      await playerApi.respondToTraining(trainingId, response);
      setSuccess(response === 'accept' ? "Training accepted" : "Training declined");
      fetchData();
    } catch (err) {
      console.error(err);
      setError("Failed to respond to training invitation");
    }
  };

  const handleRequestTransferListing = async () => {
    try {
      await playerApi.requestTransferListing();
      setSuccess("Transfer listing requested");
      setTransferListed(true);
    } catch (err) {
      console.error(err);
      setError("Failed to request transfer listing");
    }
  };

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <User className="h-6 w-6" />
            Player Dashboard
          </h1>
          <p className="text-muted-foreground">
            Welcome, {profile?.user_name || "Player"}
          </p>
        </div>
      </div>

      {/* Alerts */}
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
          <Button variant="ghost" size="sm" className="ml-4" onClick={() => setError(null)}>
            Dismiss
          </Button>
        </div>
      )}
      {success && (
        <div className="rounded-md border border-green-200 bg-green-50 p-4 text-green-700">
          {success}
          <Button variant="ghost" size="sm" className="ml-4" onClick={() => setSuccess(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {/* Profile Card */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Profile Information</CardTitle>
            <CardDescription>Your player details</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{profile?.user_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Position</p>
                <Badge variant="outline">{profile?.position}</Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Team</p>
                <p className="font-medium">{profile?.team_name || "Free Agent"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Jersey Number</p>
                <p className="font-medium">{profile?.jersey_number || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Age</p>
                <p className="font-medium">{profile?.age}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Nationality</p>
                <p className="font-medium">{profile?.nationality}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Height / Weight</p>
                <p className="font-medium">
                  {profile?.height ? `${profile.height} cm` : "-"} /{" "}
                  {profile?.weight ? `${profile.weight} kg` : "-"}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Contract Until</p>
                <p className="font-medium">{profile?.contract_end_date || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Weekly Wage</p>
                <p className="font-medium">
                  {profile?.wage ? formatMoney(profile.wage) : "-"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Value & Rating</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-green-500" />
                <span className="text-sm text-muted-foreground">Market Value</span>
              </div>
              <span className="text-xl font-bold">
                {formatMoney(profile?.market_value || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-500" />
                <span className="text-sm text-muted-foreground">Overall Rating</span>
              </div>
              <span className="text-xl font-bold">{profile?.overall_rating || 0}</span>
            </div>
            <div className="pt-4 border-t">
              {transferListed ? (
                <Badge className="w-full justify-center py-2 bg-yellow-500">
                  Listed for Transfer
                </Badge>
              ) : (
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={handleRequestTransferListing}
                >
                  Request Transfer Listing
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="stats">
        <TabsList>
          <TabsTrigger value="stats">
            <TrendingUp className="mr-2 h-4 w-4" />
            Season Stats
          </TabsTrigger>
          <TabsTrigger value="training">
            <Dumbbell className="mr-2 h-4 w-4" />
            Training ({trainings.filter((t) => t.status === "pending").length})
          </TabsTrigger>
        </TabsList>

        {/* Stats Tab */}
        <TabsContent value="stats">
          <Card>
            <CardHeader>
              <CardTitle>Season Statistics</CardTitle>
              <CardDescription>Your performance this season</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">Matches</span>
                    </div>
                    <p className="text-2xl font-bold">{stats?.matches_played || 0}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Target className="h-4 w-4 text-green-500" />
                      <span className="text-sm text-muted-foreground">Goals</span>
                    </div>
                    <p className="text-2xl font-bold">{stats?.goals || 0}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Trophy className="h-4 w-4 text-blue-500" />
                      <span className="text-sm text-muted-foreground">Assists</span>
                    </div>
                    <p className="text-2xl font-bold">{stats?.assists || 0}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="h-4 w-4 text-purple-500" />
                      <span className="text-sm text-muted-foreground">Minutes</span>
                    </div>
                    <p className="text-2xl font-bold">{stats?.minutes_played || 0}</p>
                  </CardContent>
                </Card>
              </div>
              
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-yellow-50 border border-yellow-200">
                  <span className="text-yellow-700">Yellow Cards</span>
                  <Badge className="bg-yellow-500">{stats?.yellow_cards || 0}</Badge>
                </div>
                <div className="flex items-center justify-between p-4 rounded-lg bg-red-50 border border-red-200">
                  <span className="text-red-700">Red Cards</span>
                  <Badge variant="destructive">{stats?.red_cards || 0}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Training Tab */}
        <TabsContent value="training">
          <Card>
            <CardHeader>
              <CardTitle>Training Invitations</CardTitle>
              <CardDescription>Respond to training sessions from your coach</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {trainings.map((training) => (
                    <TableRow key={training.training_ID}>
                      <TableCell>{training.training_date}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{training.training_type}</Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {training.notes || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            training.status === "accepted"
                              ? "default"
                              : training.status === "rejected"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {training.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {training.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="bg-green-500 hover:bg-green-600"
                              onClick={() => handleTrainingResponse(training.training_ID, "accept")}
                            >
                              <Check className="mr-1 h-3 w-3" />
                              Accept
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleTrainingResponse(training.training_ID, "reject")}
                            >
                              <X className="mr-1 h-3 w-3" />
                              Decline
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {trainings.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No training invitations
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
