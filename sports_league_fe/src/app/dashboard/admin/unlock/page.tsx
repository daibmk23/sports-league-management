"use client";

import React from "react";
import { MOCK_MATCHES } from "@/lib/mock-data";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

export default function UnlockResultsPage() {
  const router = useRouter();
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem("sport_league_user");
      if (!raw) return router.push("/dashboard");
      const parsed = JSON.parse(raw);
      const role = (parsed.role || "").toString().toLowerCase();
      if (role !== "administrator" && role !== "admin") router.push("/dashboard");
    } catch (err) {
      router.push("/dashboard");
    }
  }, [router]);
  // For the mock: operate directly on the in-memory MOCK_MATCHES array.
  const [matches, setMatches] = React.useState(() => MOCK_MATCHES.slice());

  function toggleFinalize(idx: number) {
    const copy = matches.slice();
    copy[idx] = { ...copy[idx], finalized: !copy[idx].finalized };
    setMatches(copy);
  }

  return (
    <div>
      <Card>
        <CardHeader>
          <CardTitle>Unlock Results</CardTitle>
          <CardDescription>Administrators can unlock finalized match results for correction.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Match</TableHead>
                <TableHead>League</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Finalized</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.map((m, i) => (
                <TableRow key={m.id}>
                  <TableCell>{m.teamHome.name} vs {m.teamAway.name}</TableCell>
                  <TableCell>{m.league ?? "-"}</TableCell>
                  <TableCell>{m.date}</TableCell>
                  <TableCell>{m.status}</TableCell>
                  <TableCell>{m.finalized ? "Yes" : "No"}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" onClick={() => toggleFinalize(i)}>
                      {m.finalized ? "Unlock" : "Lock"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
