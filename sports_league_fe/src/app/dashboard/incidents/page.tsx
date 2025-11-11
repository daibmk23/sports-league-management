"use client";

import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { MOCK_INJURIES, MOCK_SUSPENSIONS } from "@/lib/mock-data";

export default function IncidentsPage() {
  const injuries = MOCK_INJURIES;
  const suspensions = MOCK_SUSPENSIONS;

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Player Incidents</CardTitle>
          <CardDescription>Track injuries and suspensions recorded by referees.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="injuries">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="injuries">Injuries</TabsTrigger>
              <TabsTrigger value="suspensions">Suspensions</TabsTrigger>
            </TabsList>

            <TabsContent value="injuries">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Player</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Match</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {injuries.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No injuries recorded yet.</TableCell>
                    </TableRow>
                  )}
                  {injuries.map((i) => (
                    <TableRow key={i.id}>
                      <TableCell>{i.date}</TableCell>
                      <TableCell className="font-semibold">{i.name}</TableCell>
                      <TableCell>{i.team}</TableCell>
                      <TableCell className="capitalize">{i.severity}</TableCell>
                      <TableCell>{i.matchId ?? "-"}</TableCell>
                      <TableCell>{i.notes ?? ""}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            <TabsContent value="suspensions">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Start</TableHead>
                    <TableHead>Player</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>End</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suspensions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No suspensions recorded yet.</TableCell>
                    </TableRow>
                  )}
                  {suspensions.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.startDate}</TableCell>
                      <TableCell className="font-semibold">{s.name}</TableCell>
                      <TableCell>{s.team}</TableCell>
                      <TableCell className="capitalize">{s.reason}</TableCell>
                      <TableCell>{s.endDate ?? "Open"}</TableCell>
                      <TableCell>{s.notes ?? ""}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
