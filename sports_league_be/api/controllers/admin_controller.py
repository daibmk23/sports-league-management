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
    """
    try:
        result, error = AdminModel.advance_day()
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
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
    GET /api/admin/leagues/<league_id>/player-statistics
    """
    try:
        stats, error = AdminModel.get_season_player_statistics(league_id)
        
        if error:
            return JsonResponse({'error': error}, status=404)
        
        return JsonResponse({'statistics': stats})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
