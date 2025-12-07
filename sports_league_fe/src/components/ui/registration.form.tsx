"use client";

import React, { useState } from "react";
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
import { ShieldCheck } from "lucide-react"; // Added icons
import Image from 'next/image';

type Role = "player" | "coach" | "referee" | "medical_staff";

// demo data – replace with your DB data later
const TEAMS = [
  "Ankara FC",
  "Bilkent United",
  "METU Rovers",
  "Hacettepe City",
  "Gençler SK",
];

const LEAGUES = [
  "Super League",
  "First League",
  "U-21 League",
  "Women’s League",
  "Local Amateur",
];

/* simple searchable dropdown – no external deps */
function SearchableSelect({
  label,
  name,
  options,
  placeholder,
}: {
  label: string;
  name: string;
  options: string[];
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const filtered = options.filter((o) =>
    o.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-2 relative">
      <Label>{label}</Label>
      <input type="hidden" name={name} value={query} />
      <Input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder ?? "Search..."}
      />
      {open && (
        <div
          className="absolute top-[88px] z-20 w-full bg-white border rounded-md shadow-sm max-h-48 overflow-y-auto"
          onMouseLeave={() => setOpen(false)}
        >
          {filtered.length === 0 && (
            <div className="px-3 py-2 text-sm text-muted-foreground">
              No results
            </div>
          )}
          {filtered.map((opt) => (
            <button
              key={opt}
              type="button"
              className="w-full text-left px-3 py-2 text-sm hover:bg-slate-100"
              onClick={() => {
                setQuery(opt);
                setOpen(false);
              }}
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const ROLE_LABELS: Record<Role, string> = {
  player: "Player",
  coach: "Coach",
  referee: "Referee",
  medical_staff: "Medical staff",
};

export function RegistrationForm() {
  const [role, setRole] = useState<Role>("player");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    setSuccess(null);

    const username =
      (formData.get("user_name") as string | null)?.trim() ||
      (formData.get("user_ID") as string | null)?.trim() ||
      "";
    const password = (formData.get("password") as string | null) || "";

    if (!username || !password) {
      setError("Username and password are required.");
      return;
    }

    const payload: Record<string, any> = {
      username,
      password,
      role,
    };

    if (role === "player") {
      payload.position = (formData.get("position") as string | null) || undefined;
      payload.age = formData.get("age")
        ? Number(formData.get("age"))
        : undefined;
      payload.nationality =
        (formData.get("nationality") as string | null) || undefined;
    }

    try {
      setSubmitting(true);
      const { default: api } = await import("@/lib/api");
      await api.post("/auth/register/", payload);
      setSuccess("Account created. You can now sign in.");
      // Small delay so the user can read the success message
      setTimeout(() => router.push("/login"), 500);
    } catch (err: any) {
      const message =
        err?.response?.data?.error || "Registration failed. Please try again.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="max-w-4xl mx-auto border-4 border-t-8 border-t-blue-600 shadow-xl">
      <CardHeader className="bg-slate-50 border-b p-4">
        <div className="flex items-center gap-4">
          <Image src="/logo.jpg" alt="Logo" width={50} height={50} className="rounded-full"/>
          <div>
            <CardTitle className="text-xl">
              League Member Registration
            </CardTitle>
            <p className="text-sm text-gray-500">
              Create your account to join the **Sports League Management System**.
            </p>
          </div>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-8 pt-6">
          <h3 className="text-lg font-semibold border-b pb-2">
            Personal & Account Details
          </h3>
          {/* COMMON FIELDS */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="user_ID">User ID (Max 8 characters)</Label>
              <Input id="user_ID" name="user_ID" maxLength={8} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="user_name">Full Name</Label>
              <Input id="user_name" name="user_name" required />
            </div>
          </div>

          <div className="flex flex-col gap-2 md:w-1/2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required />
          </div>

          <Separator />

          {/* ROLE SELECTOR */}
          <div className="space-y-4">
            <Label className="block text-lg font-semibold">
              Select Your Role
            </Label>
            <RadioGroup
              className="flex flex-wrap gap-8"
              value={role}
              onValueChange={(val) => setRole(val as Role)}
            >
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer font-medium">
                  <RadioGroupItem value={value} id={value} />
                  <span>{label}</span>
                </label>
              ))}
            </RadioGroup>
          </div>

          <Separator />

          {/* ROLE-SPECIFIC BLOCKS */}
          {role === "player" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-blue-700">
                Player Details
              </h3>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="position">Position</Label>
                  <Input id="position" name="position" required placeholder="Forward" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="age">Age</Label>
                  <Input id="age" name="age" type="number" min={0} required />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="nationality">Nationality</Label>
                  <Input id="nationality" name="nationality" required placeholder="Turkey" />
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-4">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input id="height" name="height" type="number" min={1} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input id="weight" name="weight" type="number" min={1} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="wage">Wage (Annual)</Label>
                  <Input id="wage" name="wage" type="number" step="0.01" min={0} placeholder="0.00" />
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="contract_date">Contract Start Date</Label>
                  <Input id="contract_date" name="contract_date" type="date" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="contract_end_date">Contract End Date</Label>
                  <Input id="contract_end_date" name="contract_end_date" type="date" />
                </div>
              </div>
            </div>
          )}

          {role === "coach" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-red-700">
                Coach Details
              </h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="prefferred_formation">Preferred Formation</Label>
                  <Input
                    id="prefferred_formation"
                    name="prefferred_formation"
                    placeholder="4-3-3"
                  />
                </div>
                {/* league */}
                <SearchableSelect
                    label="League Affiliation"
                    name="league_name"
                    options={LEAGUES}
                    placeholder="Search league..."
                />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                {/* team */}
                <SearchableSelect
                  label="Team Affiliation"
                  name="team_name"
                  options={TEAMS}
                  placeholder="Search team..."
                />
              </div>
            </div>
          )}

          {role === "referee" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-yellow-700">
                Referee Details
              </h3>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="licence_no">Licence No</Label>
                  <Input id="licence_no" name="licence_no" required />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="years_of_experience">Years of Experience</Label>
                  <Input
                    id="years_of_experience"
                    name="years_of_experience"
                    type="number"
                    min={0}
                    required
                  />
                </div>
              </div>
            </div>
          )}

          {role === "medical_staff" && (
            <div className="space-y-6">
              <h3 className="text-lg font-semibold border-b pb-2 text-indigo-700">
                Medical Staff Details
              </h3>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="year_of_experience">Years of Experience</Label>
                  <Input
                    id="year_of_experience"
                    name="year_of_experience"
                    type="number"
                    min={0}
                    required
                  />
                </div>
                <SearchableSelect
                  label="League Affiliation"
                  name="league_name"
                  options={LEAGUES}
                  placeholder="Search league..."
                />
                <SearchableSelect
                  label="Team Affiliation"
                  name="team_name"
                  options={TEAMS}
                  placeholder="Search team..."
                />
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between bg-slate-50 border-t p-4">
          <p className="text-sm text-gray-500">
            By registering, you agree to the league's terms and conditions.
          </p>
          <div className="flex items-center gap-3">
            {error && <span className="text-sm text-red-600 font-medium">{error}</span>}
            {success && <span className="text-sm text-green-600 font-medium">{success}</span>}
            <Button
              type="submit"
              className="px-8 bg-blue-600 hover:bg-blue-500 text-white"
              disabled={submitting}
            >
              {submitting ? "Submitting..." : "Register Account"}
            </Button>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}
