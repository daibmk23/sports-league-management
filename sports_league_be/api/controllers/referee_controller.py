import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.referee_model import RefereeModel


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def dashboard(request):
    return JsonResponse({
        'message': 'Welcome to Referee Dashboard',
        'actor': request.actor
    })


def matches(request):
    """List matches assigned to the logged-in referee."""
    actor = getattr(request, "actor", {}) or {}
    ref_id = actor.get("id") or actor.get("user_id")
    if not ref_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)
    season = request.GET.get("season")
    rows = RefereeModel.get_matches(ref_id, season)
    return JsonResponse({"matches": rows}, safe=False)


def match_detail(request, match_id: str):
    """Match details: info, roster stats, cards."""
    detail = RefereeModel.get_match_detail(match_id)
    return JsonResponse(detail)


@csrf_exempt
def record_goal(request, match_id: str):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    data = parse_body(request)
    team_side = (data.get("team") or "").lower()
    if team_side not in ["host", "away"]:
        return JsonResponse({"error": "team must be 'host' or 'away'"}, status=400)
    column = "host_team_score" if team_side == "host" else "away_team_score"
    try:
        RefereeModel.increment_score(match_id, column)
        return JsonResponse({"message": "Goal recorded"})
    except Exception as e:
        return JsonResponse({"error": f"Failed to record goal: {e}"}, status=500)


@csrf_exempt
def record_card(request, match_id: str):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    data = parse_body(request)
    player_id = data.get("player_ID") or data.get("player_id")
    card_type = data.get("card_type")
    if card_type not in ["Yellow", "Red", "Yellow-Red"]:
        return JsonResponse({"error": "card_type must be Yellow, Red, or Yellow-Red"}, status=400)
    if not player_id:
        return JsonResponse({"error": "player_ID is required"}, status=400)
    try:
        card_id = RefereeModel.record_card(match_id, player_id, card_type)
        return JsonResponse({"message": "Card recorded", "card_ID": card_id}, status=201)
    except Exception as e:
        return JsonResponse({"error": f"Failed to record card: {e}"}, status=500)
