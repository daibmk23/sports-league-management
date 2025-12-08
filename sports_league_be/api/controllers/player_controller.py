import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.player_model import PlayerModel


def _player_id_from_actor(request):
    actor = getattr(request, "actor", {}) or {}
    pid = actor.get("id") or actor.get("user_id")
    if not pid:
        return None
    return pid


def profile(request):
    """Profile & current team info for the logged-in player."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    profile = PlayerModel.get_profile(player_id)
    return JsonResponse({"profile": profile})


def stats(request):
    """Aggregate season statistics for the logged-in player."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)
    season = request.GET.get("season")
    stats = PlayerModel.get_stats(player_id, season)
    return JsonResponse({"stats": stats})


def incidents(request):
    """Cards, injuries, reports for the logged-in player."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = PlayerModel.get_incidents(player_id)
    return JsonResponse(data, safe=False)


def availability(request):
    """Return availability status and reason."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    result = PlayerModel.get_availability(player_id)
    return JsonResponse(result)
