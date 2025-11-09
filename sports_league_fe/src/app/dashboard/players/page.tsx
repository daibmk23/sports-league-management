"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { MOCK_TOP_SCORERS, MOCK_TOP_ASSISTS } from "@/lib/mock-data";
import { Star, Trophy } from "lucide-react";

export default function TopPlayersPage() {
  // This page implements (FR-4.11.3) and (FR-4.12.1)
  // for top-performing players.
  const scorers = MOCK_TOP_SCORERS;
  const assisters = MOCK_TOP_ASSISTS;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Players</CardTitle>
        <CardDescription>
          League leaders in goals and assists.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="scorers">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="scorers">
              <Trophy className="w-4 h-4 mr-2" />
              Top Scorers
            </TabsTrigger>
            <TabsTrigger value="assists">
              <Star className="w-4 h-4 mr-2" />
              Top Assists
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="scorers">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Goals</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {scorers.map((player) => (
                  <TableRow key={player.name}>
                    <TableCell className="font-medium">{player.rank}</TableCell>
                    <TableCell className="font-semibold">
                      {player.name}
                    </TableCell>
                    <TableCell>{player.team}</TableCell>
                    <TableCell className="text-right font-bold">
                      {player.goals}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
          
          <TabsContent value="assists">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]">#</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Team</TableHead>
                  <TableHead className="text-right">Assists</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assisters.map((player) => (
                  <TableRow key={player.name}>
                    <TableCell className="font-medium">{player.rank}</TableCell>
                    <TableCell className="font-semibold">
                      {player.name}
                    </TableCell>
                    <TableCell>{player.team}</TableCell>
                    <TableCell className="text-right font-bold">
                      {player.assists}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}