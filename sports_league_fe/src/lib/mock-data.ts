// This file contains mock data to simulate your Django backend.
// When your API is ready, you'll replace this with fetch calls.

export type Player = {
  id: string;
  name: string;
  number: number;
  status: "eligible" | "suspended" | "injured";
};

export type Team = {
  id: string;
  name: string;
  roster: Player[];
};

export type Match = {
  id: string;
  round: number;
  teamHome: Team;
  teamAway: Team;
  status: "Pending" | "Completed";
  score?: string;
  date: string; // MANDATORY: Added date property
};

export type Standing = {
  rank: number;
  team: string;
  played: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
};

export type TopScorer = {
  rank: number;
  name: string;
  team: string;
  goals: number;
};

export type TopAssister = {
  rank: number;
  name: string;
  team: string;
  assists: number;
};

export type User = {
  id: string;
  name: string;
  role: "Administrator" | "Coach" | "Referee" | "Player";
  team?: string;
};

// --- MOCK DATABASE HELPER FUNCTIONS ---

// Helper function to get today's date string (YYYY-MM-DD)
const getTodayDate = () => new Date().toISOString().split('T')[0];
const getYesterdayDate = () => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return yesterday.toISOString().split('T')[0];
};
const getTomorrowDate = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
};

// --- MOCK DATABASE DATA ---

const team1Players: Player[] = [
  { id: "p1", name: "Anıl Keskin", number: 1, status: "eligible" },
  { id: "p2", name: "Barış Pamuksuz", number: 4, status: "eligible" },
  { id: "p3", name: "Daib Malik", number: 9, status: "suspended" }, // Suspended player
  { id: "p4", name: "Emiralp İlgen", number: 10, status: "eligible" },
  { id: "p5", name: "Perhat Amanlyyev", number: 7, status: "injured" }, // Injured player
  { id: "p11", name: "H. Edip", number: 8, status: "eligible" },
  { id: "p12", name: "R. Nuri", number: 11, status: "eligible" },
];

const team2Players: Player[] = [
  { id: "p6", name: "N. Güntekin", number: 1, status: "eligible" },
  { id: "p7", name: "A. Tanpınar", number: 8, status: "eligible" },
  { id: "p8", name: "Y. Kemal", number: 11, status: "eligible" },
  { id: "p9", name: "O. Veli", number: 5, status: "eligible" },
  { id: "p10", name: "M. Akif", number: 2, status: "eligible" },
  { id: "p13", name: "S. Ali", number: 9, status: "eligible" },
  { id: "p14", name: "N. Fazıl", number: 10, status: "eligible" },
];

const team1: Team = { id: "t1", name: "CS Wizards", roster: team1Players };
const team2: Team = { id: "t2", name: "DB Strikers", roster: team2Players };

export const MOCK_MATCHES: Match[] = [
  // Match 1: TODAY, Pending (Default view for Referee)
  { id: "m1", round: 5, teamHome: team1, teamAway: team2, status: "Pending", date: getTodayDate() },
  // Match 2: TODAY, Pending (Default view for Referee)
  { id: "m2", round: 5, teamHome: { id: "t3", name: "SQL Slammers", roster: team2Players.slice(0, 5) }, teamAway: { id: "t4", name: "Schema Ghosts", roster: team1Players.slice(0, 5) }, status: "Pending", date: getTodayDate() },
  // Match 3: TOMORROW, Pending (Hidden by default 'today' filter)
  { id: "m3", round: 6, teamHome: { id: "t5", name: "Join FC", roster: [] }, teamAway: { id: "t6", name: "Index United", roster: [] }, status: "Pending", date: getTomorrowDate() },
  // Match 4: YESTERDAY, Completed (Hidden by default 'today' filter)
  { id: "m4", round: 4, teamHome: { id: "t7", name: "Logic Lions", roster: [] }, teamAway: { id: "t8", name: "Query Quails", roster: [] }, status: "Completed", score: "2 - 2", date: getYesterdayDate() },
];

export const MOCK_STANDINGS: Standing[] = [
  { rank: 1, team: "DB Strikers", played: 4, w: 3, d: 1, l: 0, gf: 10, ga: 2, gd: 8, pts: 10 },
  { rank: 2, team: "CS Wizards", played: 4, w: 3, d: 0, l: 1, gf: 8, ga: 3, gd: 5, pts: 9 },
  { rank: 3, team: "Join FC", played: 4, w: 2, d: 2, l: 0, gf: 5, ga: 3, gd: 2, pts: 8 },
  { rank: 4, team: "Schema Ghosts", played: 4, w: 1, d: 1, l: 2, gf: 3, ga: 7, gd: -4, pts: 4 },
  { rank: 5, team: "SQL Slammers", played: 4, w: 1, d: 0, l: 3, gf: 2, ga: 6, gd: -4, pts: 3 },
  { rank: 6, team: "Index United", played: 4, w: 0, d: 0, l: 4, gf: 1, ga: 8, gd: -7, pts: 0 },
];

export const MOCK_TOP_SCORERS: TopScorer[] = [
  { rank: 1, name: "Emiralp İlgen", team: "CS Wizards", goals: 5 },
  { rank: 2, name: "A. Tanpınar", team: "DB Strikers", goals: 4 },
  { rank: 3, name: "Y. Kemal", team: "DB Strikers", goals: 3 },
  { rank: 4, name: "O. Veli", team: "Join FC", goals: 2 },
];

export const MOCK_TOP_ASSISTS: TopAssister[] = [
  { rank: 1, name: "Perhat Amanlyyev", team: "CS Wizards", assists: 4 },
  { rank: 2, name: "N. Fazıl", team: "DB Strikers", assists: 3 },
  { rank: 3, name: "Daib Malik", team: "CS Wizards", assists: 3 },
  { rank: 4, name: "S. Ali", team: "DB Strikers", assists: 2 },
];

export const MOCK_USERS: User[] = [
    { id: "u1", name: "admin_user", role: "Administrator" },
    { id: "u2", name: "coach_daib", role: "Coach", team: "CS Wizards" },
    { id: "u3", name: "ref_anil", role: "Referee" },
    { id: "u4", name: "player_baris", role: "Player", team: "CS Wizards" },
    { id: "u5", name: "coach_emiralp", role: "Coach", team: "DB Strikers" },
]