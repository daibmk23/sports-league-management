import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.admin_model import AdminModel


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def dashboard(request):
    """Admin dashboard with overview."""
    leagues = AdminModel.get_all_leagues()
    return JsonResponse({
        'message': 'Welcome to Admin Dashboard',
        'actor': request.actor,
        'leagues': leagues
    })


# ============================================
# LEAGUE MANAGEMENT
# ============================================

def leagues(request):
    """Get all leagues."""
    leagues = AdminModel.get_all_leagues()
    return JsonResponse({'leagues': leagues})


def league_detail(request, league_id: str):
    """Get league details."""
    league = AdminModel.get_league(league_id)
    if not league:
        return JsonResponse({'error': 'League not found'}, status=404)
    return JsonResponse({'league': league})


@csrf_exempt
def start_league(request, league_id: str):
    """Start the league and generate fixtures."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        result = AdminModel.start_league(league_id)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Failed to start league: {e}'}, status=500)


@csrf_exempt
def advance_day(request, league_id: str):
    """Advance the league by one day."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        result = AdminModel.advance_day(league_id)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Failed to advance day: {e}'}, status=500)


# ============================================
# FIXTURE MANAGEMENT
# ============================================

def fixtures(request, league_id: str):
    """Get all fixtures for a league."""
    fixtures = AdminModel.get_fixtures(league_id)
    return JsonResponse({'fixtures': fixtures})


def match_detail(request, match_id: str):
    """Get detailed match info."""
    detail = AdminModel.get_match_detail(match_id)
    if not detail['match']:
        return JsonResponse({'error': 'Match not found'}, status=404)
    return JsonResponse(detail)


# ============================================
# REFEREE MANAGEMENT
# ============================================

def referees(request, league_id: str):
    """Get all referees for a league."""
    referees = AdminModel.get_referees(league_id)
    return JsonResponse({'referees': referees})


def referees_all(request):
    """Get all referees across leagues."""
    referees = AdminModel.get_all_referees()
    return JsonResponse({'referees': referees})


@csrf_exempt
def assign_referee(request, match_id: str):
    """Assign a referee to a match."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    data = parse_body(request)
    referee_id = data.get('referee_id') or data.get('referee_ID')

    if not referee_id:
        return JsonResponse({'error': 'referee_id is required'}, status=400)

    try:
        result = AdminModel.assign_referee(match_id, referee_id)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Failed to assign referee: {e}'}, status=500)


# ============================================
# STANDINGS & TEAMS
# ============================================

def standings(request, league_id: str):
    """Get league standings."""
    standings = AdminModel.get_standings(league_id)
    return JsonResponse({'standings': standings})


def teams(request, league_id: str):
    """Get all teams with squads."""
    teams = AdminModel.get_teams(league_id)
    return JsonResponse({'teams': teams})


def app_state(request):
    """Return the global app state (system date)."""
    state = AdminModel.get_system_date()
    return JsonResponse({'app_state': state})


# ============================================
# PLAYER HISTORY
# ============================================

def player_card_history(request, player_id: str):
    """Get card history for a player."""
    history = AdminModel.get_player_card_history(player_id)
    return JsonResponse({'card_history': history})


def player_injury_history(request, player_id: str):
    """Get injury history for a player."""
    history = AdminModel.get_player_injury_history(player_id)
    return JsonResponse({'injury_history': history})


# ============================================
# TRANSFER WINDOW
# ============================================

@csrf_exempt
def transfer_window(request, league_id: str):
    """Open or close transfer window."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    data = parse_body(request)
    action = data.get('action')

    try:
        if action == 'open':
            result = AdminModel.open_transfer_window(league_id)
        elif action == 'close':
            result = AdminModel.close_transfer_window(league_id)
        else:
            return JsonResponse({'error': 'action must be "open" or "close"'}, status=400)
        return JsonResponse(result)
    except Exception as e:
        return JsonResponse({'error': f'Failed: {e}'}, status=500)


# ============================================
# MULTI-LEAGUE OPERATIONS
# ============================================

@csrf_exempt
def advance_all_leagues(request):
    """Advance all leagues by one day simultaneously."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        result = AdminModel.advance_all_leagues()
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Failed: {e}'}, status=500)


@csrf_exempt
def create_league(request):
    """Create a new league."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    data = parse_body(request)
    name = data.get('name')
    season = data.get('season')
    start_day = data.get('start_day', 1)
    start_month = data.get('start_month', 1)
    start_year = data.get('start_year', 2025)

    if not name or not season:
        return JsonResponse({'error': 'name and season are required'}, status=400)

    try:
        league_id = AdminModel.create_league(name, season, start_day, start_month, start_year)
        return JsonResponse({'message': 'League created', 'league_id': league_id}, status=201)
    except Exception as e:
        return JsonResponse({'error': f'Failed: {e}'}, status=500)


@csrf_exempt
def create_team(request):
    """Create a new team."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    data = parse_body(request)
    name = data.get('name')
    league_id = data.get('league_id')
    budget = data.get('budget', 5000000)

    if not name or not league_id:
        return JsonResponse({'error': 'name and league_id are required'}, status=400)

    try:
        team_id = AdminModel.create_team(name, league_id, budget)
        return JsonResponse({'message': 'Team created', 'team_id': team_id}, status=201)
    except Exception as e:
        return JsonResponse({'error': f'Failed: {e}'}, status=500)

