"use client";

import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BarChart, ClipboardList, Users } from "lucide-react";

export default function DashboardHomePage() {
  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Welcome to your Dashboard</CardTitle>
          <CardDescription>
            Select an option from the cards below to get started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4">
            From here, you can manage all aspects of the sports league based on
            your role.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1) Go to referee page */}
            <Link
              href="/dashboard/referee"
              className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <ClipboardList className="w-6 h-6 mr-3 text-blue-500" />
              <span className="text-sm font-medium">Log Match Results</span>
            </Link>

            {/* 2) Standings / stats */}
            <Link
              href="/standings"
              className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <BarChart className="w-6 h-6 mr-3 text-green-500" />
              <span className="text-sm font-medium">View Statistics</span>
            </Link>

            {/* 3) Teams */}
            <Link
              href="/dashboard/teams"
              className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
            >
              <Users className="w-6 h-6 mr-3 text-indigo-500" />
              <span className="text-sm font-medium">Manage Teams</span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
