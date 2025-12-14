"""
Referee Controller
Handles all referee endpoints: match reporting, events.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from api.models import RefereeModel
from api.middleware.auth_middleware import require_role
from api.models.db_utils import execute_query


# =====================================================
# DASHBOARD
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def dashboard(request):
    """
    Referee dashboard.
    GET /api/referee/dashboard
    """
    try:
        user = request.user
        referee = RefereeModel.get_referee_by_user_id(user['user_ID'])
        
        if not referee:
            return JsonResponse({'error': 'Referee profile not found'}, status=404)
        
        # Get today's matches
        todays_matches, _ = RefereeModel.get_todays_matches(user['user_ID'])
        
        # Get upcoming matches
        all_matches, _ = RefereeModel.get_assigned_matches(user['user_ID'], include_past=False)
        
        return JsonResponse({
            'referee': referee,
            'todays_matches': todays_matches or [],
            'upcoming_matches': all_matches or []
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# ASSIGNED MATCHES
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def get_assigned_matches(request):
    """
    Get all assigned matches.
    GET /api/referee/matches?include_past=true&season=1
    """
    try:
        user = request.user
        include_past = request.GET.get('include_past', 'true').lower() == 'true'
        season_number = request.GET.get('season')
        
        # Convert season to int if provided
        if season_number:
            try:
                season_number = int(season_number)
            except ValueError:
                season_number = None
        
        matches, error = RefereeModel.get_assigned_matches(
            user['user_ID'], 
            include_past=include_past,
            season_number=season_number
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'matches': matches})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def get_todays_matches(request):
    """
    Get today's matches.
    GET /api/referee/matches/today
    """
    try:
        user = request.user
        matches, error = RefereeModel.get_todays_matches(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'matches': matches})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# MATCH REPORTING
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def get_match_details(request, match_id):
    """
    Get match details for reporting.
    GET /api/referee/matches/<match_id>
    """
    try:
        user = request.user
        result, error = RefereeModel.get_match_details(user['user_ID'], match_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['referee'])
def add_event(request, match_id):
    """
    Add an event to a match.
    POST /api/referee/matches/<match_id>/events
    Body: {
        "event_type": "goal" | "yellow_card" | "red_card" | "substitution" | "injury" | "corner" | "throw_in",
        "event_minute": int,
        "player_ID": string,
        "secondary_player_ID": string (for assists, substitutions),
        "description": string
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = RefereeModel.add_match_event(
            user['user_ID'],
            match_id,
            event_type=data.get('event_type'),
            event_minute=data.get('event_minute'),
            player_id=data.get('player_ID'),
            secondary_player_id=data.get('secondary_player_ID'),
            description=data.get('description')
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["DELETE"])
@require_role(['referee'])
def delete_event(request, event_id):
    """
    Delete a match event.
    DELETE /api/referee/events/<event_id>
    """
    try:
        user = request.user
        result, error = RefereeModel.delete_match_event(user['user_ID'], event_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['referee'])
def start_match(request, match_id):
    """
    Start a match (change status from scheduled to in_progress).
    POST /api/referee/matches/<match_id>/start
    """
    try:
        user = request.user
        referee = RefereeModel.get_referee_by_user_id(user['user_ID'])
        
        if not referee:
            return JsonResponse({'error': 'Referee not found'}, status=404)
        
        # Check if match is assigned to this referee
        match = execute_query("""
            SELECT * FROM `match` 
            WHERE match_ID = %s AND referee_ID = %s
        """, [match_id, referee['referee_ID']], fetch_one=True)
        
        if not match:
            return JsonResponse({'error': 'Match not found or not assigned to you'}, status=404)
        
        if match['status'] != 'scheduled':
            return JsonResponse({'error': f"Match cannot be started. Current status: {match['status']}"}, status=400)
        
        # Update match status to in_progress
        with connection.cursor() as cursor:
            cursor.execute("""
                UPDATE `match` 
                SET status = 'in_progress'
                WHERE match_ID = %s
            """, [match_id])
        
        return JsonResponse({
            'success': True,
            'message': 'Match started successfully',
            'match_id': match_id,
            'status': 'in_progress'
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['referee'])
def finalize_match(request, match_id):
    """
    Finalize a match.
    POST /api/referee/matches/<match_id>/finalize
    """
    try:
        user = request.user
        result, error = RefereeModel.finalize_match(user['user_ID'], match_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# STATISTICS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def get_stats(request):
    """
    Get referee statistics.
    GET /api/referee/stats
    """
    try:
        user = request.user
        stats, error = RefereeModel.get_referee_stats(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(stats)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# STANDINGS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def get_standings(request):
    """
    Get league standings for referee's league.
    GET /api/referee/standings
    """
    try:
        user = request.user
        referee = RefereeModel.get_referee_by_user_id(user['user_ID'])
        
        if not referee or not referee.get('league_ID'):
            return JsonResponse({'error': 'Referee profile or league not found'}, status=404)
        
        # Get standings for referee's league
        standings = execute_query("""
            SELECT t.name, t.team_ID,
                   COALESCE(st.wins, 0) as wins,
                   COALESCE(st.draws, 0) as draws,
                   COALESCE(st.losses, 0) as losses,
                   COALESCE(st.goals_for, 0) as goals_for,
                   COALESCE(st.goals_against, 0) as goals_against,
                   COALESCE(st.goals_for - st.goals_against, 0) as goal_difference,
                   COALESCE(st.points, 0) as points
            FROM team t
            LEFT JOIN standing st ON t.team_ID = st.team_ID
            WHERE t.league_ID = %s
            ORDER BY st.points DESC, goal_difference DESC, st.goals_for DESC
        """, [referee['league_ID']])
        
        return JsonResponse({'standings': standings or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# SEASONS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['referee'])
def get_seasons(request):
    """
    Get all seasons for referee's league.
    GET /api/referee/seasons
    """
    try:
        user = request.user
        referee = RefereeModel.get_referee_by_user_id(user['user_ID'])
        
        if not referee or not referee.get('league_ID'):
            return JsonResponse({'error': 'Referee profile or league not found'}, status=404)
        
        # Get all seasons for referee's league
        seasons = execute_query("""
            SELECT season_ID, season_number, is_started, is_finished,
                   start_day, start_month, start_year,
                   end_day, end_month, end_year
            FROM season
            WHERE league_ID = %s
            ORDER BY season_number DESC
        """, [referee['league_ID']])
        
        # Get current season
        current_season = execute_query("""
            SELECT season_ID, season_number
            FROM season
            WHERE league_ID = %s AND is_started = TRUE AND is_finished = FALSE
            ORDER BY season_number DESC
            LIMIT 1
        """, [referee['league_ID']], fetch_one=True)
        
        return JsonResponse({
            'seasons': seasons or [],
            'current_season': current_season
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
        from api.models.admin_model import AdminModel
        standings = AdminModel.get_standings(referee['league_ID'])
        
        # Add goal_difference field
        for team in standings:
            team['goal_difference'] = team['goals_for'] - team['goals_against']
        
        return JsonResponse({'standings': standings or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
