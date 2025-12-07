import json
import uuid
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.utils.db_utils import execute_query
from django.db import connection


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

    sql = """
    SELECT 
        u.user_ID,
        u.user_name,
        p.position,
        p.canPlay,
        p.height,
        p.weight,
        p.age,
        p.nationality,
        p.wage,
        p.contract_date,
        p.contract_end_date,
        pit.jersey_number,
        CASE WHEN ih.recovery_time IS NOT NULL AND ih.recovery_time > 0 THEN 'injured' ELSE 'available' END AS availability
    FROM coach c
    JOIN team t ON t.coach_ID = c.user_ID
    JOIN player_in_team pit ON pit.team_ID = t.team_ID
    JOIN player p ON p.user_ID = pit.player_ID
    JOIN user u ON u.user_ID = p.user_ID
    LEFT JOIN injury_history ih ON ih.user_ID = p.user_ID AND ih.recovery_time > 0
    WHERE c.user_ID = %s;
    """
    rows = execute_query(sql, [coach_id])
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
        if player_id:
            rows = execute_query(
                "SELECT * FROM transfer_offer WHERE player_ID = %s ORDER BY contract_date DESC",
                [player_id],
            )
        else:
            rows = execute_query(
                "SELECT * FROM transfer_offer WHERE coach_ID = %s ORDER BY contract_date DESC",
                [coach_id],
            )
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
            execute_query(sql, [offer_id, player_id, coach_id, fee_val, contract_date, offered_end])
            return JsonResponse({"message": "Offer created", "offer_ID": offer_id}, status=201)
        except Exception as e:
            return JsonResponse({"error": f"Failed to create offer: {e}"}, status=500)

    return JsonResponse({"error": "Method not allowed"}, status=405)


# 3) Trainings and rosters
def trainings(request):
    # simple list, optionally filter by season
    season = request.GET.get("season")
    params = []
    filter_sql = ""
    if season:
        filter_sql = "WHERE tr.season = %s"
        params.append(season)

    sql = f"""
    SELECT
        tr.training_ID,
        tr.type,
        tr.day,
        tr.month,
        tr.year,
        tr.week,
        tr.season,
        SUM(CASE WHEN tro.attended = TRUE THEN 1 ELSE 0 END) AS attended_count,
        COUNT(tro.player_ID) AS roster_size
    FROM training tr
    LEFT JOIN training_roster tro ON tro.training_ID = tr.training_ID
    {filter_sql}
    GROUP BY tr.training_ID, tr.type, tr.day, tr.month, tr.year, tr.week, tr.season
    ORDER BY tr.year, tr.month, tr.day;
    """
    rows = execute_query(sql, params)
    return JsonResponse({"trainings": rows}, safe=False)


@csrf_exempt
def training_roster(request, training_id: str):
    if request.method == "POST":
        data = parse_body(request)
        player_ids = data.get("player_ids") or []
        if not isinstance(player_ids, list) or not player_ids:
            return JsonResponse({"error": "player_ids list is required"}, status=400)
        try:
            with connection.cursor() as cursor:
                for pid in player_ids:
                    cursor.execute(
                        "INSERT INTO training_roster (player_ID, training_ID, attended) VALUES (%s, %s, %s)",
                        [pid, training_id, False],
                    )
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
            execute_query(
                "UPDATE training_roster SET attended = %s WHERE player_ID = %s AND training_ID = %s",
                [attended, player_id, training_id],
            )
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

    # ensure injured
    inj = execute_query(
        "SELECT user_ID FROM injury_history WHERE user_ID = %s AND recovery_time > 0 LIMIT 1",
        [player_id],
    )
    if not inj:
        return JsonResponse({"error": "Player is not marked injured"}, status=400)

    # check table existence
    exists = execute_query(
        "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'medical_approval'"
    )
    if not exists or exists[0]["cnt"] == 0:
        return JsonResponse({"error": "medical_approval table not present"}, status=400)

    try:
        execute_query(
            "INSERT INTO medical_approval (player_ID, target_id, reason) VALUES (%s, %s, %s)",
            [player_id, target, reason],
        )
        return JsonResponse({"message": "Medical approval requested"})
    except Exception as e:
        return JsonResponse({"error": f"Failed to create medical request: {e}"}, status=500)
