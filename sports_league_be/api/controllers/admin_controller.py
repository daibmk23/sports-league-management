import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.match_model import MatchModel
from api.utils.db_utils import execute_query

def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}

def dashboard(request):
    # This logic is only accessible by ADMIN routes
    return JsonResponse({
        'message': 'Welcome to Admin Dashboard',
        'actor': request.actor
    })

@csrf_exempt
def matches(request):
    if request.method == 'GET':
        matches = MatchModel.get_matches()
        return JsonResponse({'matches': matches})
    if request.method == 'POST':
        data = parse_body(request)
        try:
            match_id = data.get("match_id")
            if not match_id:
                return JsonResponse({'error': 'match_id is required'}, status=400)
            MatchModel.create_match(data)
            return JsonResponse({'message': 'Match created', 'match_id': match_id}, status=201)
        except ValueError as e:
            return JsonResponse({'error': str(e)}, status=400)
        except Exception as e:
            return JsonResponse({'error': f'Failed to create match: {e}'}, status=500)
    return JsonResponse({'error': 'Method not allowed'}, status=405)

@csrf_exempt
def match_detail(request, match_id: str):
    if request.method not in ['PUT', 'PATCH']:
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    data = parse_body(request)
    try:
        updated = MatchModel.update_match(match_id, data)
        if updated:
            return JsonResponse({'message': 'Match updated'})
        return JsonResponse({'message': 'No changes applied'}, status=200)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Failed to update match: {e}'}, status=500)

@csrf_exempt
def match_referee(request, match_id: str):
    if request.method != 'PUT':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    data = parse_body(request)
    referee_id = data.get('referee_ID') or data.get('referee_id')
    if not referee_id:
        return JsonResponse({'error': 'referee_ID is required'}, status=400)
    try:
        MatchModel.assign_referee(match_id, referee_id)
        return JsonResponse({'message': 'Referee assigned'})
    except Exception as e:
        return JsonResponse({'error': f'Failed to assign referee: {e}'}, status=500)

def league_standings(request, league_id: str):
    season = request.GET.get('season')
    if not season:
        return JsonResponse({'error': 'season query param is required'}, status=400)
    try:
        rows = MatchModel.get_league_standings(league_id, season)
        return JsonResponse({'standings': rows}, safe=False)
    except Exception as e:
        return JsonResponse({'error': f'Failed to fetch standings: {e}'}, status=500)


def teams(request):
    """List all teams with their roster (admin only)."""
    actor = getattr(request, "actor", {}) or {}
    if actor.get("role") != "admin":
        return JsonResponse({'error': 'Forbidden'}, status=403)
    sql = """
    SELECT
      t.team_ID,
      t.name AS team_name,
      u.user_ID,
      u.user_name,
      p.position,
      p.canPlay,
      p.contract_date,
      p.contract_end_date,
      pit.jersey_number
    FROM team t
    LEFT JOIN player_in_team pit ON pit.team_ID = t.team_ID
    LEFT JOIN player p ON p.user_ID = pit.player_ID
    LEFT JOIN user u ON u.user_ID = p.user_ID
    ORDER BY t.name, u.user_name;
    """
    rows = execute_query(sql)
    return JsonResponse({'teams': rows}, safe=False)
