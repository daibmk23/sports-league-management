import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.coach_model import CoachModel


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def _get_coach_id(request):
    actor = getattr(request, "actor", {}) or {}
    return actor.get("id") or actor.get("user_id")


def dashboard(request):
    """Coach dashboard with team info."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    team_info = CoachModel.get_team_info(coach_id)
    return JsonResponse({
        'message': 'Welcome to Coach Dashboard',
        'actor': request.actor,
        'team': team_info
    })


# ============================================
# SQUAD
# ============================================

def squad(request):
    """Get squad with player status."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    players = CoachModel.get_squad(coach_id)
    return JsonResponse({"players": players})


# ============================================
# MARKET & TRANSFERS
# ============================================

def market(request):
    """Get market listings."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    listings = CoachModel.get_market_listings(coach_id)
    return JsonResponse({"listings": listings})


@csrf_exempt
def create_offer(request):
    """Create a transfer offer."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    listing_id = data.get("listing_id") or data.get("listing_ID")
    offered_price = data.get("offered_price")
    offered_wage = data.get("offered_wage")
    contract_end_date = data.get("contract_end_date")

    if not all([listing_id, offered_price, offered_wage, contract_end_date]):
        return JsonResponse({
            "error": "listing_id, offered_price, offered_wage, contract_end_date required"
        }, status=400)

    try:
        offer_id = CoachModel.create_transfer_offer(
            coach_id, listing_id, float(offered_price), 
            float(offered_wage), contract_end_date
        )
        return JsonResponse({"message": "Offer created", "offer_id": offer_id}, status=201)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


def my_offers(request):
    """Get coach's transfer offers."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    offers = CoachModel.get_my_offers(coach_id)
    return JsonResponse({"offers": offers})


@csrf_exempt
def release_player(request):
    """Release a player from the team."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    player_id = data.get("player_id") or data.get("player_ID")

    if not player_id:
        return JsonResponse({"error": "player_id required"}, status=400)

    try:
        result = CoachModel.release_player(coach_id, player_id)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


# ============================================
# TRAINING
# ============================================

def trainings(request):
    """Get all trainings."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    trainings = CoachModel.get_trainings(coach_id)
    return JsonResponse({"trainings": trainings})


@csrf_exempt
def create_training(request):
    """Create a training session."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    training_type = data.get("training_type")
    day = data.get("day")
    month = data.get("month")
    year = data.get("year")
    duration = data.get("duration", 90)
    description = data.get("description", "")
    player_ids = data.get("player_ids", [])

    if not all([training_type, day, month, year]):
        return JsonResponse({
            "error": "training_type, day, month, year required"
        }, status=400)

    try:
        training_id = CoachModel.create_training(
            coach_id, training_type, int(day), int(month), int(year),
            int(duration), description, player_ids
        )
        return JsonResponse({"message": "Training created", "training_id": training_id}, status=201)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


def training_participants(request, training_id: str):
    """Get training participants."""
    participants = CoachModel.get_training_participants(training_id)
    return JsonResponse({"participants": participants})


# ============================================
# MATCH LINEUP
# ============================================

def upcoming_matches(request):
    """Get upcoming matches."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    matches = CoachModel.get_upcoming_matches(coach_id)
    return JsonResponse({"matches": matches})


@csrf_exempt
def submit_lineup(request, match_id: str):
    """Submit match lineup."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    player_ids = data.get("player_ids", [])

    try:
        result = CoachModel.submit_lineup(coach_id, match_id, player_ids)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


@csrf_exempt
def request_medical(request):
    """Request medical approval for injured player."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    player_id = data.get("player_id") or data.get("player_ID")
    match_id = data.get("match_id") or data.get("match_ID")

    if not player_id or not match_id:
        return JsonResponse({"error": "player_id and match_id required"}, status=400)

    try:
        approval_id = CoachModel.request_medical_approval(coach_id, player_id, match_id)
        return JsonResponse({"message": "Approval requested", "approval_id": approval_id})
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


# ============================================
# FIXTURES & STANDINGS
# ============================================

def fixtures(request):
    """Get all fixtures."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    fixtures = CoachModel.get_fixtures(coach_id)
    return JsonResponse({"fixtures": fixtures})


def standings(request):
    """Get league standings."""
    coach_id = _get_coach_id(request)
    if not coach_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    standings = CoachModel.get_standings(coach_id)
    return JsonResponse({"standings": standings})


def match_events(request, match_id: str):
    """Get match events for completed match."""
    events = CoachModel.get_match_events(match_id)
    return JsonResponse({"events": events})
