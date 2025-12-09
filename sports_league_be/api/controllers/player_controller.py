import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.player_model import PlayerModel


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def _get_player_id(request):
    actor = getattr(request, "actor", {}) or {}
    return actor.get("id") or actor.get("user_id")


def dashboard(request):
    """Player dashboard with profile and alerts."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    profile = PlayerModel.get_profile(player_id)
    alerts = PlayerModel.get_alerts(player_id)

    return JsonResponse({
        'message': 'Welcome to Player Dashboard',
        'profile': profile,
        'alerts': alerts
    })


def profile(request):
    """Get player profile."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    profile = PlayerModel.get_profile(player_id)
    return JsonResponse({"profile": profile})


def stats(request):
    """Get player statistics."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    season = request.GET.get("season")
    stats = PlayerModel.get_stats(player_id, season)
    return JsonResponse({"stats": stats})


def match_stats(request):
    """Get match-by-match statistics."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    stats = PlayerModel.get_match_stats(player_id)
    return JsonResponse({"match_stats": stats})


def injuries(request):
    """Get injury history."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    injuries = PlayerModel.get_injuries(player_id)
    return JsonResponse({"injuries": injuries})


def cards(request):
    """Get card history."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    cards = PlayerModel.get_cards(player_id)
    return JsonResponse({"cards": cards})


def fixtures(request):
    """Get team fixtures."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    fixtures = PlayerModel.get_fixtures(player_id)
    return JsonResponse({"fixtures": fixtures})


def standings(request):
    """Get league standings."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    standings = PlayerModel.get_standings(player_id)
    return JsonResponse({"standings": standings})


def training_invitations(request):
    """Get pending training invitations."""
    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    invitations = PlayerModel.get_training_invitations(player_id)
    return JsonResponse({"invitations": invitations})


@csrf_exempt
def respond_training(request, participation_id: str):
    """Respond to training invitation."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    player_id = _get_player_id(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    response = data.get("response")

    if not response:
        return JsonResponse({"error": "response required"}, status=400)

    try:
        result = PlayerModel.respond_to_training(player_id, participation_id, response)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)
