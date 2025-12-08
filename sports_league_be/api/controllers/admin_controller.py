import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.match_model import MatchModel
from api.models.team_model import TeamModel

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
            created_id = MatchModel.create_match(data)
            coach_rows = TeamModel.get_coaches_for_teams([data.get("host_team_ID"), data.get("away_team_ID")])
            coach_names = [r.get("coach_name") for r in coach_rows if r.get("coach_name")]
            return JsonResponse({'message': 'Match created', 'match_id': created_id, 'coaches_notified': coach_names}, status=201)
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
    rows = TeamModel.get_teams_with_roster()
    return JsonResponse({'teams': rows}, safe=False)

def players(request):
    """List all players with their current team (if any)."""
    rows = TeamModel.get_players_with_team()
    return JsonResponse({'players': rows}, safe=False)

def referees(request):
    """List all referees."""
    rows = TeamModel.get_referees()
    return JsonResponse({'referees': rows}, safe=False)

@csrf_exempt
def assign_player_team(request):
    """Assign a player to a team (upsert jersey)."""
    if request.method != "POST":
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    actor = getattr(request, "actor", {}) or {}
    if actor.get("role") != "admin":
        return JsonResponse({'error': 'Forbidden'}, status=403)
    data = parse_body(request)
    player_id = data.get("player_ID") or data.get("player_id")
    team_id = data.get("team_ID") or data.get("team_id")
    jersey = data.get("jersey_number")
    contract_date = data.get("contract_date")
    contract_end_date = data.get("contract_end_date")
    if not player_id or not team_id:
        return JsonResponse({'error': 'player_id and team_id are required'}, status=400)
    try:
        TeamModel.assign_player(player_id, team_id, jersey, contract_date, contract_end_date)
        return JsonResponse({'message': 'Player assigned'})
    except Exception as e:
        return JsonResponse({'error': f'Failed to assign player: {e}'}, status=500)
