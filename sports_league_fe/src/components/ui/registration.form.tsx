"use client";

import React, { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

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

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    console.log("role=", role, "data=", Object.fromEntries(formData.entries()));
  }

  return (
    <Card className="max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>User Registration</CardTitle>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-8">
          {/* COMMON FIELDS */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="user_ID">User ID</Label>
              <Input id="user_ID" name="user_ID" maxLength={8} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="user_name">User name</Label>
              <Input id="user_name" name="user_name" required />
            </div>
          </div>

          <div className="flex flex-col gap-2 md:w-1/2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required />
          </div>

          <Separator />

          {/* ROLE SELECTOR */}
          <div className="space-y-3">
            <Label>Role</Label>
            <RadioGroup
              className="flex flex-wrap gap-6"
              value={role}
              onValueChange={(val) => setRole(val as Role)}
            >
              {Object.entries(ROLE_LABELS).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer">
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
              <h3 className="text-sm font-semibold">Player info:</h3>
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
                  <Label htmlFor="wage">Wage</Label>
                  <Input id="wage" name="wage" type="number" step="0.01" min={0} />
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="contract_date">Contract start date</Label>
                  <Input id="contract_date" name="contract_date" type="date" />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="contract_end_date">Contract end date</Label>
                  <Input id="contract_end_date" name="contract_end_date" type="date" />
                </div>
              </div>
            </div>
          )}

          {role === "coach" && (
            <div className="space-y-6">
              <h3 className="text-sm font-semibold">Coach info:</h3>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="prefferred_formation">Preferred formation</Label>
                  <Input
                    id="prefferred_formation"
                    name="prefferred_formation"
                    placeholder="4-3-3"
                  />
                </div>
                {/* league */}
                <SearchableSelect
                    label="League"
                    name="league_name"
                    options={LEAGUES}
                    placeholder="Search league..."
                />
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                {/* team */}
                <SearchableSelect
                  label="Team"
                  name="team_name"
                  options={TEAMS}
                  placeholder="Search team..."
                />
              </div>
            </div>
          )}

          {role === "referee" && (
            <div className="space-y-6">
              <h3 className="text-sm font-semibold">Referee info:</h3>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="licence_no">Licence no</Label>
                  <Input id="licence_no" name="licence_no" required />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="years_of_experience">Years of experience</Label>
                  <Input
                    id="years_of_experience"
                    name="years_of_experience"
                    type="number"
                    min={0}
                    required
                  />
                </div>
              </div>
              <div className="grid gap-6 md:grid-cols-2">
                <SearchableSelect
                  label="League"
                  name="league_name"
                  options={LEAGUES}
                  placeholder="Search league..."
                />
              </div>
            </div>
          )}

          {role === "medical_staff" && (
            <div className="space-y-6">
              <h3 className="text-sm font-semibold">
                Medical staff info:
              </h3>
              <div className="grid gap-6 md:grid-cols-3">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="year_of_experience">Years of experience</Label>
                  <Input
                    id="year_of_experience"
                    name="year_of_experience"
                    type="number"
                    min={0}
                    required
                  />
                </div>
                <SearchableSelect
                  label="League"
                  name="league_name"
                  options={LEAGUES}
                  placeholder="Search league..."
                />
                <SearchableSelect
                  label="Team"
                  name="team_name"
                  options={TEAMS}
                  placeholder="Search team..."
                />
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-end">
          <Button type="submit">Register</Button>
        </CardFooter>
      </form>
    </Card>
  );
}
