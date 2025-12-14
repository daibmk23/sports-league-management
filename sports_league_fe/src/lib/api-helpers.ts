import apiInstance from './api';

// Export the api instance for direct usage
export const api = apiInstance;

// ============================================
// AUTH HELPERS
// ============================================
export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  register: async (data: {
    user_name: string;
    email: string;
    password: string;
    role: string;
    team_id?: string;
    league_id?: string;
    position?: string;
    nationality?: string;
    age?: number;
    market_value?: number;
    licence_no?: string;
    years_of_experience?: number;
    specialization?: string;
  }) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },
};

// ============================================
// ADMIN HELPERS
// ============================================
export const adminApi = {
  // System State
  getAppState: async () => {
    const response = await api.get('/admin/state');
    return response.data.state; // unwrap backend envelope { state: { day, month, year } }
  },
  advanceDay: async (force: boolean = false) => {
    const response = await api.post('/admin/advance-day', { force });
    return response.data;
  },

  // League Management
  getLeagues: async () => {
    const response = await api.get('/admin/leagues');
    return response.data;
  },
  getLeague: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}`);
    return response.data;
  },
  createLeague: async (data: {
    name: string;
    country: string;
    season: string;
    start_day: number;
    start_month: number;
    start_year: number;
  }) => {
    const response = await api.post('/admin/leagues/create', data);
    return response.data;
  },
  checkSeasonConditions: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/season-check`);
    return response.data;
  },
  startSeason: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/start-season`);
    return response.data;
  },
  resetSeason: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/reset-season`);
    return response.data;
  },
  deleteLeague: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/delete`);
    return response.data;
  },
  cancelSeason: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/cancel-season`);
    return response.data;
  },
  startNewSeason: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/start-new-season`);
    return response.data;
  },
  getFixtures: async (leagueId: string, week?: number) => {
    const url = week 
      ? `/admin/leagues/${leagueId}/fixtures?week=${week}` 
      : `/admin/leagues/${leagueId}/fixtures`;
    const response = await api.get(url);
    return { matches: response.data.fixtures || [] };
  },
  getStandings: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/standings`);
    return response.data;
  },
  getTopScorers: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/top-scorers`);
    return response.data;
  },
  getReferees: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/referees`);
    return response.data;
  },

  // Teams
  getTeams: async () => {
    const response = await api.get('/admin/teams');
    return response.data;
  },
  createTeam: async (data: {
    name: string;
    league_ID: string;
    budget: number;
    stadium_name?: string;
    stadium_city?: string;
    stadium_capacity?: number;
  }) => {
    const response = await api.post('/admin/teams/create', data);
    return response.data;
  },

  // Match Management
  assignReferee: async (matchId: string, refereeId: string | null) => {
    const response = await api.post(`/admin/matches/${matchId}/assign-referee`, {
      referee_ID: refereeId,
    });
    return response.data;
  },
  getMatchStatistics: async (matchId: string) => {
    const response = await api.get(`/admin/matches/${matchId}/statistics`);
    return response.data;
  },
  getSeasonPlayerStatistics: async (leagueId: string, seasonId?: string) => {
    const url = seasonId 
      ? `/admin/leagues/${leagueId}/player-statistics?season_id=${seasonId}`
      : `/admin/leagues/${leagueId}/player-statistics`;
    const response = await api.get(url);
    return response.data;
  },
  
  // Seasons
  getSeasons: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/seasons`);
    return response.data;
  },
  getMatches: async (leagueId: string, seasonId?: string) => {
    const url = seasonId 
      ? `/admin/leagues/${leagueId}/matches?season_id=${seasonId}`
      : `/admin/leagues/${leagueId}/matches`;
    const response = await api.get(url);
    return response.data;
  },
  getStandingsBySeason: async (leagueId: string, seasonId?: string) => {
    const url = seasonId 
      ? `/admin/leagues/${leagueId}/standings?season_id=${seasonId}`
      : `/admin/leagues/${leagueId}/standings`;
    const response = await api.get(url);
    return response.data;
  },
};

// ============================================
// COACH HELPERS
// ============================================
export const coachApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/coach/dashboard');
    return response.data;
  },

  // Squad Management
  getSquad: async () => {
    const response = await api.get('/coach/squad');
    return response.data;
  },
  listPlayer: async (playerId: string, askingPrice: number) => {
    const response = await api.post(`/coach/players/${playerId}/list`, {
      asking_price: askingPrice,
    });
    return response.data;
  },
  unlistPlayer: async (playerId: string) => {
    const response = await api.post(`/coach/players/${playerId}/unlist`, {});
    return response.data;
  },

  // Market & Transfers
  getMarket: async () => {
    const response = await api.get('/coach/market');
    return response.data;
  },
  makeOffer: async (playerId: string, offeredPrice: number, offeredWage: number, contractYears: number) => {
    const response = await api.post('/coach/market/offer', {
      player_ID: playerId,
      offered_price: offeredPrice,
      offered_wage: offeredWage,
      contract_years: contractYears,
    });
    return response.data;
  },
  getIncomingOffers: async () => {
    const response = await api.get('/coach/offers/incoming');
    return response.data;
  },
  respondToOffer: async (offerId: string, accept: boolean) => {
    const response = await api.post(`/coach/offers/${offerId}/respond`, {
      accept: accept,
    });
    return response.data;
  },

  // Matches & Lineups
  getMatches: async () => {
    const response = await api.get('/coach/matches');
    return response.data;
  },
  getAvailablePlayers: async (matchId: string) => {
    const response = await api.get(`/coach/matches/${matchId}/available`);
    return response.data;
  },
  submitLineup: async (matchId: string, playerIds: string[]) => {
    const response = await api.post(`/coach/matches/${matchId}/lineup`, {
      player_ids: playerIds,
    });
    return response.data;
  },

  // Training
  getTrainings: async () => {
    const response = await api.get('/coach/trainings');
    return response.data;
  },
  createTraining: async (data: {
    day: number;
    month: number;
    year: number;
    training_time: string;
    duration_minutes: number;
    training_type: string;
    description?: string;
    player_ids?: string[];
  }) => {
    const response = await api.post('/coach/trainings', data);
    return response.data;
  },

  // Standings
  getStandings: async () => {
    const response = await api.get('/coach/standings');
    return response.data;
  },
};

// ============================================
// PLAYER HELPERS
// ============================================
export const playerApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/player/dashboard');
    return response.data;
  },

  // Profile
  getProfile: async () => {
    const response = await api.get('/player/profile');
    return response.data;
  },

  // Stats
  getStats: async () => {
    const response = await api.get('/player/stats');
    return response.data;
  },

  // Transfer
  getTransferOffers: async () => {
    const response = await api.get('/player/offers');
    return response.data;
  },
  respondToOffer: async (offerId: string, accept: boolean) => {
    const response = await api.post(`/player/offers/${offerId}/respond`, {
      accept: accept,
    });
    return response.data;
  },

  // Training
  getTrainings: async () => {
    const response = await api.get('/player/trainings');
    return response.data;
  },
  respondToTraining: async (participationId: string, attending: boolean) => {
    const response = await api.post(`/player/trainings/${participationId}/respond`, {
      attending: attending,
    });
    return response.data;
  },

  // Matches
  getMatches: async () => {
    const response = await api.get('/player/matches');
    return response.data;
  },
};

// ============================================
// REFEREE HELPERS
// ============================================
export const refereeApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/referee/dashboard');
    return response.data;
  },

  // Matches
  getAssignedMatches: async (seasonNumber?: number) => {
    const params = seasonNumber ? { season: seasonNumber } : {};
    const response = await api.get('/referee/matches', { params });
    return response.data;
  },
  getTodaysMatches: async () => {
    const response = await api.get('/referee/matches/today');
    return response.data;
  },
  getMatchDetails: async (matchId: string) => {
    const response = await api.get(`/referee/matches/${matchId}`);
    return response.data;
  },

  // Events
  addEvent: async (matchId: string, data: {
    event_type: string;
    event_minute: number;
    player_id?: string;
    secondary_player_id?: string;
    description?: string;
  }) => {
    const response = await api.post(`/referee/matches/${matchId}/events`, data);
    return response.data;
  },
  deleteEvent: async (eventId: string) => {
    const response = await api.delete(`/referee/events/${eventId}`);
    return response.data;
  },

  // Match Control
  startMatch: async (matchId: string) => {
    const response = await api.post(`/referee/matches/${matchId}/start`);
    return response.data;
  },
  finalizeMatch: async (matchId: string) => {
    const response = await api.post(`/referee/matches/${matchId}/finalize`);
    return response.data;
  },

  // Stats
  getStats: async () => {
    const response = await api.get('/referee/stats');
    return response.data;
  },
  
  // Seasons
  getSeasons: async () => {
    const response = await api.get('/referee/seasons');
    return response.data;
  },
  
  // Standings
  getStandings: async () => {
    const response = await api.get('/referee/standings');
    return response.data;
  },
};

// ============================================
// MEDICAL STAFF HELPERS
// ============================================
export const medicalApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/medical/dashboard');
    return response.data;
  },

  // Players & Injuries
  getPlayers: async () => {
    const response = await api.get('/medical/players');
    return response.data;
  },
  getInjuredPlayers: async () => {
    const response = await api.get('/medical/injured');
    return response.data;
  },
  getInjuries: async () => {
    // Alias for get injured players
    const response = await api.get('/medical/injured');
    return response.data;
  },
  reportInjury: async (data: {
    player_ID: string;
    injury_description: string;
    recovery_days: number;
  }) => {
    const response = await api.post(`/medical/players/${data.player_ID}/injury`, data);
    return response.data;
  },
  clearInjury: async (playerId: string) => {
    const response = await api.post(`/medical/players/${playerId}/clear-injury`);
    return response.data;
  },

  // Approvals
  getPendingApprovals: async () => {
    const response = await api.get('/medical/approvals');
    return response.data;
  },
  respondToApproval: async (approvalId: string, approved: boolean, notes?: string) => {
    const response = await api.post(`/medical/approvals/${approvalId}/respond`, {
      approved: approved,
      notes: notes,
    });
    return response.data;
  },

  // Fixtures & Standings
  getFixtures: async () => {
    const response = await api.get('/medical/fixtures');
    return response.data;
  },
  getStandings: async () => {
    const response = await api.get('/medical/standings');
    return response.data;
  },
};
