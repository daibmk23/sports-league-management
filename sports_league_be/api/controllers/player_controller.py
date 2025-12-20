"""
Player Controller
Handles all player endpoints: profile, stats, transfers, training.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from api.models import PlayerModel
from api.middleware.auth_middleware import require_role


# =====================================================
# PROFILE & DASHBOARD
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def dashboard(request):
    """
    Player dashboard.
    GET /api/player/dashboard
    """
    try:
        user = request.user
        profile, error = PlayerModel.get_profile(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        # Get pending training invitations
        invitations, _ = PlayerModel.get_training_invitations(user['user_ID'])
        
        # Get pending transfer offers (if free agent)
        offers = []
        if not profile['player'].get('team_ID'):
            offers, _ = PlayerModel.get_pending_offers(user['user_ID'])
        
        return JsonResponse({
            'profile': profile,
            'training_invitations': invitations or [],
            'transfer_offers': offers or []
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_profile(request):
    """
    Get player profile.
    GET /api/player/profile
    """
    try:
        user = request.user
        profile, error = PlayerModel.get_profile(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(profile)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# STATISTICS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_statistics(request):
    """
    Get player statistics.
    GET /api/player/stats?season_id=xxx
    """
    try:
        user = request.user
        season_id = request.GET.get('season_id')
        
        stats, error = PlayerModel.get_my_statistics(user['user_ID'], season_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(stats)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_match_history(request):
    """
    Get player match history.
    GET /api/player/history?limit=20
    """
    try:
        user = request.user
        limit = int(request.GET.get('limit', 20))
        
        history, error = PlayerModel.get_match_history(user['user_ID'], limit)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'history': history})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TRANSFER OFFERS (FREE AGENT)
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_offers(request):
    """
    Get pending transfer offers (for free agents).
    GET /api/player/offers
    """
    try:
        user = request.user
        offers, error = PlayerModel.get_pending_offers(user['user_ID'])
        
        # If player is not a free agent, return empty offers instead of error
        if error and "not a free agent" in error:
            return JsonResponse({'offers': [], 'message': 'No transfer offers (you are currently with a team)'})
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'offers': offers or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['player'])
def respond_to_offer(request, offer_id):
    """
    Accept or reject a transfer offer.
    POST /api/player/offers/<offer_id>/respond
    Body: { "accept": boolean }
    """
    try:
        data = json.loads(request.body)
        accept = data.get('accept', False)
        
        user = request.user
        result, error = PlayerModel.respond_to_offer(user['user_ID'], offer_id, accept)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TRAINING
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_training_invitations(request):
    """
    Get pending training invitations.
    GET /api/player/training
    """
    try:
        user = request.user
        invitations, error = PlayerModel.get_training_invitations(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'invitations': invitations})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['player'])
def respond_to_training(request, participation_id):
    """
    Accept or decline a training invitation.
    POST /api/player/training/<participation_id>/respond
    Body: { "accept": boolean }
    """
    try:
        data = json.loads(request.body)
        accept = data.get('accept', False)
        
        user = request.user
        result, error = PlayerModel.respond_to_training(user['user_ID'], participation_id, accept)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# FIXTURES & STANDINGS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_fixtures(request):
    """
    Get team fixtures.
    GET /api/player/fixtures
    """
    try:
        user = request.user
        fixtures, error = PlayerModel.get_team_fixtures(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'fixtures': fixtures})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_standings(request):
    """
    Get league standings.
    GET /api/player/standings
    """
    try:
        user = request.user
        standings, error = PlayerModel.get_league_standings(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'standings': standings})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# MARKET STATUS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_market_status(request):
    """
    Get player's market status (if listed).
    GET /api/player/market-status
    """
    try:
        user = request.user
        status, error = PlayerModel.view_market_status(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(status)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TRAINING ATTENDANCE STATISTICS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_training_attendance_stats(request):
    """
    Get player's overall training attendance statistics.
    GET /api/player/training/stats
    """
    try:
        user = request.user
        stats, error = PlayerModel.get_training_attendance_stats(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'stats': stats})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# MARKETPLACE (Full Access for Free Agents)
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['player'])
def get_marketplace(request):
    """
    Get full marketplace status for player dashboard.
    GET /api/player/marketplace
    Returns different info based on player state:
    - Free agent: can see offers, set market value
    - Contracted: message to consult coach
    """
    try:
        user = request.user
        status, error = PlayerModel.get_marketplace_status(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(status)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['player'])
def set_market_value(request):
    """
    Set player's market value (free agents only).
    POST /api/player/market-value
    Body: { "market_value": float }
    """
    try:
        data = json.loads(request.body)
        market_value = data.get('market_value')
        
        if not market_value:
            return JsonResponse({'error': 'market_value required'}, status=400)
        
        user = request.user
        result, error = PlayerModel.set_market_value(user['user_ID'], float(market_value))
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['player'])
def accept_offer(request, offer_id):
    """
    Accept a marketplace offer (free agents only).
    POST /api/player/offers/<offer_id>/accept
    Validates off-season requirement.
    """
    try:
        user = request.user
        result, error = PlayerModel.accept_marketplace_offer(user['user_ID'], offer_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

