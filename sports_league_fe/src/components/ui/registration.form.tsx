"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";

type Role = "player" | "coach" | "referee" | "medical_staff";

interface Team {
  team_id: string;
  name: string;
  has_coach?: boolean;
  has_medical_staff?: boolean;
}

interface League {
  league_id: string;
  name: string;
}

const normalizeTeam = (
  team: any,
  missingRole?: Extract<Role, "coach" | "medical_staff">
): Team | null => {
  if (!team) return null;
  const teamId =
    team.team_id ?? team.team_ID ?? team.teamId ?? team.id;
  const name = team.name ?? team.team_name ?? "";

  if (!teamId) return null;

  const normalized: Team = {
    team_id: String(teamId),
    name: String(name || `Team ${teamId}`),
  };

  const coachAttached =
    team.coach_id ??
    team.coach_ID ??
    team.coach ??
    team.coach_name;
  const hasCoach =
    typeof team.has_coach === "boolean"
      ? team.has_coach
      : coachAttached
        ? true
        : missingRole === "coach"
        ? false
        : undefined;
  const medicalAttached =
    team.medical_staff_id ??
    team.medicalStaffId ??
    team.medical_staff ??
    team.medical_staff_name ??
    team.medical_name;
  const hasMedical =
    typeof team.has_medical_staff === "boolean"
      ? team.has_medical_staff
      : medicalAttached
        ? true
        : missingRole === "medical_staff"
        ? false
        : undefined;

  if (typeof hasCoach === "boolean") normalized.has_coach = hasCoach;
  if (typeof hasMedical === "boolean")
    normalized.has_medical_staff = hasMedical;

  return normalized;
};

const normalizeTeamList = (
  list: any,
  missingRole?: Extract<Role, "coach" | "medical_staff">
) => {
  if (!Array.isArray(list)) return [];
  return list
    .map((team) => normalizeTeam(team, missingRole))
    .filter((team): team is Team => Boolean(team));
};

const mergeTeamsById = (lists: Team[]) => {
  const map = new Map<string, Team>();
  lists.forEach((team) => {
    if (!team.team_id) return;
    const existing = map.get(team.team_id);
    if (existing) {
      map.set(team.team_id, {
        ...existing,
        ...team,
        has_coach:
          typeof team.has_coach === "boolean"
            ? team.has_coach
            : existing.has_coach,
        has_medical_staff:
          typeof team.has_medical_staff === "boolean"
            ? team.has_medical_staff
            : existing.has_medical_staff,
      });
    } else {
      map.set(team.team_id, team);
    }
  });
  return Array.from(map.values());
};

const normalizeLeagueList = (list: any): League[] => {
  if (!Array.isArray(list)) return [];
  return list
    .map((league) => {
      const id =
        league?.league_id ??
        league?.league_ID ??
        league?.id ??
        league?.leagueId;
      if (!id) return null;
      return {
        league_id: String(id),
        name: String(league?.name ?? league?.league_name ?? ""),
      };
    })
    .filter((league): league is League => Boolean(league));
};

function SearchableSelect({
  label,
  name,
  options,
  placeholder,
  valueKey = "name",
  labelKey = "name",
  onChange,
  disabled,
  disabledOptions = [],
  disabledMessage = "Already assigned",
}: {
  label: string;
  name: string;
  options: any[];
  placeholder?: string;
  valueKey?: string;
  labelKey?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  disabledOptions?: string[];
  disabledMessage?: string;
}) {
  const [query, setQuery] = useState("");
  const [selectedValue, setSelectedValue] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = options.filter((o) =>
    (o[labelKey] || "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-2 relative">
      <Label>{label}</Label>
      <input type="hidden" name={name} value={selectedValue} />
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder ?? "Search..."}
        disabled={disabled}
      />
      {open && !disabled && (
        <div
          className="absolute top-[88px] z-20 w-full bg-white border rounded-md shadow-sm max-h-48 overflow-y-auto"
          onMouseLeave={() => setOpen(false)}
        >
          {filtered.length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              No results
            </div>
          )}
          {filtered.map((opt) => {
            const value = opt[valueKey];
            const isDisabled = disabledOptions.includes(value);
            return (
              <button
                key={value}
                type="button"
                className={`w-full text-left px-3 py-2 text-sm ${
                  isDisabled 
                    ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
                    : "hover:bg-slate-100"
                }`}
                onClick={() => {
                  if (!isDisabled) {
                    setQuery(opt[labelKey]);
                    setSelectedValue(value);
                    setOpen(false);
                    if (onChange) onChange(value);
                  }
                }}
                disabled={isDisabled}
              >
                {opt[labelKey]}
                {isDisabled && (
                  <span className="ml-2 text-xs text-red-400">({disabledMessage})</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const ROLE_LABELS: Record<Role, string> = {
  player: "Player",
  coach: "Coach",
  referee: "Referee",
  medical_staff: "Medical Staff",
};

export function RegistrationForm() {
  const [role, setRole] = useState<Role>("player");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [generatedId, setGeneratedId] = useState<string>("");
  const [loadingId, setLoadingId] = useState<boolean>(true);
  const router = useRouter();

  const [teams, setTeams] = useState<Team[]>([]);
  const [coachTeams, setCoachTeams] = useState<Team[]>([]);
  const [medicalTeams, setMedicalTeams] = useState<Team[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>("");
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [loadingLeagues, setLoadingLeagues] = useState(false);

  useEffect(() => {
    // Fetch leagues on mount
    fetchRegistrationOptions();
  }, []);

  useEffect(() => {
    fetchId(role);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  useEffect(() => {
    // Reset league selection and dependent lists when switching roles so choices don't bleed across.
    setSelectedLeague("");
    setTeams([]);
    setCoachTeams([]);
    setMedicalTeams([]);
  }, [role]);

  useEffect(() => {
    if (selectedLeague) {
      fetchRegistrationOptions(selectedLeague);
    } else {
      // Clear team options when league not selected
      setTeams([]);
      setCoachTeams([]);
      setMedicalTeams([]);
    }
  }, [selectedLeague]);

  async function fetchRegistrationOptions(leagueId?: string) {
    try {
      if (leagueId) setLoadingTeams(true);
      setLoadingLeagues(true);
      const { default: api } = await import("@/lib/api");
      // Use the single endpoint that returns both teams and leagues
      const res = await api.get("/auth/registration-options", {
        params: leagueId ? { league_id: leagueId } : undefined,
      });
      const data = res.data || {};

      // Backend returns { teams_need_coach, teams_need_medical }; keep compatibility if it ever returns a plain teams array.
      const teamsPayload = data.teams ?? data;
      const coachSource =
        teamsPayload?.teams_need_coach ?? data?.teams_need_coach ?? [];
      const medicalSource =
        teamsPayload?.teams_need_medical ?? data?.teams_need_medical ?? [];
      const hasCoachList =
        Array.isArray(teamsPayload?.teams_need_coach) ||
        Array.isArray(data?.teams_need_coach);
      const hasMedicalList =
        Array.isArray(teamsPayload?.teams_need_medical) ||
        Array.isArray(data?.teams_need_medical);

      const normalizedCoachTeams = normalizeTeamList(coachSource, "coach");
      const normalizedMedicalTeams = normalizeTeamList(
        medicalSource,
        "medical_staff"
      );
      const fallbackTeams = Array.isArray(teamsPayload)
        ? normalizeTeamList(teamsPayload)
        : [];

      const mergedTeams = mergeTeamsById([
        ...fallbackTeams,
        ...normalizedCoachTeams,
        ...normalizedMedicalTeams,
      ]);

      if (leagueId) {
        setTeams(mergedTeams);
        setCoachTeams(
          hasCoachList ? normalizedCoachTeams : fallbackTeams
        );
        setMedicalTeams(
          hasMedicalList ? normalizedMedicalTeams : fallbackTeams
        );
      }

      setLeagues(normalizeLeagueList(data?.leagues));
    } catch (err) {
      console.error("Failed to fetch registration options:", err);
      if (leagueId) {
        setTeams([]);
        setCoachTeams([]);
        setMedicalTeams([]);
      }
      setLeagues([]);
    } finally {
      if (leagueId) setLoadingTeams(false);
      setLoadingLeagues(false);
    }
  }

  async function fetchId(currentRole: Role) {
    try {
      setError(null);
      setSuccess(null);
      setLoadingId(true);
      const { default: api } = await import("@/lib/api");
      const res = await api.get("/auth/next-id/", {
        params: { role: currentRole },
      });
      const idFromApi = res.data?.user_id || "";
      if (!idFromApi) {
        setGeneratedId("");
        setError("Unable to fetch a user ID. Please retry.");
        return;
      }
      setGeneratedId(idFromApi);
    } catch (err) {
      console.error("ID generation error:", err);
      setGeneratedId("");
      setError("Unable to fetch a user ID. Please retry.");
    } finally {
      setLoadingId(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    setSuccess(null);

    const userName = (formData.get("user_name") as string | null)?.trim() || "";
    const email = (formData.get("email") as string | null)?.trim() || "";
    const password = (formData.get("password") as string | null) || "";
    const leagueId =
      role === "player"
        ? ""
        : selectedLeague ||
          ((formData.get("league_id") as string | null)?.trim() || "");

    if (!userName || !email || !password) {
      setError("Username, email and password are required.");
      return;
    }
    if (!generatedId) {
      setError("User ID is missing. Please refresh to generate one.");
      return;
    }
    if (role !== "player" && !leagueId) {
      setError("Please select a league.");
      return;
    }

    const payload: Record<string, any> = {
      user_name: userName,
      email: email,
      password,
      role,
      user_id: generatedId,
    };

    if (role !== "player" && leagueId) {
      payload.league_id = leagueId;
    }

    if (role === "player") {
      payload.position = (formData.get("position") as string | null) || undefined;
      payload.nationality = (formData.get("nationality") as string | null) || undefined;
      payload.age = formData.get("age") ? Number(formData.get("age")) : 20;
      payload.height = formData.get("height") ? Number(formData.get("height")) : undefined;
      payload.weight = formData.get("weight") ? Number(formData.get("weight")) : undefined;
      payload.market_value = formData.get("market_value") ? Number(formData.get("market_value")) : 100000;
    }

    if (role === "coach") {
      payload.preferred_formation = (formData.get("preferred_formation") as string | null) || undefined;
      payload.team_id = (formData.get("team_id") as string | null) || undefined;
      if (!payload.team_id) {
        setError("Please select a team.");
        return;
      }
    }

    if (role === "referee") {
      payload.licence_no = (formData.get("licence_no") as string | null) || undefined;
      payload.years_of_experience = formData.get("experience_years") ? Number(formData.get("experience_years")) : undefined;
      payload.league_id = leagueId;
    }

    if (role === "medical_staff") {
      payload.specialization = (formData.get("specialization") as string | null) || undefined;
      payload.years_of_experience = formData.get("experience_years") ? Number(formData.get("experience_years")) : undefined;
      payload.team_id = (formData.get("team_id") as string | null) || undefined;
      if (!payload.team_id) {
        setError("Please select a team.");
        return;
      }
    }

    try {
      setSubmitting(true);
      const { default: api } = await import("@/lib/api");
      const res = await api.post("/auth/register/", payload);
      const newId = res.data?.user_id || generatedId;
      setSuccess(`Account created! Your User ID is ${newId}. Redirecting to login...`);
      setTimeout(() => router.push("/login"), 1500);
    } catch (err: any) {
      const message = err?.response?.data?.error || "Registration failed. Please try again.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  const coachOptions = coachTeams;
  const medicalOptions = medicalTeams;
  const teamsWithCoach = teams.filter((t) => t.has_coach).map((t) => t.team_id);
  const teamsWithMedical = teams
    .filter((t) => t.has_medical_staff)
    .map((t) => t.team_id);

  return (
    <Card className="max-w-4xl mx-auto border-4 border-t-8 border-t-blue-600 shadow-xl">
      <CardHeader className="bg-slate-50 border-b p-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 p-2 rounded-lg">
            <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <div>
            <CardTitle className="text-xl">League Member Registration</CardTitle>
            <p className="text-sm text-gray-500">Create your account to join the Sports League Management System.</p>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-8 pt-6 pb-10">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
              {success}
            </div>
          )}

          <h3 className="text-lg font-semibold border-b pb-2">Personal & Account Details</h3>
          
          <div className="grid gap-6 md:grid-cols-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="user_id">Your User ID</Label>
              <Input id="user_id" name="user_id" value={generatedId} readOnly className="bg-gray-50" />
              <p className="text-xs text-muted-foreground">
                {loadingId ? "Generating..." : generatedId ? "Use this ID to sign in." : "Error generating ID."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fetchId(role)}
                disabled={loadingId}
              >
                {loadingId ? "Generating..." : "Regenerate"}
              </Button>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="user_name">Username</Label>
              <Input id="user_name" name="user_name" required placeholder="john_doe" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" required placeholder="john@example.com" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" required />
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <Label className="block text-lg font-semibold">Select Your Role</Label>
            <RadioGroup className="flex flex-wrap gap-8" value={role} onValueChange={(val) => setRole(val as Role)}>
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer font-medium">
                  <RadioGroupItem value={value} id={value} />
                  <span>{label}</span>
                </label>
              ))}
            </RadioGroup>
          </div>

          <Separator />

          {role !== "player" && (
            <>
              <div className="space-y-2">
                <Label className="block text-lg font-semibold">Select League</Label>
                <p className="text-sm text-gray-600">
                  Choose the league for registration. Teams and eligibility will be filtered by this selection.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  <SearchableSelect
                    label="League *"
                    name="league_id"
                    key={`league-${role}`}
                    options={leagues}
                    placeholder={loadingLeagues ? "Loading leagues..." : "Search league..."}
                    valueKey="league_id"
                    labelKey="name"
                    disabled={loadingLeagues}
                    onChange={(val) => setSelectedLeague(val)}
                  />
                  <div className="text-sm text-gray-500">
                    {selectedLeague
                      ? "Teams below will be filtered by this league."
                      : "Select a league to load eligible teams for coach or medical staff."}
                  </div>
                </div>
              </div>

              <Separator />
            </>
          )}

          {role === "player" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-blue-700">Player Details</h3>
              <p className="text-sm text-gray-600 bg-blue-50 p-3 rounded-md">
                As a player, you will be automatically listed in the transfer market. Coaches can purchase you for their teams using your asking price.
              </p>
              <div className="grid gap-6 md:grid-cols-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="position">Position *</Label>
                  <Input id="position" name="position" required placeholder="e.g., Forward, Midfielder, Defender" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="nationality">Nationality *</Label>
                  <Input id="nationality" name="nationality" required placeholder="e.g., Turkey" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="age">Age *</Label>
                  <Input id="age" name="age" type="number" min={16} max={50} required placeholder="22" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="market_value">Market Value ($) *</Label>
                  <Input id="market_value" name="market_value" type="number" min={10000} defaultValue={100000} required />
                  <p className="text-xs text-muted-foreground">Set your asking price for the transfer market.</p>
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input id="height" name="height" type="number" min={100} max={250} placeholder="180" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input id="weight" name="weight" type="number" min={40} max={150} placeholder="75" />
                </div>
              </div>
            </div>
          )}

          {role === "coach" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-red-700">Coach Details</h3>
              <p className="text-sm text-gray-600 bg-red-50 p-3 rounded-md">
                Each team can have only one coach. Teams already assigned a coach are marked and cannot be selected.
              </p>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="preferred_formation">Preferred Formation</Label>
                  <Input id="preferred_formation" name="preferred_formation" placeholder="e.g., 4-3-3, 4-4-2, 3-5-2" />
                </div>
                <SearchableSelect
                  label="Select Team *"
                  name="team_id"
                  key={`coach-${selectedLeague}`}
                  options={coachOptions}
                  placeholder={
                    !selectedLeague
                      ? "Select a league first"
                      : loadingTeams
                        ? "Loading teams..."
                        : "Search team..."
                  }
                  valueKey="team_id"
                  labelKey="name"
                  disabled={loadingTeams || !selectedLeague}
                  disabledOptions={teamsWithCoach}
                  disabledMessage="Has coach"
                />
              </div>
            </div>
          )}

          {role === "referee" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-yellow-700">Referee Details</h3>
              <p className="text-sm text-gray-600 bg-yellow-50 p-3 rounded-md">
                Select the league you will officiate matches in. You will be assigned to matches by the league administrator.
              </p>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="licence_no">Licence Number *</Label>
                  <Input id="licence_no" name="licence_no" required placeholder="REF-2024-001" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="experience_years">Years of Experience *</Label>
                  <Input id="experience_years" name="experience_years" type="number" min={0} required placeholder="5" />
                </div>
              </div>
            </div>
          )}

          {role === "medical_staff" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-indigo-700">Medical Staff Details</h3>
              <p className="text-sm text-gray-600 bg-indigo-50 p-3 rounded-md">
                Each team can have only one medical staff member. You will approve/reject injured player participation requests from coaches.
              </p>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="specialization">Specialization</Label>
                  <Input id="specialization" name="specialization" placeholder="e.g., Sports Medicine, Physiotherapy" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="experience_years">Years of Experience *</Label>
                  <Input id="experience_years" name="experience_years" type="number" min={0} required placeholder="5" />
                </div>
                <SearchableSelect
                  label="Select Team *"
                  name="team_id"
                  key={`medical-${selectedLeague}`}
                  options={medicalOptions}
                  placeholder={
                    !selectedLeague
                      ? "Select a league first"
                      : loadingTeams
                        ? "Loading teams..."
                        : "Search team..."
                  }
                  valueKey="team_id"
                  labelKey="name"
                  disabled={loadingTeams || !selectedLeague}
                  disabledOptions={teamsWithMedical}
                  disabledMessage="Has medical staff"
                />
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col md:flex-row md:items-center justify-between bg-slate-50 border-t p-4 gap-3">
          <p className="text-sm text-gray-500">By registering, you agree to the league terms and conditions.</p>
          <Button type="submit" className="px-8 bg-blue-600 hover:bg-blue-500 text-white" disabled={submitting || loadingId}>
            {submitting ? "Creating Account..." : "Register Account"}
          </Button>
          <div className="text-sm text-gray-600">
            Already have an account?{" "}
            <Link className="text-blue-600 hover:underline" href="/login">Sign in</Link>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
