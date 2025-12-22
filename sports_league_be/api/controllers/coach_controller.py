"""
Coach Controller
Handles all coach endpoints: squad, transfers, lineups, training.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from api.models import CoachModel
from api.middleware.auth_middleware import require_role


# =====================================================
# DASHBOARD
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def dashboard(request):
    """
    Coach dashboard.
    GET /api/coach/dashboard
    """
    try:
        user = request.user
        coach = CoachModel.get_coach_by_user_id(user['user_ID'])
        
        if not coach:
            return JsonResponse({'error': 'Coach profile not found'}, status=404)
        
        # Get upcoming fixtures
        fixtures, _ = CoachModel.get_team_fixtures(user['user_ID'])
        
        # Get squad for player count
        squad = CoachModel.get_squad(coach['team_ID'])
        
        # Get coach statistics including win rate
        stats, _ = CoachModel.get_coach_stats(user['user_ID'])
        
        return JsonResponse({
            'coach': {
                'coach_ID': coach['coach_ID'],
                'user_ID': coach['user_ID'],
                'team_ID': coach['team_ID'],
                'team_name': coach['team_name'],
                'league_ID': coach['league_ID'],
                'league_name': coach['league_name'],
                'budget': float(coach['budget']) if coach['budget'] else 0,
                'years_of_experience': coach.get('years_of_experience', 0)
            },
            'team_budget': float(coach['budget']) if coach['budget'] else 0,
            'squad_count': len(squad) if squad else 0,
            'statistics': stats or {},
            'upcoming_fixtures': fixtures[:5] if fixtures else []
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# SQUAD MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_squad(request):
    """
    Get team squad.
    GET /api/coach/squad
    """
    try:
        user = request.user
        coach = CoachModel.get_coach_by_user_id(user['user_ID'])
        
        if not coach:
            return JsonResponse({'error': 'Coach profile not found'}, status=404)
        
        squad = CoachModel.get_squad(coach['team_ID'])
        
        return JsonResponse({'squad': squad})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def release_player(request, player_id):
    """
    Release a player from the team.
    POST /api/coach/players/<player_id>/release
    """
    try:
        user = request.user
        result, error = CoachModel.release_player(user['user_ID'], player_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TRANSFER MARKET
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_market(request):
    """
    Get market listings with optional filters.
    GET /api/coach/market?league_id=xxx&position=xxx&min_age=18&max_age=35&nationality=xxx&min_wage=0&max_wage=100000&contract_expiry_year=2026
    """
    try:
        # Parse query parameters
        league_id = request.GET.get('league_id')
        position = request.GET.get('position')
        nationality = request.GET.get('nationality')
        
        # Parse numeric parameters
        min_age = None
        max_age = None
        min_wage = None
        max_wage = None
        contract_expiry_year = None
        
        if request.GET.get('min_age'):
            try:
                min_age = int(request.GET.get('min_age'))
            except ValueError:
                pass
        
        if request.GET.get('max_age'):
            try:
                max_age = int(request.GET.get('max_age'))
            except ValueError:
                pass
        
        if request.GET.get('min_wage'):
            try:
                min_wage = float(request.GET.get('min_wage'))
            except ValueError:
                pass
        
        if request.GET.get('max_wage'):
            try:
                max_wage = float(request.GET.get('max_wage'))
            except ValueError:
                pass
        
        if request.GET.get('contract_expiry_year'):
            try:
                contract_expiry_year = int(request.GET.get('contract_expiry_year'))
            except ValueError:
                pass
        
        listings = CoachModel.get_market_listings(
            league_id=league_id,
            position=position,
            min_age=min_age,
            max_age=max_age,
            nationality=nationality,
            min_wage=min_wage,
            max_wage=max_wage,
            contract_expiry_year=contract_expiry_year
        )
        
        return JsonResponse({'listings': listings})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def list_player(request, player_id):
    """
    List a player for sale.
    POST /api/coach/players/<player_id>/list
    Body: { "asking_price": float }
    """
    try:
        data = json.loads(request.body)
        asking_price = data.get('asking_price')
        
        if not asking_price:
            return JsonResponse({'error': 'asking_price required'}, status=400)
        
        user = request.user
        result, error = CoachModel.list_player_for_sale(user['user_ID'], player_id, asking_price)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST", "DELETE"])
@require_role(['coach'])
def unlist_player(request, player_id):
    """
    Remove a player from market.
    DELETE /api/coach/players/<player_id>/list
    """
    try:
        user = request.user
        result, error = CoachModel.remove_player_from_market(user['user_ID'], player_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def make_offer(request):
    """
    Make a transfer offer.
    POST /api/coach/offers
    Body: {
        "listing_ID": string (optional, for listed players),
        "player_ID": string (required for free agents),
        "offered_price": float,
        "offered_wage": float,
        "contract_end_day": int,
        "contract_end_month": int,
        "contract_end_year": int
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = CoachModel.make_offer(
            user['user_ID'],
            listing_id=data.get('listing_ID'),
            player_id=data.get('player_ID'),
            offered_price=data.get('offered_price', 0),
            offered_wage=data.get('offered_wage', 0),
            contract_end_day=data.get('contract_end_day'),
            contract_end_month=data.get('contract_end_month'),
            contract_end_year=data.get('contract_end_year')
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def accept_offer(request, offer_id):
    """
    Accept or reject a transfer offer (as seller).
    POST /api/coach/offers/<offer_id>/accept or /respond
    Body: { "accept": boolean }
    """
    try:
        user = request.user
        
        # Parse the request body to check if accepting or rejecting
        try:
            data = json.loads(request.body)
            accept = data.get('accept', True)  # Default to True for backward compatibility
        except (json.JSONDecodeError, TypeError):
            accept = True  # Default to accept if no body provided
        
        if accept:
            result, error = CoachModel.accept_offer_as_seller(user['user_ID'], offer_id)
        else:
            result, error = CoachModel.reject_offer_as_seller(user['user_ID'], offer_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_incoming_offers(request):
    """
    Get all pending offers on players this coach has listed for sale.
    GET /api/coach/offers/incoming
    """
    try:
        user = request.user
        offers, error = CoachModel.get_incoming_offers(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'offers': offers})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_outgoing_offers(request):
    """
    Get all pending offers this coach has made (as buyer).
    GET /api/coach/offers/outgoing
    """
    try:
        user = request.user
        offers, error = CoachModel.get_my_outgoing_offers(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'offers': offers})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def cancel_offer(request, offer_id):
    """
    Cancel an offer that this coach's team has made (as buyer).
    POST /api/coach/offers/<offer_id>/cancel
    """
    try:
        user = request.user
        result, error = CoachModel.cancel_my_offer(user['user_ID'], offer_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TRANSFER ACTIVITIES
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_my_activities(request):
    """
    Get marketplace activity history for this coach.
    GET /api/coach/activities?category=bought|sold
    """
    try:
        user = request.user
        category = request.GET.get('category')  # 'bought', 'sold', or None
        
        result, error = CoachModel.get_my_activities(user['user_ID'], category)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def mark_activities_read(request):
    """
    Mark all activities as read for this coach.
    POST /api/coach/activities/read
    """
    try:
        user = request.user
        CoachModel.mark_activities_read(user['user_ID'])
        return JsonResponse({'success': True})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_transfer_window_status(request):
    """
    Get transfer window status for this coach's league.
    GET /api/coach/transfer-status
    """
    try:
        user = request.user
        result, error = CoachModel.get_transfer_window_status(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# LINEUP MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_available_for_lineup(request, match_id):
    """
    Get players available for match lineup.
    GET /api/coach/matches/<match_id>/available
    """
    try:
        user = request.user
        result, error = CoachModel.get_available_players_for_lineup(user['user_ID'], match_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def submit_lineup(request, match_id):
    """
    Submit lineup for a match.
    POST /api/coach/matches/<match_id>/lineup
    Body: { "player_ids": [string, string, string, string, string] }
    """
    try:
        data = json.loads(request.body)
        player_ids = data.get('player_ids', [])
        
        user = request.user
        result, error = CoachModel.submit_lineup(user['user_ID'], match_id, player_ids)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_lineup(request, match_id):
    """
    Get lineup for a match.
    GET /api/coach/matches/<match_id>/lineup
    """
    try:
        user = request.user
        result, error = CoachModel.get_match_lineup(user['user_ID'], match_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def request_medical_approval(request):
    """
    Request medical approval for injured player.
    POST /api/coach/medical-approval
    Body: { "player_ID": string, "match_ID": string }
    """
    try:
        data = json.loads(request.body)
        player_id = data.get('player_ID')
        match_id = data.get('match_ID')
        
        if not player_id or not match_id:
            return JsonResponse({'error': 'player_ID and match_ID required'}, status=400)
        
        user = request.user
        result, error = CoachModel.request_medical_approval(user['user_ID'], player_id, match_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# TRAINING
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_trainings(request):
    """
    Get all training sessions for the team.
    GET /api/coach/trainings
    """
    try:
        user = request.user
        trainings, error = CoachModel.get_trainings(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'trainings': trainings})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_training(request, training_id):
    """
    Get a specific training session with participants.
    GET /api/coach/trainings/<training_id>
    """
    try:
        user = request.user
        result, error = CoachModel.get_training(user['user_ID'], training_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def create_training(request):
    """
    Create a training session.
    POST /api/coach/trainings
    Body: {
        "training_day": int,
        "training_month": int,
        "training_year": int,
        "training_time": string (HH:MM),
        "training_type": string,
        "description": string,
        "duration_minutes": int,
        "player_ids": [string, ...]
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = CoachModel.create_training(
            user['user_ID'],
            training_day=data.get('training_day'),
            training_month=data.get('training_month'),
            training_year=data.get('training_year'),
            training_type=data.get('training_type'),
            description=data.get('description'),
            training_time=data.get('training_time', '10:00'),
            duration_minutes=data.get('duration_minutes', 90),
            player_ids=data.get('player_ids', [])
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result, status=201)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["PUT", "PATCH"])
@require_role(['coach'])
def update_training(request, training_id):
    """
    Update a training session.
    PUT /api/coach/trainings/<training_id>
    Body: {
        "training_day": int,
        "training_month": int,
        "training_year": int,
        "training_time": string,
        "training_type": string,
        "description": string,
        "duration_minutes": int
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = CoachModel.update_training(
            user['user_ID'],
            training_id,
            training_day=data.get('training_day'),
            training_month=data.get('training_month'),
            training_year=data.get('training_year'),
            training_time=data.get('training_time'),
            training_type=data.get('training_type'),
            description=data.get('description'),
            duration_minutes=data.get('duration_minutes')
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)



@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def invite_players_to_training(request, training_id):
    """
    Invite players to a training session.
    POST /api/coach/trainings/<training_id>/invite
    Body: { "player_ids": [string, ...] }
    """
    try:
        data = json.loads(request.body)
        player_ids = data.get('player_ids', [])
        
        if not player_ids:
            return JsonResponse({'error': 'player_ids required'}, status=400)
        
        user = request.user
        result, error = CoachModel.invite_players_to_training(user['user_ID'], training_id, player_ids)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["DELETE", "POST"])
@require_role(['coach'])
def remove_player_from_training(request, training_id, player_id):
    """
    Remove a player from a training session.
    DELETE /api/coach/trainings/<training_id>/players/<player_id>
    POST /api/coach/trainings/<training_id>/players/<player_id>/remove
    """
    try:
        user = request.user
        result, error = CoachModel.remove_player_from_training(user['user_ID'], training_id, player_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_training_stats(request):
    """
    Get training attendance stats.
    GET /api/coach/trainings/stats
    """
    try:
        user = request.user
        stats, error = CoachModel.get_training_stats(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'stats': stats})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# FIXTURES & STANDINGS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_fixtures(request):
    """
    Get team fixtures.
    GET /api/coach/fixtures or GET /api/coach/matches
    """
    try:
        user = request.user
        fixtures, error = CoachModel.get_team_fixtures(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        # Also return as 'matches' for frontend compatibility
        return JsonResponse({'fixtures': fixtures, 'matches': fixtures})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_standings(request):
    """
    Get league standings.
    GET /api/coach/standings
    """
    try:
        user = request.user
        standings, error = CoachModel.get_league_standings(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'standings': standings})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

# =====================================================
# CLEARANCE REQUESTS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_injured_players_for_clearance(request):
    """
    Get injured players that can have clearance requested.
    GET /api/coach/clearance/injured-players
    """
    try:
        user = request.user
        players, error = CoachModel.get_injured_players_for_clearance(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'players': players or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_matches_for_clearance(request):
    """
    Get upcoming matches for clearance request.
    GET /api/coach/clearance/matches
    """
    try:
        user = request.user
        matches, error = CoachModel.get_upcoming_matches_for_clearance(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'matches': matches or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['coach'])
def request_clearance(request):
    """
    Request clearance for an injured player for a specific match.
    POST /api/coach/clearance/request
    Body: { player_id, match_id, reason? }
    """
    try:
        user = request.user
        data = json.loads(request.body)
        
        player_id = data.get('player_id')
        match_id = data.get('match_id')
        reason = data.get('reason', '')
        
        if not player_id or not match_id:
            return JsonResponse({'error': 'player_id and match_id are required'}, status=400)
        
        result, error = CoachModel.request_clearance(user['user_ID'], player_id, match_id, reason)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['coach'])
def get_my_clearance_requests(request):
    """
    Get all clearance requests made by this coach.
    GET /api/coach/clearance/requests
    """
    try:
        user = request.user
        requests, error = CoachModel.get_my_clearance_requests(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'requests': requests or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)