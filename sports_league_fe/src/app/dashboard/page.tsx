"use client";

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
            Select an option from the sidebar to get started.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4">
            From here, you can manage all aspects of the sports league based on
            your role.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center p-4 bg-gray-50 rounded-lg">
              <ClipboardList className="w-6 h-6 mr-3 text-blue-500" />
              <span className="text-sm font-medium">Log Match Results</span>
            </div>
            <div className="flex items-center p-4 bg-gray-50 rounded-lg">
              <BarChart className="w-6 h-6 mr-3 text-green-500" />
              <span className="text-sm font-medium">View Statistics</span>
            </div>
            <div className="flex items-center p-4 bg-gray-50 rounded-lg">
              <Users className="w-6 h-6 mr-3 text-indigo-500" />
              <span className="text-sm font-medium">Manage Teams</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}