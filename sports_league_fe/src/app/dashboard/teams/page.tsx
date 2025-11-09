"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Users } from "lucide-react";

export default function ManageTeamsPage() {
  // This page is for Admins/Coaches (FR-4.2, FR-4.9, FR-4.10)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Users className="w-6 h-6 mr-2" />
          Manage Teams
        </CardTitle>
        <CardDescription>
          View rosters, schedule training, and manage player injuries.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p>
          <strong>Feature in development.</strong>
        </p>
        <p className="mt-2 text-sm text-gray-600">
          This page will allow coaches to manage their assigned
          team rosters (FR-4.6), schedule training sessions (FR-4.10),
          and track player injuries (FR-4.9).
        </p>
        <p className="mt-2 text-sm text-gray-600">
          Administrators will be able to view and manage all teams in the league (FR-4.2).
        </p>
      </CardContent>
    </Card>
  );
}