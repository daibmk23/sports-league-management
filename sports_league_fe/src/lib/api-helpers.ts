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

  // ===== REFEREE MANAGEMENT (Admin) =====
  getAllReferees: async () => {
    const response = await api.get('/admin/referees');
    return response.data;
  },
  createReferee: async (data: {
    league_ID: string;
    user_name: string;
    email: string;
    password: string;
    licence_no?: string;
    years_of_experience?: number;
  }) => {
    const response = await api.post('/admin/referees/create', data);
    return response.data;
  },

  // ===== COACH MANAGEMENT (Admin) =====
  getAllCoaches: async () => {
    const response = await api.get('/admin/coaches');
    return response.data;
  },
  createCoach: async (data: {
    team_ID: string;
    user_name: string;
    email: string;
    password: string;
    years_of_experience?: number;
  }) => {
    const response = await api.post('/admin/coaches/create', data);
    return response.data;
  },

  // ===== MEDICAL STAFF MANAGEMENT (Admin) =====
  getAllMedicalStaff: async () => {
    const response = await api.get('/admin/medical-staff');
    return response.data;
  },
  createMedicalStaff: async (data: {
    team_ID: string;
    user_name: string;
    email: string;
    password: string;
    specialization?: string;
  }) => {
    const response = await api.post('/admin/medical-staff/create', data);
    return response.data;
  },

  // ===== PLAYER / MARKET MANAGEMENT (Admin) =====
  createPlayer: async (data: {
    user_name: string;
    email: string;
    password: string;
    position: string;
    nationality?: string;
    age?: number;
    market_value?: number;
    team_ID?: string;
    wage?: number;
    contract_years?: number;
  }) => {
    const response = await api.post('/admin/players/create', data);
    return response.data;
  },
  seedMarketPlayers: async (count: number = 50, positions?: string[]) => {
    const response = await api.post('/admin/players/seed-market', { count, positions });
    return response.data;
  },
  getFreeAgents: async () => {
    const response = await api.get('/admin/players/free-agents');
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
  getMatchLineups: async (matchId: string) => {
    const response = await api.get(`/admin/matches/${matchId}/lineups`);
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

  // ===== SUSPENSION MANAGEMENT (Admin) =====
  getSuspensions: async (leagueId?: string, status?: string) => {
    const params = new URLSearchParams();
    if (leagueId) params.append('league_id', leagueId);
    if (status) params.append('status', status);
    const query = params.toString() ? `?${params.toString()}` : '';
    const response = await api.get(`/admin/suspensions${query}`);
    return response.data;
  },
  deleteSuspension: async (suspensionId: string) => {
    const response = await api.delete(`/admin/suspensions/${suspensionId}`);
    return response.data;
  },

  // ===== GOAL MANAGEMENT (Admin) =====
  getMatchGoals: async (matchId: string) => {
    const response = await api.get(`/admin/matches/${matchId}/goals`);
    return response.data;
  },
  deleteGoal: async (eventId: string) => {
    const response = await api.delete(`/admin/goals/${eventId}`);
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
  makeOffer: async (playerId: string, offeredPrice: number, offeredWage: number, contractYears: number, listingId?: string) => {
    // Calculate contract end date based on years
    const now = new Date();
    const endYear = now.getFullYear() + contractYears;
    const response = await api.post('/coach/offers', {
      player_ID: playerId,
      listing_ID: listingId || undefined,
      offered_price: offeredPrice,
      offered_wage: offeredWage,
      contract_end_day: now.getDate(),
      contract_end_month: now.getMonth() + 1,
      contract_end_year: endYear,
    });
    return response.data;
  },
  makeOfferWithDates: async (playerId: string, offeredPrice: number, offeredWage: number, endDay: number, endMonth: number, endYear: number, listingId?: string) => {
    const response = await api.post('/coach/offers', {
      player_ID: playerId,
      listing_ID: listingId || undefined,
      offered_price: offeredPrice,
      offered_wage: offeredWage,
      contract_end_day: endDay,
      contract_end_month: endMonth,
      contract_end_year: endYear,
    });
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
  getTraining: async (trainingId: string) => {
    const response = await api.get(`/coach/trainings/${trainingId}`);
    return response.data;
  },
  createTraining: async (data: {
    training_day: number;
    training_month: number;
    training_year: number;
    training_time?: string;
    duration_minutes?: number;
    training_type?: string;
    description?: string;
    player_ids?: string[];
  }) => {
    const response = await api.post('/coach/trainings/create', data);
    return response.data;
  },
  updateTraining: async (trainingId: string, data: {
    training_day?: number;
    training_month?: number;
    training_year?: number;
    training_time?: string;
    duration_minutes?: number;
    training_type?: string;
    description?: string;
  }) => {
    const response = await api.put(`/coach/trainings/${trainingId}/update`, data);
    return response.data;
  },
  cancelTraining: async (trainingId: string) => {
    const response = await api.post(`/coach/trainings/${trainingId}/cancel`);
    return response.data;
  },
  invitePlayersToTraining: async (trainingId: string, playerIds: string[]) => {
    const response = await api.post(`/coach/trainings/${trainingId}/invite`, {
      player_ids: playerIds,
    });
    return response.data;
  },
  removePlayerFromTraining: async (trainingId: string, playerId: string) => {
    const response = await api.post(`/coach/trainings/${trainingId}/players/${playerId}/remove`);
    return response.data;
  },

  // Standings
  getStandings: async () => {
    const response = await api.get('/coach/standings');
    return response.data;
  },

  // Incoming Offers (for players I listed for sale)
  getIncomingOffers: async () => {
    const response = await api.get('/coach/offers/incoming');
    return response.data;
  },

  // Outgoing Offers & Offer Cancellation
  getOutgoingOffers: async () => {
    const response = await api.get('/coach/offers/outgoing');
    return response.data;
  },
  cancelOffer: async (offerId: string) => {
    const response = await api.post(`/coach/offers/${offerId}/cancel`);
    return response.data;
  },

  // Transfer Activities
  getMyActivities: async (category?: string) => {
    const params = category ? `?category=${category}` : '';
    const response = await api.get(`/coach/activities${params}`);
    return response.data;
  },
  markActivitiesRead: async () => {
    const response = await api.post('/coach/activities/read');
    return response.data;
  },

  // Transfer Window
  getTransferWindowStatus: async () => {
    const response = await api.get('/coach/transfer-status');
    return response.data;
  },

  // Clearance Requests (for injured players)
  getInjuredPlayersForClearance: async () => {
    const response = await api.get('/coach/clearance/injured-players');
    return response.data;
  },
  getMatchesForClearance: async () => {
    const response = await api.get('/coach/clearance/matches');
    return response.data;
  },
  requestClearance: async (playerId: string, matchId: string, reason?: string) => {
    const response = await api.post('/coach/clearance/request', {
      player_id: playerId,
      match_id: matchId,
      reason,
    });
    return response.data;
  },
  getMyClearanceRequests: async () => {
    const response = await api.get('/coach/clearance/requests');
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
    const response = await api.get('/player/training');
    return response.data;
  },
  respondToTraining: async (participationId: string, attending: boolean) => {
    const response = await api.post(`/player/training/${participationId}/respond`, {
      accept: attending,
    });
    return response.data;
  },
  getTrainingStats: async () => {
    const response = await api.get('/player/training/stats');
    return response.data;
  },

  // Matches
  getMatches: async () => {
    const response = await api.get('/player/fixtures');
    return response.data;
  },

  // Marketplace (free agents)
  getMarketplace: async () => {
    const response = await api.get('/player/marketplace');
    return response.data;
  },
  setMarketValue: async (marketValue: number) => {
    const response = await api.post('/player/market-value', {
      market_value: marketValue,
    });
    return response.data;
  },
  acceptOffer: async (offerId: string) => {
    const response = await api.post(`/player/offers/${offerId}/accept`);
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
  getTeamInfo: async () => {
    const response = await api.get('/medical/dashboard');
    const medical = response.data?.medical_staff || {};
    return {
      team: medical.team_ID
        ? { team_ID: medical.team_ID, name: medical.team_name || medical.team }
        : null,
      raw: response.data,
    };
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
    // Get all injury records from the new injuries endpoint
    const response = await api.get('/medical/injuries');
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
  getTeamPlayers: async () => {
    const response = await api.get('/medical/players');
    return response.data;
  },
  addInjury: async (data: {
    player_id: string;
    injury_type: string;
    start_day: number;
    start_month: number;
    start_year: number;
    estimated_recovery_days: number;
    medical_notes?: string;
  }) => {
    // Send directly to new injuries endpoint
    const body = {
      player_id: data.player_id,
      injury_type: data.injury_type,
      injury_day: data.start_day,
      injury_month: data.start_month,
      injury_year: data.start_year,
      recovery_days: data.estimated_recovery_days,
      medical_notes: data.medical_notes,
    };
    const response = await api.post('/medical/injuries/add', body);
    return response.data;
  },
  markInjuryRecovered: async (injuryId: string) => {
    const response = await api.post(`/medical/injuries/${injuryId}/recover`);
    return response.data;
  },

  // Add injury details (used when referee has already reported the injury)
  addInjuryDetails: async (data: {
    player_id: string;
    injury_type: string;
    estimated_recovery_days: number;
    medical_notes?: string;
  }) => {
    const body = {
      player_id: data.player_id,
      injury_type: data.injury_type,
      recovery_days: data.estimated_recovery_days,
      medical_notes: data.medical_notes,
    };
    const response = await api.post('/medical/injuries/add-details', body);
    return response.data;
  },

  // Approvals
  getPendingApprovals: async () => {
    const response = await api.get('/medical/approvals');
    return response.data;
  },
  getApprovalRequests: async () => {
    const response = await api.get('/medical/approvals');
    const approvals = response.data?.approvals ?? response.data?.requests ?? [];
    return { requests: approvals };
  },
  respondToApproval: async (approvalId: string, approved: boolean, notes?: string) => {
    const response = await api.post(`/medical/approvals/${approvalId}/respond`, {
      approved: approved,
      notes: notes,
    });
    return response.data;
  },
  processApproval: async (approvalId: string, approve: boolean, notes?: string) => {
    const response = await api.post(`/medical/approvals/${approvalId}/respond`, {
      approve,
      notes,
    });
    return response.data;
  },
  markRecovered: async (playerId: string) => {
    const response = await api.post(`/medical/players/${playerId}/clear-injury`);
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

  // Clearance Requests (from coaches)
  getClearanceRequests: async () => {
    const response = await api.get('/medical/clearance-requests');
    return response.data;
  },
  processClearanceRequest: async (requestId: string, approve: boolean, notes?: string) => {
    const response = await api.post(`/medical/clearance-requests/${requestId}/process`, {
      approve,
      notes,
    });
    return response.data;
  },
  
  // Update recovery date (can only shorten, not extend)
  updateRecoveryDate: async (playerId: string, day: number, month: number, year: number) => {
    const response = await api.post(`/medical/players/${playerId}/recovery-date`, {
      day,
      month,
      year,
    });
    return response.data;
  },
};
