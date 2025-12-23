"""
Admin Controller
Handles all admin endpoints: leagues, teams, seasons, fixtures, day management.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from api.models import AdminModel
from api.middleware.auth_middleware import require_role
from api.utils.db_utils import execute_query


# =====================================================
# SYSTEM STATE
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_app_state(request):
    """
    Get current application state (system date).
    GET /api/admin/state
    """
    try:
        state = AdminModel.get_app_state()
        return JsonResponse({'state': state})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def advance_day(request):
    """
    Advance system date by one day.
    POST /api/admin/advance-day
    Requires: Admin role
    Optional body: { "force": true } to skip validation checks
    """
    try:
        # Check if force flag is set
        force = False
        if request.body:
            try:
                data = json.loads(request.body)
                force = data.get('force', False)
            except:
                pass
        
        result, error = AdminModel.advance_day(force=force)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# LEAGUE MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_leagues(request):
    """
    Get all leagues.
    GET /api/admin/leagues
    """
    try:
        leagues = AdminModel.get_all_leagues()
        return JsonResponse({'leagues': leagues})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_league(request, league_id):
    """
    Get a specific league.
    GET /api/admin/leagues/<league_id>
    """
    try:
        league = AdminModel.get_league(league_id)
        if not league:
            return JsonResponse({'error': 'League not found'}, status=404)
        return JsonResponse({'league': league})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def create_league(request):
    """
    Create a new league.
    POST /api/admin/leagues
    Body: { "name": string, "country": string, "budget_increase_per_season": float }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        
        name = data.get('name')
        country = data.get('country')
        budget_increase = data.get('budget_increase_per_season', 1000000)
        
        if not name or not country:
            return JsonResponse({'error': 'Name and country required'}, status=400)
        
        result, error = AdminModel.create_league(name, country, budget_increase)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TEAM MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_teams(request):
    """
    Get teams, optionally filtered by league.
    GET /api/admin/teams?league_id=xxx
    """
    try:
        league_id = request.GET.get('league_id')
        if league_id:
            teams = AdminModel.get_teams(league_id)
        else:
            # Get all teams from all leagues
            teams = execute_query("""
                SELECT t.*,
                       (SELECT COUNT(*) FROM player WHERE team_ID = t.team_ID) as player_count,
                       (SELECT c.coach_ID FROM coach c WHERE c.team_ID = t.team_ID) as coach_id,
                       (SELECT u.user_name FROM coach c JOIN user u ON c.user_ID = u.user_ID WHERE c.team_ID = t.team_ID) as coach_name,
                       (SELECT m.medical_staff_ID FROM medical_staff m WHERE m.team_ID = t.team_ID) as medical_staff_id,
                       (SELECT u.user_name FROM medical_staff m JOIN user u ON m.user_ID = u.user_ID WHERE m.team_ID = t.team_ID) as medical_staff_name
                FROM team t
                ORDER BY t.name
            """)
        return JsonResponse({'teams': teams})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def create_team(request):
    """
    Create a new team.
    POST /api/admin/teams
    Body: { "name": string, "league_ID": string, "stadium_name": string, "budget": float }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        
        name = data.get('name')
        league_id = data.get('league_ID')
        budget = data.get('budget', 10000000)
        stadium_name = data.get('stadium_name')
        stadium_city = data.get('stadium_city')
        stadium_capacity = data.get('stadium_capacity', 50000)
        
        if not name or not league_id:
            return JsonResponse({'error': 'Name and league_ID required'}, status=400)
        
        result, error = AdminModel.create_team(name, league_id, budget, stadium_name, stadium_city, stadium_capacity)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# SEASON MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def check_season_conditions(request, league_id):
    """
    Check if a league meets conditions to start a season.
    GET /api/admin/leagues/<league_id>/season-check
    """
    try:
        result = AdminModel.check_season_start_conditions(league_id)
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def start_season(request, league_id):
    """
    Start a new season for a league.
    POST /api/admin/leagues/<league_id>/start-season
    Requires: Admin role
    """
    try:
        result, error = AdminModel.start_season(league_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def reset_season(request, league_id):
    """
    Reset/stop the current season for a league.
    POST /api/admin/leagues/<league_id>/reset-season
    Requires: Admin role
    """
    try:
        result, error = AdminModel.reset_season(league_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def delete_league(request, league_id):
    """
    Delete a league and all associated data (teams, staff, players, referees, seasons, matches).
    POST /api/admin/leagues/<league_id>/delete
    Requires: Admin role
    """
    try:
        result, error = AdminModel.delete_league(league_id)
        if error:
            return JsonResponse({'error': error}, status=400)
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def cancel_season(request, league_id):
    """
    Cancel the currently started season for a league if allowed by business rules.
    POST /api/admin/leagues/<league_id>/cancel-season
    Requires: Admin role
    """
    try:
        result, error = AdminModel.cancel_season(league_id)
        if error:
            return JsonResponse({'error': error}, status=400)
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def start_new_season(request, league_id):
    """
    Start a new season after previous season is finished.
    POST /api/admin/leagues/<league_id>/start-new-season
    Requires: Admin role
    Requirements:
    - Previous season must be finished (automatically done by advance_day)
    """
    try:
        result, error = AdminModel.start_new_season_after_finished(league_id)
        if error:
            return JsonResponse({'error': error}, status=400)
        return JsonResponse({'message': 'New season started successfully', 'season': result})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# FIXTURES & REFEREE ASSIGNMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_fixtures(request, league_id):
    """
    Get fixtures for a league.
    GET /api/admin/leagues/<league_id>/fixtures?season_id=xxx
    """
    try:
        season_id = request.GET.get('season_id')
        fixtures = AdminModel.get_fixtures(league_id, season_id)
        return JsonResponse({'fixtures': fixtures})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_referees(request, league_id):
    """
    Get referees for a league.
    GET /api/admin/leagues/<league_id>/referees
    """
    try:
        referees = AdminModel.get_referees(league_id)
        return JsonResponse({'referees': referees})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def assign_referee(request, match_id):
    """
    Assign or unassign a referee to/from a match.
    POST /api/admin/matches/<match_id>/assign-referee
    Body: { "referee_ID": string | null }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        referee_id = data.get('referee_ID')
        
        # Allow null to unassign referee
        result, error = AdminModel.assign_referee(match_id, referee_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# STANDINGS & STATISTICS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_standings(request, league_id):
    """
    Get league standings.
    GET /api/admin/leagues/<league_id>/standings
    """
    try:
        standings = AdminModel.get_standings(league_id)
        return JsonResponse({'standings': standings})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_top_scorers(request, league_id):
    """
    Get top scorers in a league.
    GET /api/admin/leagues/<league_id>/top-scorers?limit=10
    """
    try:
        limit = int(request.GET.get('limit', 10))
        scorers = AdminModel.get_top_scorers(league_id, limit)
        return JsonResponse({'top_scorers': scorers})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_match_statistics(request, match_id):
    """
    Get detailed match statistics including player performances.
    GET /api/admin/matches/<match_id>/statistics
    """
    try:
        result, error = AdminModel.get_match_statistics(match_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_season_player_statistics(request, league_id):
    """
    Get season player statistics for all players in a league.
    GET /api/admin/leagues/<league_id>/player-statistics?season_id=xxx
    """
    try:
        season_id = request.GET.get('season_id')
        stats, error = AdminModel.get_player_statistics_by_season(league_id, season_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse({'statistics': stats})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# SEASONS MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_seasons(request, league_id):
    """
    Get all seasons for a league.
    GET /api/admin/leagues/<league_id>/seasons
    """
    try:
        seasons = AdminModel.get_seasons(league_id)
        return JsonResponse({'seasons': seasons})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_matches(request, league_id):
    """
    Get matches for a league, optionally filtered by season.
    GET /api/admin/leagues/<league_id>/matches?season_id=xxx
    """
    try:
        season_id = request.GET.get('season_id')
        matches = AdminModel.get_matches_by_season(league_id, season_id)
        return JsonResponse({'matches': matches})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_standings_by_season(request, league_id):
    """
    Get league standings, optionally filtered by season.
    GET /api/admin/leagues/<league_id>/standings?season_id=xxx
    """
    try:
        season_id = request.GET.get('season_id')
        standings = AdminModel.get_standings_by_season(league_id, season_id)
        return JsonResponse({'standings': standings})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# REFEREE MANAGEMENT (ADMIN CREATE)
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_all_referees(request):
    """
    Get all referees from all leagues.
    GET /api/admin/referees
    """
    try:
        referees = execute_query("""
            SELECT r.*, u.user_name, u.email, l.name as league_name
            FROM referee r
            JOIN user u ON r.user_ID = u.user_ID
            JOIN league l ON r.league_ID = l.league_ID
            ORDER BY l.name, u.user_name
        """)
        return JsonResponse({'referees': referees})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def create_referee(request):
    """
    Create a new referee for a league.
    POST /api/admin/referees/create
    Body: { "league_ID": string, "user_name": string, "email": string, "password": string,
            "licence_no"?: string, "years_of_experience"?: number }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        
        league_id = data.get('league_ID')
        user_name = data.get('user_name')
        email = data.get('email')
        password = data.get('password')
        licence_no = data.get('licence_no')
        years_of_experience = data.get('years_of_experience', 0)
        
        if not all([league_id, user_name, email, password]):
            return JsonResponse({'error': 'league_ID, user_name, email, and password are required'}, status=400)
        
        result, error = AdminModel.create_referee(
            league_id=league_id,
            user_name=user_name,
            email=email,
            password=password,
            licence_no=licence_no,
            years_of_experience=years_of_experience
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# COACH MANAGEMENT (ADMIN CREATE)
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_all_coaches(request):
    """
    Get all coaches from all teams.
    GET /api/admin/coaches
    """
    try:
        coaches = AdminModel.get_all_coaches()
        return JsonResponse({'coaches': coaches})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def create_coach(request):
    """
    Create a new coach for a team.
    POST /api/admin/coaches/create
        Body: { "team_ID": string, "user_name": string, "email": string, "password": string,
            "years_of_experience"?: number }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        
        team_id = data.get('team_ID')
        user_name = data.get('user_name')
        email = data.get('email')
        password = data.get('password')
        years_of_experience = data.get('years_of_experience', 0)
        
        if not all([team_id, user_name, email, password]):
            return JsonResponse({'error': 'team_ID, user_name, email, and password are required'}, status=400)
        
        result, error = AdminModel.create_coach(
            team_id=team_id,
            user_name=user_name,
            email=email,
            password=password,
            years_of_experience=years_of_experience
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# MEDICAL STAFF MANAGEMENT (ADMIN CREATE)
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
def get_all_medical_staff(request):
    """
    Get all medical staff from all teams.
    GET /api/admin/medical-staff
    """
    try:
        medical_staff = AdminModel.get_all_medical_staff()
        return JsonResponse({'medical_staff': medical_staff})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def create_medical_staff(request):
    """
    Create new medical staff for a team.
    POST /api/admin/medical-staff/create
    Body: { "team_ID": string, "user_name": string, "email": string, "password": string,
            "specialization"?: string }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        
        team_id = data.get('team_ID')
        user_name = data.get('user_name')
        email = data.get('email')
        password = data.get('password')
        specialization = data.get('specialization', 'General')
        
        if not all([team_id, user_name, email, password]):
            return JsonResponse({'error': 'team_ID, user_name, email, and password are required'}, status=400)
        
        result, error = AdminModel.create_medical_staff(
            team_id=team_id,
            user_name=user_name,
            email=email,
            password=password,
            specialization=specialization
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# PLAYER MANAGEMENT / MARKET SEEDING (ADMIN)
# =====================================================

@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def create_player(request):
    """
    Create a new player (as free agent or assigned to team).
    POST /api/admin/players/create
    Body: { "user_name": string, "email": string, "password": string, "position": string,
            "nationality"?: string, "age"?: number, "market_value"?: number,
            "team_ID"?: string, "wage"?: number, "contract_years"?: number }
    Requires: Admin role
    """
    try:
        data = json.loads(request.body)
        
        user_name = data.get('user_name')
        email = data.get('email')
        password = data.get('password')
        position = data.get('position')
        nationality = data.get('nationality', 'Unknown')
        age = data.get('age', 20)
        market_value = data.get('market_value', 1000000)
        team_id = data.get('team_ID')
        wage = data.get('wage', 50000)
        contract_years = data.get('contract_years', 2)
        
        if not all([user_name, email, password, position]):
            return JsonResponse({'error': 'user_name, email, password, and position are required'}, status=400)
        
        result, error = AdminModel.create_player(
            user_name=user_name,
            email=email,
            password=password,
            position=position,
            nationality=nationality,
            age=age,
            market_value=market_value,
            team_id=team_id,
            wage=wage,
            contract_years=contract_years
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['admin'])
def seed_market_players(request):
    """
    Seed the market with free agent players.
    POST /api/admin/players/seed-market
    Body: { "count"?: number (default 50), "positions"?: string[] }
    Requires: Admin role
    """
    try:
        data = {}
        if request.body:
            data = json.loads(request.body)
        
        count = data.get('count', 50)
        positions = data.get('positions')
        
        result, error = AdminModel.seed_market_players(count=count, positions=positions)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_free_agents(request):
    """
    Get all free agent players.
    GET /api/admin/players/free-agents
    """
    try:
        free_agents = AdminModel.get_free_agents()
        return JsonResponse({'free_agents': free_agents})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_match_lineups(request, match_id):
    """
    Get both teams' submitted lineups for a match with player status indicators.
    GET /api/admin/matches/<match_id>/lineups
    """
    try:
        result, error = AdminModel.get_match_lineups(match_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# SUSPENSION MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['admin'])
def get_suspensions(request):
    """
    Get all red card suspensions, optionally filtered by league and status.
    GET /api/admin/suspensions?league_id=X&status=active|served
    """
    try:
        league_id = request.GET.get('league_id')
        status = request.GET.get('status')
        
        result, error = AdminModel.get_all_suspensions(league_id, status)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'suspensions': result})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["DELETE"])
@require_role(['admin'])
def delete_suspension(request, suspension_id):
    """
    Delete/lift a red card suspension.
    DELETE /api/admin/suspensions/<suspension_id>
    """
    try:
        result, error = AdminModel.delete_suspension(suspension_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# GOAL MANAGEMENT (Match Editing)
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['admin'])
def get_match_goals(request, match_id):
    """
    Get all goals for a specific match.
    GET /api/admin/matches/<match_id>/goals
    Returns list of goals with player and team info.
    """
    try:
        result, error = AdminModel.get_match_goals(match_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["DELETE"])
@require_role(['admin'])
def delete_goal(request, event_id):
    """
    Delete a goal from a match. This will:
    - Remove the goal event
    - Remove associated assist
    - Update the match score
    - League standings will be recalculated automatically
    
    DELETE /api/admin/goals/<event_id>
    
    WARNING: This affects the match result and league standings!
    """
    try:
        result, error = AdminModel.delete_goal(event_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

