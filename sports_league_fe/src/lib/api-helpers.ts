import apiInstance from './api';

// Export the api instance for direct usage
export const api = apiInstance;

// ============================================
// AUTH HELPERS
// ============================================
export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login/', { email, password });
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
    const response = await api.post('/auth/register/', data);
    return response.data;
  },
};

// ============================================
// ADMIN HELPERS
// ============================================
export const adminApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/admin/dashboard/');
    return response.data;
  },

  // League Management
  getLeagues: async () => {
    const response = await api.get('/admin/leagues/');
    return response.data;
  },
  getLeague: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/`);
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
    const response = await api.post('/admin/leagues/create/', data);
    return response.data;
  },
  startLeague: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/start/`);
    return response.data;
  },
  advanceDay: async (leagueId: string) => {
    const response = await api.post(`/admin/leagues/${leagueId}/advance/`);
    return response.data;
  },
  advanceAllLeagues: async () => {
    const response = await api.post('/admin/advance-all/');
    return response.data;
  },

  // Team Management
  getTeams: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/teams/`);
    return response.data;
  },
  createTeam: async (data: {
    name: string;
    league_id: string;
    budget: number;
    stadium_name?: string;
    stadium_city?: string;
    stadium_capacity?: number;
  }) => {
    const response = await api.post('/admin/teams/create/', data);
    return response.data;
  },
  getTeamSquad: async (teamId: string) => {
    const response = await api.get(`/admin/teams/${teamId}/squad/`);
    return response.data;
  },

  // Fixture Management
  getFixtures: async (leagueId: string, week?: number) => {
    const url = week 
      ? `/admin/leagues/${leagueId}/fixtures/?week=${week}` 
      : `/admin/leagues/${leagueId}/fixtures/`;
    const response = await api.get(url);
    return response.data;
  },
  getMatchDetail: async (matchId: string) => {
    const response = await api.get(`/admin/matches/${matchId}/`);
    return response.data;
  },

  // Referee Management
  getReferees: async (leagueId?: string) => {
    const url = leagueId ? `/admin/leagues/${leagueId}/referees/` : '/admin/referees/';
    const response = await api.get(url);
    return response.data;
  },
  assignReferee: async (matchId: string, refereeId: string) => {
    const response = await api.post(`/admin/matches/${matchId}/assign-referee/`, {
      referee_id: refereeId,
    });
    return response.data;
  },

  // Standings
  getStandings: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/standings/`);
    return response.data;
  },

  // Player History
  getPlayerCardHistory: async (playerId: string) => {
    const response = await api.get(`/admin/players/${playerId}/cards/`);
    return response.data;
  },
  getPlayerInjuryHistory: async (playerId: string) => {
    const response = await api.get(`/admin/players/${playerId}/injuries/`);
    return response.data;
  },

  // Transfer Window
  setTransferWindow: async (leagueId: string, action: 'open' | 'close') => {
    const response = await api.post(`/admin/leagues/${leagueId}/transfer-window/`, { action });
    return response.data;
  },

  // Season History
  getSeasonHistory: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/seasons/`);
    return response.data;
  },

  // App State
  getAppState: async () => {
    const response = await api.get('/admin/app-state/');
    return response.data;
  },

  // League Readiness Check
  checkLeagueReadiness: async (leagueId: string) => {
    const response = await api.get(`/admin/leagues/${leagueId}/readiness/`);
    return response.data;
  },
};

// ============================================
// COACH HELPERS
// ============================================
export const coachApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/coach/dashboard/');
    return response.data;
  },

  // Team Info
  getTeamInfo: async () => {
    const response = await api.get('/coach/team/');
    return response.data;
  },

  // Squad Management
  getSquad: async () => {
    const response = await api.get('/coach/squad/');
    return response.data;
  },

  // Market & Transfers
  getMarket: async () => {
    const response = await api.get('/coach/market/');
    return response.data;
  },
  makeOffer: async (listingId: string, offeredPrice: number) => {
    const response = await api.post('/coach/market/offer/', {
      listing_id: listingId,
      offered_price: offeredPrice,
    });
    return response.data;
  },
  createOffer: async (data: {
    listing_id: string;
    offered_price: number;
    offered_wage: number;
    contract_end_date: string;
  }) => {
    const response = await api.post('/coach/market/offer/', data);
    return response.data;
  },
  getMyOffers: async () => {
    const response = await api.get('/coach/market/offers/');
    return response.data;
  },
  releasePlayer: async (playerId: string) => {
    const response = await api.post('/coach/squad/release/', { player_id: playerId });
    return response.data;
  },

  // Training
  getTrainings: async () => {
    const response = await api.get('/coach/trainings/');
    return response.data;
  },
  createTraining: async (data: {
    training_type?: string;
    focus_area?: string;
    training_day?: number;
    training_month?: number;
    training_year?: number;
    training_time?: string;
    day?: number;
    month?: number;
    year?: number;
    duration?: number;
    description?: string;
    player_ids?: string[];
    invited_players?: string[];
  }) => {
    // Normalize the data for the API
    const normalizedData = {
      training_type: data.training_type || data.focus_area || 'general',
      day: data.day || data.training_day,
      month: data.month || data.training_month,
      year: data.year || data.training_year,
      training_time: data.training_time,
      duration: data.duration,
      description: data.description,
      player_ids: data.player_ids || data.invited_players || [],
    };
    const response = await api.post('/coach/trainings/', normalizedData);
    return response.data;
  },
  getTrainingParticipants: async (trainingId: string) => {
    const response = await api.get(`/coach/trainings/${trainingId}/participants/`);
    return response.data;
  },

  // Match & Lineup
  getUpcomingMatches: async () => {
    const response = await api.get('/coach/matches/upcoming/');
    return response.data;
  },
  submitLineup: async (matchId: string, playerIds: string[]) => {
    const response = await api.post(`/coach/matches/${matchId}/lineup/`, {
      player_ids: playerIds,
    });
    return response.data;
  },
  getMatchEvents: async (matchId: string) => {
    const response = await api.get(`/coach/matches/${matchId}/events/`);
    return response.data;
  },
  requestMedicalApproval: async (playerId: string, matchId: string) => {
    const response = await api.post('/coach/medical-approval/request/', {
      player_id: playerId,
      match_id: matchId,
    });
    return response.data;
  },

  // Fixtures & Standings
  getFixtures: async () => {
    const response = await api.get('/coach/fixtures/');
    return response.data;
  },
  getStandings: async () => {
    const response = await api.get('/coach/standings/');
    return response.data;
  },
};

// ============================================
// PLAYER HELPERS
// ============================================
export const playerApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/player/dashboard/');
    return response.data;
  },

  // Profile
  getProfile: async () => {
    const response = await api.get('/player/profile/');
    return response.data;
  },

  // Stats
  getStats: async (season?: string) => {
    const url = season ? `/player/stats/?season=${season}` : '/player/stats/';
    const response = await api.get(url);
    return response.data;
  },
  getMatchStats: async () => {
    const response = await api.get('/player/match-stats/');
    return response.data;
  },

  // History
  getInjuries: async () => {
    const response = await api.get('/player/injuries/');
    return response.data;
  },
  getCards: async () => {
    const response = await api.get('/player/cards/');
    return response.data;
  },

  // Team Info
  getFixtures: async () => {
    const response = await api.get('/player/fixtures/');
    return response.data;
  },
  getStandings: async () => {
    const response = await api.get('/player/standings/');
    return response.data;
  },

  // Transfer
  getTransferStatus: async () => {
    const response = await api.get('/player/transfer/status/');
    return response.data;
  },
  requestTransferListing: async () => {
    const response = await api.post('/player/transfer/request/');
    return response.data;
  },

  // Training
  getTrainingInvitations: async () => {
    const response = await api.get('/player/training/invitations/');
    return response.data;
  },
  respondToTraining: async (participationId: string, response: boolean | 'attending' | 'not_attending' | 'accept' | 'reject') => {
    // Normalize various formats to API expected format
    let responseStr: string;
    if (typeof response === 'boolean') {
      responseStr = response ? 'attending' : 'not_attending';
    } else if (response === 'accept') {
      responseStr = 'attending';
    } else if (response === 'reject') {
      responseStr = 'not_attending';
    } else {
      responseStr = response;
    }
    const res = await api.post(`/player/training/${participationId}/respond/`, { response: responseStr });
    return res.data;
  },
};

// ============================================
// MEDICAL STAFF HELPERS
// ============================================
export const medicalApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/medical/dashboard/');
    return response.data;
  },

  // Team Info
  getTeamInfo: async () => {
    const response = await api.get('/medical/team/');
    return response.data;
  },
  getTeamPlayers: async () => {
    const response = await api.get('/medical/players/');
    return response.data;
  },
  getPlayers: async () => {
    const response = await api.get('/medical/players/');
    return response.data;
  },

  // Injuries
  getInjuries: async () => {
    const response = await api.get('/medical/injuries/');
    return response.data;
  },
  getActiveInjuries: async () => {
    const response = await api.get('/medical/injuries/active/');
    return response.data;
  },
  getCurrentInjuries: async () => {
    const response = await api.get('/medical/injuries/');
    return response.data;
  },
  getInjuryHistory: async () => {
    const response = await api.get('/medical/injuries/history/');
    return response.data;
  },
  reportInjury: async (
    playerId: string, 
    injuryType: string, 
    severity?: string, 
    expectedRecovery?: string | number, 
    notes?: string
  ) => {
    const response = await api.post('/medical/injuries/', {
      player_id: playerId,
      injury_type: injuryType,
      severity,
      estimated_recovery_days: typeof expectedRecovery === 'string' 
        ? parseInt(expectedRecovery) || 7 
        : expectedRecovery || 7,
      medical_notes: notes,
    });
    return response.data;
  },
  clearInjury: async (injuryId: string) => {
    const response = await api.post(`/medical/injuries/${injuryId}/clear/`);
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
    const response = await api.post('/medical/injuries/', data);
    return response.data;
  },
  markRecovered: async (injuryId: string) => {
    const response = await api.post(`/medical/injuries/${injuryId}/recover/`);
    return response.data;
  },
  treatInjury: async (injuryId: string, daysToReduce: number, notes?: string) => {
    const response = await api.post(`/medical/injuries/${injuryId}/treat/`, {
      days_to_reduce: daysToReduce,
      notes,
    });
    return response.data;
  },

  // Medical Approvals
  getApprovalRequests: async () => {
    const response = await api.get('/medical/approvals/');
    return response.data;
  },
  getPendingApprovals: async () => {
    const response = await api.get('/medical/approvals/');
    return response.data;
  },
  processApproval: async (requestId: string, approved: boolean, notes?: string) => {
    const response = await api.post(`/medical/approvals/${requestId}/respond/`, {
      approved,
      notes,
    });
    return response.data;
  },
  respondToApproval: async (approvalId: string, approved: boolean, notes?: string) => {
    const response = await api.post(`/medical/approvals/${approvalId}/respond/`, {
      approved,
      notes,
    });
    return response.data;
  },

  // Team Info
  getFixtures: async () => {
    const response = await api.get('/medical/fixtures/');
    return response.data;
  },
  getStandings: async () => {
    const response = await api.get('/medical/standings/');
    return response.data;
  },
};

// ============================================
// REFEREE HELPERS
// ============================================
export const refereeApi = {
  // Dashboard
  getDashboard: async () => {
    const response = await api.get('/referee/dashboard/');
    return response.data;
  },

  // Matches
  getMatches: async (season?: string, status?: string) => {
    let url = '/referee/matches/';
    const params = new URLSearchParams();
    if (season) params.append('season', season);
    if (status) params.append('status', status);
    if (params.toString()) url += `?${params.toString()}`;
    const response = await api.get(url);
    return response.data;
  },
  getTodaysMatch: async () => {
    const response = await api.get('/referee/matches/today/');
    return response.data;
  },
  getMatchDetail: async (matchId: string) => {
    const response = await api.get(`/referee/matches/${matchId}/`);
    return response.data;
  },
  getMatchPlayers: async (matchId: string) => {
    const response = await api.get(`/referee/matches/${matchId}/players/`);
    return response.data;
  },

  // Match Control
  startMatch: async (matchId: string) => {
    const response = await api.post(`/referee/matches/${matchId}/start/`);
    return response.data;
  },
  endMatch: async (matchId: string) => {
    const response = await api.post(`/referee/matches/${matchId}/end/`);
    return response.data;
  },

  // Events
  recordGoal: async (matchId: string, data: {
    player_id: string;
    minute: number;
    assist_player_id?: string;
  }) => {
    const response = await api.post(`/referee/matches/${matchId}/goal/`, data);
    return response.data;
  },
  recordCard: async (matchId: string, data: {
    player_id: string;
    card_type: 'Yellow' | 'Red' | 'Yellow-Red';
    minute: number;
    reason?: string;
  }) => {
    const response = await api.post(`/referee/matches/${matchId}/card/`, data);
    return response.data;
  },
  recordInjury: async (matchId: string, data: {
    player_id: string;
    minute: number;
    injury_type: string;
    severity: 'minor' | 'moderate' | 'severe';
    recovery_days: number;
  }) => {
    const response = await api.post(`/referee/matches/${matchId}/injury/`, data);
    return response.data;
  },

  // Additional methods for referee dashboard
  getProfile: async () => {
    const response = await api.get('/referee/profile/');
    return response.data;
  },
  getAssignedMatches: async () => {
    const response = await api.get('/referee/matches/assigned/');
    return response.data;
  },
  getMatchEvents: async (matchId: string) => {
    const response = await api.get(`/referee/matches/${matchId}/events/`);
    return response.data;
  },
  addEvent: async (matchId: string, eventData: {
    event_type: string;
    player_id?: string;
    team: string;
    minute: number;
    card_type?: string;
    reason?: string;
    assist_player_id?: string;
    injury_type?: string;
    severity?: string;
    recovery_days?: number;
  }) => {
    const response = await api.post(`/referee/matches/${matchId}/event/`, eventData);
    return response.data;
  },
};
