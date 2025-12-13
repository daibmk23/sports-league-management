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
    GET /api/referee/matches?include_past=true
    """
    try:
        user = request.user
        include_past = request.GET.get('include_past', 'true').lower() == 'true'
        
        matches, error = RefereeModel.get_assigned_matches(user['user_ID'], include_past)
        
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
