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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Stethoscope,
  AlertTriangle,
  Users,
  ClipboardCheck,
  Loader2,
  Plus,
  Check,
  X,
  Activity,
} from "lucide-react";
import { medicalApi } from "@/lib/api-helpers";

interface Player {
  user_ID: string;
  user_name: string;
  position: string;
  jersey_number?: number;
  is_injured?: boolean;
}

interface Injury {
  injury_ID: string;
  player_ID: string;
  player_name: string;
  injury_type: string;
  severity: string;
  injury_date: string;
  expected_recovery?: string;
  status: string;
  notes?: string;
}

interface Approval {
  approval_ID: string;
  player_ID: string;
  player_name: string;
  requested_by: string;
  request_date: string;
  notes?: string;
  status: string;
}

interface Treatment {
  treatment_ID: string;
  player_name: string;
  treatment_type: string;
  treatment_date: string;
  notes?: string;
}

const INJURY_TYPES = [
  "Muscle Strain",
  "Ligament Sprain",
  "Fracture",
  "Concussion",
  "Hamstring Injury",
  "ACL Injury",
  "Ankle Sprain",
  "Back Pain",
  "Knee Injury",
  "Other",
];

const SEVERITIES = ["Minor", "Moderate", "Severe"];

export default function MedicalDashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  const [players, setPlayers] = useState<Player[]>([]);
  const [injuries, setInjuries] = useState<Injury[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  
  // Report injury form
  const [showInjuryForm, setShowInjuryForm] = useState(false);
  const [newInjury, setNewInjury] = useState({
    player_id: "",
    injury_type: "",
    severity: "Moderate",
    expected_recovery: "",
    notes: "",
  });
  const [reporting, setReporting] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [playersRes, injuriesRes, approvalsRes] = await Promise.all([
        medicalApi.getPlayers(),
        medicalApi.getActiveInjuries(),
        medicalApi.getPendingApprovals(),
      ]);
      setPlayers(playersRes.data?.players || playersRes.data || []);
      setInjuries(injuriesRes.data?.injuries || injuriesRes.data || []);
      setApprovals(approvalsRes.data?.approvals || approvalsRes.data || []);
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
      if (user.role?.toLowerCase() !== "medical_staff" && user.role?.toLowerCase() !== "medical") {
        router.replace("/dashboard");
        return;
      }
    } catch {
      router.replace("/login");
      return;
    }
    fetchData();
  }, [router]);

  const handleReportInjury = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInjury.player_id || !newInjury.injury_type) {
      setError("Player and injury type are required");
      return;
    }
    try {
      setReporting(true);
      await medicalApi.reportInjury(
        newInjury.player_id,
        newInjury.injury_type,
        newInjury.severity,
        newInjury.expected_recovery,
        newInjury.notes
      );
      setSuccess("Injury reported successfully");
      setShowInjuryForm(false);
      setNewInjury({ player_id: "", injury_type: "", severity: "Moderate", expected_recovery: "", notes: "" });
      fetchData();
    } catch (err) {
      console.error(err);
      setError("Failed to report injury");
    } finally {
      setReporting(false);
    }
  };

  const handleClearInjury = async (injuryId: string) => {
    try {
      await medicalApi.clearInjury(injuryId);
      setSuccess("Player cleared from injury");
      fetchData();
    } catch (err) {
      console.error(err);
      setError("Failed to clear injury");
    }
  };

  const handleApprovalResponse = async (approvalId: string, approved: boolean) => {
    try {
      await medicalApi.respondToApproval(approvalId, approved);
      setSuccess(approved ? "Player approved for training" : "Player not approved");
      fetchData();
    } catch (err) {
      console.error(err);
      setError("Failed to respond to approval request");
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity.toLowerCase()) {
      case "severe":
        return <Badge variant="destructive">{severity}</Badge>;
      case "moderate":
        return <Badge className="bg-yellow-500">{severity}</Badge>;
      case "minor":
      default:
        return <Badge variant="secondary">{severity}</Badge>;
    }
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
            <Stethoscope className="h-6 w-6" />
            Medical Staff Dashboard
          </h1>
          <p className="text-muted-foreground">Manage player injuries and medical approvals</p>
        </div>
        <Button onClick={() => setShowInjuryForm(!showInjuryForm)}>
          <Plus className="mr-2 h-4 w-4" />
          Report Injury
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Active Injuries</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{injuries.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {approvals.filter((a) => a.status === "pending").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Players</CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{players.length}</div>
          </CardContent>
        </Card>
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

      {/* Report Injury Form */}
      {showInjuryForm && (
        <Card>
          <CardHeader>
            <CardTitle>Report New Injury</CardTitle>
            <CardDescription>Document a player&apos;s injury</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleReportInjury} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Player</Label>
                  <Select
                    value={newInjury.player_id}
                    onValueChange={(v) => setNewInjury({ ...newInjury, player_id: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select player" />
                    </SelectTrigger>
                    <SelectContent>
                      {players.map((p) => (
                        <SelectItem key={p.user_ID} value={p.user_ID}>
                          {p.user_name} ({p.position})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Injury Type</Label>
                  <Select
                    value={newInjury.injury_type}
                    onValueChange={(v) => setNewInjury({ ...newInjury, injury_type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {INJURY_TYPES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Severity</Label>
                  <Select
                    value={newInjury.severity}
                    onValueChange={(v) => setNewInjury({ ...newInjury, severity: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SEVERITIES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Expected Recovery Date</Label>
                  <Input
                    type="date"
                    value={newInjury.expected_recovery}
                    onChange={(e) =>
                      setNewInjury({ ...newInjury, expected_recovery: e.target.value })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={newInjury.notes}
                  onChange={(e) => setNewInjury({ ...newInjury, notes: e.target.value })}
                  placeholder="Additional details..."
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowInjuryForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={reporting}>
                  {reporting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Report Injury
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="injuries">
        <TabsList>
          <TabsTrigger value="injuries">
            <AlertTriangle className="mr-2 h-4 w-4" />
            Active Injuries
          </TabsTrigger>
          <TabsTrigger value="approvals">
            <ClipboardCheck className="mr-2 h-4 w-4" />
            Medical Approvals
          </TabsTrigger>
          <TabsTrigger value="players">
            <Users className="mr-2 h-4 w-4" />
            All Players
          </TabsTrigger>
        </TabsList>

        {/* Injuries Tab */}
        <TabsContent value="injuries">
          <Card>
            <CardHeader>
              <CardTitle>Active Injuries</CardTitle>
              <CardDescription>Players currently injured</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Injury Type</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Expected Recovery</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {injuries.map((injury) => (
                    <TableRow key={injury.injury_ID}>
                      <TableCell className="font-medium">{injury.player_name}</TableCell>
                      <TableCell>{injury.injury_type}</TableCell>
                      <TableCell>{getSeverityBadge(injury.severity)}</TableCell>
                      <TableCell>{injury.injury_date}</TableCell>
                      <TableCell>{injury.expected_recovery || "-"}</TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleClearInjury(injury.injury_ID)}
                        >
                          <Activity className="mr-1 h-3 w-3" />
                          Clear
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {injuries.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No active injuries
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Approvals Tab */}
        <TabsContent value="approvals">
          <Card>
            <CardHeader>
              <CardTitle>Medical Approval Requests</CardTitle>
              <CardDescription>Requests from coaches for player clearance</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Requested By</TableHead>
                    <TableHead>Request Date</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {approvals.map((approval) => (
                    <TableRow key={approval.approval_ID}>
                      <TableCell className="font-medium">{approval.player_name}</TableCell>
                      <TableCell>{approval.requested_by}</TableCell>
                      <TableCell>{approval.request_date}</TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {approval.notes || "-"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            approval.status === "approved"
                              ? "default"
                              : approval.status === "rejected"
                              ? "destructive"
                              : "secondary"
                          }
                        >
                          {approval.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {approval.status === "pending" && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="bg-green-500 hover:bg-green-600"
                              onClick={() => handleApprovalResponse(approval.approval_ID, true)}
                            >
                              <Check className="mr-1 h-3 w-3" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleApprovalResponse(approval.approval_ID, false)}
                            >
                              <X className="mr-1 h-3 w-3" />
                              Reject
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {approvals.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No approval requests
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Players Tab */}
        <TabsContent value="players">
          <Card>
            <CardHeader>
              <CardTitle>Team Players</CardTitle>
              <CardDescription>All players in your team</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Player</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>Jersey</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {players.map((player) => (
                    <TableRow key={player.user_ID}>
                      <TableCell className="font-medium">{player.user_name}</TableCell>
                      <TableCell>{player.position}</TableCell>
                      <TableCell>{player.jersey_number || "-"}</TableCell>
                      <TableCell>
                        {player.is_injured ? (
                          <Badge variant="destructive">Injured</Badge>
                        ) : (
                          <Badge className="bg-green-500">Healthy</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {players.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No players found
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
