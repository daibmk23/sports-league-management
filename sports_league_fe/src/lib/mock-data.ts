// This file contains mock data to simulate your backend.
// When your API is ready, you'll replace this with real fetch calls.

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
  bench?: Player[];
};

export type MatchStatusCode = 0 | 1 | 2 | 3;

// we extend status AND add optional league
export type Match = {
  id: string;
  round: number;
  week?: number;
  teamHome: Team;
  teamAway: Team;
  status: "Pending" | "Roster Uploaded" | "Playing" | "Ended" | "Completed" | string;
  status_code?: MatchStatusCode;
  score?: string;
  date: string; // YYYY-MM-DD
  kickoffTime?: string;
  location?: string;
  league?: string; // optional so old code won't explode
  finalized?: boolean; // whether result is locked/finalized by referee
  refereeId?: string; // assigned referee (user id)
  events?: any[]; // optional persisted events for admin editing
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
  role: "Administrator" | "Coach" | "Referee" | "Player" | "Medical Staff";
  team?: string;
};

// --- MOCK DATABASE HELPER FUNCTIONS ---

const toISO = (d: Date) => d.toISOString().split("T")[0];

const getTodayDate = () => toISO(new Date());
const getDateOffset = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toISO(d);
};
const getYesterdayDate = () => getDateOffset(-1);
const getTomorrowDate = () => getDateOffset(1);

// --- PLAYERS / TEAMS ---

// base players (your originals)
const benchPlayersCommon: Player[] = [
  { id: "bp1", name: "Bench GK", number: 22, status: "eligible" },
  { id: "bp2", name: "Bench Defender", number: 23, status: "eligible" },
  { id: "bp3", name: "Bench Midfielder", number: 24, status: "eligible" },
  { id: "bp4", name: "Bench Winger", number: 25, status: "eligible" },
  { id: "bp5", name: "Bench Striker", number: 26, status: "injured" },
];

const team1Players: Player[] = [
  { id: "p1", name: "Anıl Keskin", number: 1, status: "eligible" },
  { id: "p2", name: "Barış Pamuksuz", number: 4, status: "eligible" },
  { id: "p3", name: "Daib Malik", number: 9, status: "suspended" },
  { id: "p4", name: "Emiralp İlgen", number: 10, status: "eligible" },
  { id: "p5", name: "Perhat Amanlyyev", number: 7, status: "injured" },
  { id: "p11", name: "H. Edip", number: 8, status: "eligible" },
  { id: "p12", name: "R. Nuri", number: 11, status: "eligible" },
];

// more players to reuse
const extraPlayersA: Player[] = [
  { id: "p15", name: "K. Demir", number: 6, status: "eligible" },
  { id: "p16", name: "M. Çelik", number: 3, status: "eligible" },
  { id: "p17", name: "O. Şahin", number: 14, status: "injured" },
  { id: "p18", name: "Y. Arslan", number: 17, status: "eligible" },
  { id: "p19", name: "S. Kaya", number: 2, status: "eligible" },
];

const extraPlayersB: Player[] = [
  { id: "p20", name: "B. Güneş", number: 5, status: "eligible" },
  { id: "p21", name: "T. Yıldız", number: 13, status: "eligible" },
  { id: "p22", name: "M. Torun", number: 9, status: "eligible" },
  { id: "p23", name: "E. Çakır", number: 10, status: "eligible" },
  { id: "p24", name: "A. Eren", number: 11, status: "suspended" },
];

const extraPlayersC: Player[] = [
  { id: "p25", name: "G. Koç", number: 1, status: "eligible" },
  { id: "p26", name: "R. Ağca", number: 7, status: "eligible" },
  { id: "p27", name: "S. Korkmaz", number: 12, status: "eligible" },
  { id: "p28", name: "L. Yavuz", number: 18, status: "injured" },
  { id: "p29", name: "P. Aydın", number: 15, status: "eligible" },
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

const team1: Team = { id: "t1", name: "CS Wizards", roster: team1Players, bench: benchPlayersCommon.slice(0, 3) };
const team2: Team = { id: "t2", name: "DB Strikers", roster: team2Players, bench: benchPlayersCommon.slice(1, 4), };

// new teams
const team3: Team = {
  id: "t3",
  name: "SQL Slammers",
  roster: team2Players.slice(0, 5).concat(extraPlayersA.slice(0, 2)),
  bench: benchPlayersCommon.slice(0, 2),
};
const team4: Team = {
  id: "t4",
  name: "Schema Ghosts",
  roster: team1Players.slice(0, 5).concat(extraPlayersB.slice(0, 1)),
  bench: benchPlayersCommon.slice(2, 5),
};
const team5: Team = {
  id: "t5",
  name: "Join FC",
  roster: extraPlayersA,
};
const team6: Team = {
  id: "t6",
  name: "Index United",
  roster: extraPlayersB,
};
const team7: Team = {
  id: "t7",
  name: "Logic Lions",
  roster: extraPlayersC,
};
const team8: Team = {
  id: "t8",
  name: "Query Quails",
  roster: extraPlayersA.slice(1).concat(extraPlayersC.slice(0, 2)),
};
const team9: Team = {
  id: "t9",
  name: "Youth Wizards",
  roster: [
    { id: "p30", name: "U. Karaca", number: 4, status: "eligible" },
    { id: "p31", name: "R. Şen", number: 6, status: "eligible" },
    { id: "p32", name: "T. Üstün", number: 9, status: "eligible" },
  ],
};
const team10: Team = {
  id: "t10",
  name: "Youth Strikers",
  roster: [
    { id: "p33", name: "A. Öz", number: 3, status: "eligible" },
    { id: "p34", name: "C. Kaplan", number: 7, status: "eligible" },
    { id: "p35", name: "S. Öztürk", number: 11, status: "injured" },
  ],
};
const team11: Team = {
  id: "t11",
  name: "DB Giants",
  roster: extraPlayersB.slice(0, 4),
};
const team12: Team = {
  id: "t12",
  name: "Algorithm Eagles",
  roster: extraPlayersC.slice(0, 4),
};
const team13: Team = {
  id: "t13",
  name: "Ankara FC",
  roster: [
    { id: "p36", name: "E. Karadaş", number: 1, status: "eligible" },
    { id: "p37", name: "M. Güney", number: 5, status: "eligible" },
    { id: "p38", name: "S. Duran", number: 10, status: "suspended" },
  ],
};
const team14: Team = {
  id: "t14",
  name: "Bilkent United",
  roster: [
    { id: "p39", name: "P. Bil", number: 8, status: "eligible" },
    { id: "p40", name: "R. Kent", number: 6, status: "eligible" },
    { id: "p41", name: "M. Efe", number: 9, status: "eligible" },
  ],
};

// --- MATCHES ---
// we keep your original 6, but make them richer, and add more to cover several leagues
export const MOCK_MATCHES: Match[] = [
  // TODAY - Pending
  {
    id: "m1",
    round: 5,
    week: 5,
    teamHome: team1,
    teamAway: team2,
    status: "Pending",
    status_code: 0,
    date: getTodayDate(),
    kickoffTime: "14:00",
    location: "Main Stadium",
    refereeId: "u8",
    league: "CS League",
  },
  // TODAY - Completed
  {
    id: "m2",
    round: 5,
    week: 5,
    teamHome: team3,
    teamAway: team4,
    status: "Ended",
    status_code: 3,
    score: "3 - 1",
    date: getTodayDate(),
    kickoffTime: "16:00",
    location: "City Pitch",
    finalized: true,
    refereeId: "u9",
    league: "CS League",
  },
  // TODAY - Pending (DB League)
  {
    id: "m3",
    round: 6,
    week: 6,
    teamHome: team5,
    teamAway: team6,
    status: "Roster Uploaded",
    status_code: 1,
    score: "1 - 1",
    date: getTodayDate(),
    kickoffTime: "18:00",
    location: "DB Arena",
    refereeId: "u10",
    league: "DB League",
  },
  // TODAY - Completed
  {
    id: "m4",
    round: 6,
    week: 6,
    teamHome: team7,
    teamAway: team8,
    status: "Ended",
    status_code: 3,
    date: getTodayDate(),
    kickoffTime: "20:00",
    location: "Training Ground 2",
    finalized: true,
    league: "CS League",
  },
  // TOMORROW - Pending (Youth)
  {
    id: "m5",
    round: 7,
    week: 7,
    teamHome: team9,
    teamAway: team10,
    status: "Pending",
    status_code: 0,
    date: getTomorrowDate(),
    kickoffTime: "12:00",
    location: "Youth Field",
    league: "Youth League",
  },
  // YESTERDAY - Completed
  {
    id: "m6",
    round: 4,
    week: 4,
    teamHome: team11,
    teamAway: team12,
    status: "Ended",
    status_code: 3,
    score: "2 - 2",
    date: getYesterdayDate(),
    kickoffTime: "17:00",
    location: "DB Arena",
    refereeId: "u8",
    league: "DB League",
  },
  // 2 days ago - Completed, Women League
  {
    id: "m7",
    round: 4,
    week: 4,
    teamHome: team13,
    teamAway: team14,
    status: "Ended",
    status_code: 3,
    score: "1 - 0",
    date: getDateOffset(-2),
    kickoffTime: "15:00",
    location: "Women Stadium",
    refereeId: "u9",
    league: "Women League",
  },
  // in 2 days - Pending, CS League
  {
    id: "m8",
    round: 8,
    week: 8,
    teamHome: team1,
    teamAway: team4,
    status: "Roster Uploaded",
    status_code: 1,
    date: getDateOffset(2),
    kickoffTime: "19:00",
    location: "Main Stadium",
    refereeId: "u10",
    league: "CS League",
  },
  // in 3 days - Pending, DB League
  {
    id: "m9",
    round: 8,
    week: 8,
    teamHome: team2,
    teamAway: team5,
    status: "Playing",
    status_code: 2,
    date: getDateOffset(3),
    kickoffTime: "21:00",
    location: "DB Arena",
    refereeId: "u8",
    league: "DB League",
  },
  // 3 days ago - Completed, CS League
  {
    id: "m10",
    round: 3,
    week: 3,
    teamHome: team3,
    teamAway: team1,
    status: "Ended",
    status_code: 3,
    score: "0 - 2",
    date: getDateOffset(-3),
    kickoffTime: "13:00",
    location: "City Pitch",
    refereeId: "u10",
    league: "CS League",
  },
];

// --- STANDINGS ---
// extend to 10 teams to make standings UI look nicer
export const MOCK_STANDINGS: Standing[] = [
  { rank: 1, team: "DB Strikers", played: 6, w: 5, d: 1, l: 0, gf: 14, ga: 3, gd: 11, pts: 16 },
  { rank: 2, team: "CS Wizards", played: 6, w: 5, d: 0, l: 1, gf: 12, ga: 4, gd: 8, pts: 15 },
  { rank: 3, team: "Join FC", played: 6, w: 3, d: 2, l: 1, gf: 7, ga: 4, gd: 3, pts: 11 },
  { rank: 4, team: "Schema Ghosts", played: 6, w: 3, d: 1, l: 2, gf: 6, ga: 6, gd: 0, pts: 10 },
  { rank: 5, team: "SQL Slammers", played: 6, w: 3, d: 0, l: 3, gf: 5, ga: 7, gd: -2, pts: 9 },
  { rank: 6, team: "Index United", played: 6, w: 2, d: 1, l: 3, gf: 4, ga: 6, gd: -2, pts: 7 },
  { rank: 7, team: "Logic Lions", played: 6, w: 2, d: 0, l: 4, gf: 5, ga: 10, gd: -5, pts: 6 },
  { rank: 8, team: "Query Quails", played: 6, w: 1, d: 2, l: 3, gf: 3, ga: 6, gd: -3, pts: 5 },
  { rank: 9, team: "Ankara FC", played: 6, w: 1, d: 1, l: 4, gf: 2, ga: 6, gd: -4, pts: 4 },
  { rank: 10, team: "Bilkent United", played: 6, w: 0, d: 2, l: 4, gf: 2, ga: 8, gd: -6, pts: 2 },
];

// --- TOP SCORERS / ASSISTS ---
// you can map these to your UI for "top players"
export const MOCK_TOP_SCORERS: TopScorer[] = [
  { rank: 1, name: "Emiralp İlgen", team: "CS Wizards", goals: 5 },
  { rank: 2, name: "A. Tanpınar", team: "DB Strikers", goals: 4 },
  { rank: 3, name: "Y. Kemal", team: "DB Strikers", goals: 3 },
  { rank: 4, name: "O. Veli", team: "Join FC", goals: 2 },
  { rank: 5, name: "K. Demir", team: "Join FC", goals: 2 },
  { rank: 6, name: "P. Bil", team: "Bilkent United", goals: 1 },
];

export const MOCK_TOP_ASSISTS: TopAssister[] = [
  { rank: 1, name: "Perhat Amanlyyev", team: "CS Wizards", assists: 4 },
  { rank: 2, name: "N. Fazıl", team: "DB Strikers", assists: 3 },
  { rank: 3, name: "Daib Malik", team: "CS Wizards", assists: 3 },
  { rank: 4, name: "S. Ali", team: "DB Strikers", assists: 2 },
  { rank: 5, name: "R. Kent", team: "Bilkent United", assists: 2 },
];

// --- PLAYER SEASON STATS (mock) ---
export type PlayerStats = {
  playerId: string; // matches Player.id when available
  name: string;
  team: string;
  appearances: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  minutes: number;
  // optional runtime flags maintained by the referee tools
  status?: "active" | "injured" | "suspended";
};

// NOTE: This is temporary mock data for UI development. Replace with backend API / DB queries.
export const MOCK_PLAYER_STATS: PlayerStats[] = [
  { playerId: "p4", name: "Emiralp İlgen", team: "CS Wizards", appearances: 12, goals: 5, assists: 2, yellowCards: 1, redCards: 0, minutes: 1030, status: "active" },
  { playerId: "p2", name: "Barış Pamuksuz", team: "CS Wizards", appearances: 14, goals: 1, assists: 3, yellowCards: 2, redCards: 0, minutes: 1200, status: "active" },
  { playerId: "p3", name: "Daib Malik", team: "CS Wizards", appearances: 10, goals: 2, assists: 3, yellowCards: 4, redCards: 1, minutes: 830, status: "suspended" },
  { playerId: "p8", name: "Y. Kemal", team: "DB Strikers", appearances: 13, goals: 4, assists: 5, yellowCards: 2, redCards: 0, minutes: 1100, status: "active" },
  { playerId: "p13", name: "S. Ali", team: "DB Strikers", appearances: 14, goals: 3, assists: 2, yellowCards: 3, redCards: 0, minutes: 1230, status: "active" },
  { playerId: "p5", name: "Perhat Amanlyyev", team: "CS Wizards", appearances: 11, goals: 2, assists: 4, yellowCards: 1, redCards: 0, minutes: 930, status: "active" },
  { playerId: "p22", name: "M. Torun", team: "Join FC", appearances: 9, goals: 2, assists: 1, yellowCards: 0, redCards: 0, minutes: 650, status: "active" },
  { playerId: "p20", name: "B. Güneş", team: "Index United", appearances: 8, goals: 1, assists: 0, yellowCards: 1, redCards: 0, minutes: 540, status: "active" },
  { playerId: "p36", name: "E. Karadaş", team: "Ankara FC", appearances: 10, goals: 1, assists: 0, yellowCards: 2, redCards: 0, minutes: 800, status: "active" },
  { playerId: "p39", name: "P. Bil", team: "Bilkent United", appearances: 12, goals: 1, assists: 0, yellowCards: 1, redCards: 0, minutes: 1050, status: "suspended" },
  { playerId: "p18", name: "Y. Arslan", team: "SQL Slammers", appearances: 7, goals: 0, assists: 1, yellowCards: 0, redCards: 0, minutes: 400, status: "injured" },
  { playerId: "p25", name: "G. Koç", team: "Logic Lions", appearances: 6, goals: 0, assists: 0, yellowCards: 1, redCards: 0, minutes: 320, status: "injured" },
];

// --- INJURIES & SUSPENSIONS (mutable runtime records) ---
export type InjuryRecord = {
  id: string;
  playerId: string;
  name: string;
  team: string;
  severity: "low" | "moderate" | "severe";
  date: string; // ISO date
  matchId?: string;
  notes?: string;
};

export const MOCK_INJURIES: InjuryRecord[] = [
  {
    id: "inj-1",
    playerId: "p18",
    name: "Y. Arslan",
    team: "SQL Slammers",
    severity: "moderate",
    date: getTodayDate(),
    matchId: "m3",
    notes: "Hamstring strain - under observation",
  },
  {
    id: "inj-2",
    playerId: "p25",
    name: "G. Koç",
    team: "Logic Lions",
    severity: "low",
    date: getDateOffset(-2),
    matchId: "m10",
    notes: "Rolled ankle, expected return in days",
  },
];

export type SuspensionRecord = {
  id: string;
  playerId: string;
  name: string;
  team: string;
  reason: "injury" | "card";
  startDate: string; // ISO date
  endDate?: string | null; // null if open-ended
  notes?: string;
};

export const MOCK_SUSPENSIONS: SuspensionRecord[] = [
  {
    id: "sus-1",
    playerId: "p3",
    name: "Daib Malik",
    team: "CS Wizards",
    reason: "card",
    startDate: getYesterdayDate(),
    endDate: getDateOffset(6),
    notes: "Red card - 2 match suspension",
  },
  {
    id: "sus-2",
    playerId: "p39",
    name: "P. Bil",
    team: "Bilkent United",
    reason: "injury",
    startDate: getTodayDate(),
    endDate: null,
    notes: "Injury-related suspension until medically cleared",
  },
];

// helper functions to mutate the runtime lists (used by referee UI)
export function addInjury(rec: InjuryRecord) {
  MOCK_INJURIES.push(rec);
  const ps = MOCK_PLAYER_STATS.find((p) => p.playerId === rec.playerId);
  if (ps) ps.status = "injured";
}

export function addSuspension(rec: SuspensionRecord) {
  MOCK_SUSPENSIONS.push(rec);
  const ps = MOCK_PLAYER_STATS.find((p) => p.playerId === rec.playerId);
  if (ps) ps.status = "suspended";
}

// --- USERS ---
// more variety: multiple admins, several coaches on different teams, several referees, and players
export const MOCK_USERS: User[] = [
  // admins
  { id: "u1", name: "admin_user", role: "Administrator" },
  { id: "u2", name: "super_admin", role: "Administrator" },

  // coaches
  { id: "u3", name: "coach_daib", role: "Coach", team: "CS Wizards" },
  { id: "u4", name: "coach_emiralp", role: "Coach", team: "DB Strikers" },
  { id: "u5", name: "coach_join", role: "Coach", team: "Join FC" },
  { id: "u6", name: "coach_schema", role: "Coach", team: "Schema Ghosts" },
  { id: "u7", name: "coach_youth", role: "Coach", team: "Youth Wizards" },

  // referees
  { id: "u8", name: "ref_anil", role: "Referee" },
  { id: "u9", name: "ref_perhat", role: "Referee" },
  { id: "u10", name: "ref_sena", role: "Referee" },

  // players (mapped to some teams)
  { id: "u11", name: "player_baris", role: "Player", team: "CS Wizards" },
  { id: "u12", name: "player_ykemal", role: "Player", team: "DB Strikers" },
  { id: "u13", name: "player_oveli", role: "Player", team: "Join FC" },
  { id: "u14", name: "player_rnuri", role: "Player", team: "CS Wizards" },
  { id: "u15", name: "player_pbil", role: "Player", team: "Bilkent United" },

  // medical staff
  { id: "u16", name: "med_selin", role: "Medical Staff", team: "CS Wizards" },
  { id: "u17", name: "med_yusuf", role: "Medical Staff", team: "DB Strikers" },
  { id: "u18", name: "med_elif", role: "Medical Staff", team: "Join FC" },
  { id: "u19", name: "med_mert", role: "Medical Staff", team: "Schema Ghosts" },
  { id: "u20", name: "med_ayşe", role: "Medical Staff", team: "Bilkent United" },
];
