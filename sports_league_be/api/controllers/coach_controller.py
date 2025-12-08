import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.coach_model import CoachModel
import uuid


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def dashboard(request):
    return JsonResponse({
        'message': 'Welcome to Coach Dashboard',
        'actor': request.actor
    })


# 1) Squad listing for the coach's own team
def squad(request):
    actor = getattr(request, "actor", {}) or {}
    coach_id = actor.get("id") or actor.get("user_id")
    if not coach_id:
        return JsonResponse({"error": "Missing coach id in token"}, status=401)

    rows = CoachModel.get_squad(coach_id)
    return JsonResponse({"players": rows}, safe=False)


# 2) Transfer offers
@csrf_exempt
def transfers(request):
    actor = getattr(request, "actor", {}) or {}
    coach_id = actor.get("id") or actor.get("user_id")
    if not coach_id:
        return JsonResponse({"error": "Missing coach id in token"}, status=401)

    if request.method == "GET":
        player_id = request.GET.get("player_ID") or request.GET.get("player_id")
        rows = CoachModel.get_transfer_offers(coach_id, player_id)
        return JsonResponse({"offers": rows}, safe=False)

    if request.method == "POST":
        data = parse_body(request)
        player_id = data.get("player_ID") or data.get("player_id")
        fee = data.get("fee")
        contract_date = data.get("contract_date")
        offered_end = data.get("offered_contract_end_date")
        if not (player_id and contract_date and offered_end):
            return JsonResponse({"error": "player_ID, contract_date, offered_contract_end_date are required"}, status=400)
        try:
            fee_val = float(fee or 0)
            if fee_val < 0:
                raise ValueError("Fee must be non-negative")
        except Exception:
            return JsonResponse({"error": "Fee must be numeric and non-negative"}, status=400)
        offer_id = data.get("offer_ID") or data.get("offer_id") or uuid.uuid4().hex[:8]

        sql = """
        INSERT INTO transfer_offer (offer_ID, player_ID, coach_ID, fee, contract_date, offered_contract_end_date)
        VALUES (%s, %s, %s, %s, %s, %s)
        """
        try:
            CoachModel.create_transfer_offer(offer_id, player_id, coach_id, fee_val, contract_date, offered_end)
            return JsonResponse({"message": "Offer created", "offer_ID": offer_id}, status=201)
        except Exception as e:
            return JsonResponse({"error": f"Failed to create offer: {e}"}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)


# 3) Trainings and rosters
def trainings(request):
    # simple list, optionally filter by season
    season = request.GET.get("season")
    rows = CoachModel.get_trainings(season)
    return JsonResponse({"trainings": rows}, safe=False)


@csrf_exempt
def training_roster(request, training_id: str):
    if request.method == "POST":
        data = parse_body(request)
        player_ids = data.get("player_ids") or []
        if not isinstance(player_ids, list) or not player_ids:
            return JsonResponse({"error": "player_ids list is required"}, status=400)
        try:
            CoachModel.add_training_roster(training_id, player_ids)
            return JsonResponse({"message": "Players added to roster"})
        except Exception as e:
            return JsonResponse({"error": f"Failed to add to roster: {e}"}, status=500)

    if request.method == "PUT":
        data = parse_body(request)
        player_id = data.get("player_ID") or data.get("player_id")
        attended = bool(data.get("attended"))
        if not player_id:
            return JsonResponse({"error": "player_ID is required"}, status=400)
        try:
            CoachModel.update_training_attendance(training_id, player_id, attended)
            return JsonResponse({"message": "Attendance updated"})
        except Exception as e:
            return JsonResponse({"error": f"Failed to update attendance: {e}"}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)


# 4) Medical approval (optional table)
@csrf_exempt
def medical_request(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    data = parse_body(request)
    player_id = data.get("player_ID") or data.get("player_id")
    target = data.get("target_id")  # match_id or training_id reference
    reason = data.get("reason") or "Clearance request"
    if not player_id or not target:
        return JsonResponse({"error": "player_ID and target_id are required"}, status=400)

    if not CoachModel.player_is_injured(player_id):
        return JsonResponse({"error": "Player is not marked injured"}, status=400)

    if not CoachModel.medical_table_exists():
        return JsonResponse({"error": "medical_approval table not present"}, status=400)

    try:
        CoachModel.create_medical_request(player_id, target, reason)
        return JsonResponse({"message": "Medical approval requested"})
    except Exception as e:
        return JsonResponse({"error": f"Failed to create medical request: {e}"}, status=500)
