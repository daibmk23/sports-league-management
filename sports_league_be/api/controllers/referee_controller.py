import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.referee_model import RefereeModel


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def _get_referee_id(request):
    """Get referee_id from the authenticated user."""
    actor = getattr(request, "actor", {}) or {}
    user_id = actor.get("id") or actor.get("user_id")
    if not user_id:
        return None
    referee = RefereeModel.get_referee_by_user(user_id)
    # referee table uses user_ID as primary key, no separate referee_ID
    return referee['user_ID'] if referee else None


def dashboard(request):
    """Referee dashboard with today's match info."""
    ref_id = _get_referee_id(request)
    if not ref_id:
        return JsonResponse({"error": "Referee not found"}, status=404)
    
    todays_match = RefereeModel.get_todays_match(ref_id)
    upcoming_matches = RefereeModel.get_matches(ref_id, status='scheduled')
    
    return JsonResponse({
        'message': 'Welcome to Referee Dashboard',
        'actor': request.actor,
        'todays_match': todays_match,
        'upcoming_matches': upcoming_matches[:5] if upcoming_matches else []
    })


def matches(request):
    """List matches assigned to the logged-in referee."""
    ref_id = _get_referee_id(request)
    if not ref_id:
        return JsonResponse({"error": "Referee not found"}, status=404)
    
    season = request.GET.get("season")
    status = request.GET.get("status")
    
    rows = RefereeModel.get_matches(ref_id, season, status)
    return JsonResponse({"matches": rows})


def todays_match(request):
    """Get today's match for the referee."""
    ref_id = _get_referee_id(request)
    if not ref_id:
        return JsonResponse({"error": "Referee not found"}, status=404)
    
    match = RefereeModel.get_todays_match(ref_id)
    if not match:
        return JsonResponse({"message": "No match scheduled for today"})
    
    return JsonResponse({"match": match})


def match_detail(request, match_id: str):
    """Match details: info, rosters, events."""
    detail = RefereeModel.get_match_detail(match_id)
    return JsonResponse(detail)


def match_players(request, match_id: str):
    """Get players in the match roster for event recording."""
    players = RefereeModel.get_match_roster_players(match_id)
    return JsonResponse({"players": players})


@csrf_exempt
def start_match(request, match_id: str):
    """Start the match (change status to in_progress)."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    
    ref_id = _get_referee_id(request)
    if not ref_id:
        return JsonResponse({"error": "Referee not found"}, status=404)
    
    try:
        result = RefereeModel.start_match(match_id, ref_id)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed to start match: {e}"}, status=500)


@csrf_exempt
def record_goal(request, match_id: str):
    """Record a goal event with minute and optional assist."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    
    ref_id = _get_referee_id(request)
    if not ref_id:
        return JsonResponse({"error": "Referee not found"}, status=404)
    
    data = parse_body(request)
    player_id = data.get("player_id")
    minute = data.get("minute")
    assist_player_id = data.get("assist_player_id")
    
    if not player_id:
        return JsonResponse({"error": "player_id is required"}, status=400)
    if minute is None:
        return JsonResponse({"error": "minute is required"}, status=400)
    
    try:
        minute = int(minute)
        if minute < 0 or minute > 120:
            return JsonResponse({"error": "minute must be between 0 and 120"}, status=400)
    except (ValueError, TypeError):
        return JsonResponse({"error": "minute must be a valid number"}, status=400)
    
    try:
        result = RefereeModel.record_goal(match_id, player_id, minute, ref_id, assist_player_id)
        return JsonResponse(result, status=201)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed to record goal: {e}"}, status=500)


@csrf_exempt
def record_card(request, match_id: str):
    """Record a card event (Yellow, Red, Yellow-Red) with minute."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    
    data = parse_body(request)
    player_id = data.get("player_id") or data.get("player_ID")
    card_type = data.get("card_type")
    minute = data.get("minute")
    reason = data.get("reason")
    
    if not player_id:
        return JsonResponse({"error": "player_id is required"}, status=400)
    if not card_type:
        return JsonResponse({"error": "card_type is required"}, status=400)
    if card_type not in ["Yellow", "Red", "Yellow-Red"]:
        return JsonResponse({"error": "card_type must be Yellow, Red, or Yellow-Red"}, status=400)
    if minute is None:
        return JsonResponse({"error": "minute is required"}, status=400)
    
    try:
        minute = int(minute)
        if minute < 0 or minute > 120:
            return JsonResponse({"error": "minute must be between 0 and 120"}, status=400)
    except (ValueError, TypeError):
        return JsonResponse({"error": "minute must be a valid number"}, status=400)
    
    try:
        result = RefereeModel.record_card(match_id, player_id, card_type, minute, reason)
        return JsonResponse(result, status=201)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed to record card: {e}"}, status=500)


@csrf_exempt
def record_injury(request, match_id: str):
    """Record an injury event."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    
    data = parse_body(request)
    player_id = data.get("player_id")
    minute = data.get("minute")
    injury_type = data.get("injury_type")
    severity = data.get("severity")
    recovery_days = data.get("recovery_days")
    
    if not player_id:
        return JsonResponse({"error": "player_id is required"}, status=400)
    if minute is None:
        return JsonResponse({"error": "minute is required"}, status=400)
    if not injury_type:
        return JsonResponse({"error": "injury_type is required"}, status=400)
    if not severity:
        return JsonResponse({"error": "severity is required"}, status=400)
    if severity not in ["minor", "moderate", "severe"]:
        return JsonResponse({"error": "severity must be minor, moderate, or severe"}, status=400)
    if not recovery_days:
        return JsonResponse({"error": "recovery_days is required"}, status=400)
    
    try:
        minute = int(minute)
        recovery_days = int(recovery_days)
    except (ValueError, TypeError):
        return JsonResponse({"error": "minute and recovery_days must be valid numbers"}, status=400)
    
    try:
        result = RefereeModel.record_injury(match_id, player_id, minute, injury_type, severity, recovery_days)
        return JsonResponse(result, status=201)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed to record injury: {e}"}, status=500)


@csrf_exempt
def end_match(request, match_id: str):
    """End the match and finalize results."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    
    ref_id = _get_referee_id(request)
    if not ref_id:
        return JsonResponse({"error": "Referee not found"}, status=404)
    
    try:
        result = RefereeModel.end_match(match_id, ref_id)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed to end match: {e}"}, status=500)
