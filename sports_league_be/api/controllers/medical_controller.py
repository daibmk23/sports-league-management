import json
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
        'message': 'Welcome to Medical Staff Dashboard',
        'actor': request.actor
    })


def _staff_team(request):
    actor = getattr(request, "actor", {}) or {}
    sid = actor.get("id") or actor.get("user_id")
    if not sid:
        return None, None
    row = execute_query("SELECT team_ID, year_of_experience FROM medical_staff WHERE user_ID = %s", [sid])
    if row:
        return row[0].get("team_ID"), row[0].get("year_of_experience", 0)
    return None, None


def injuries(request):
    staff_id = getattr(request, "actor", {}).get("id") or getattr(request, "actor", {}).get("user_id")
    team_id, _ = _staff_team(request)
    if not staff_id or not team_id:
        return JsonResponse({"error": "Unauthorized or no team assigned"}, status=401)
    sql = """
    SELECT
        ih.user_ID,
        ih.injury_ID,
        ih.severity,
        ih.recovery_time,
        ih.injury_start_date,
        ih.match_id,
        u.user_name AS player_name,
        p.nationality,
        p.canPlay
    FROM injury_history ih
    JOIN player p ON p.user_ID = ih.user_ID
    JOIN user u ON u.user_ID = ih.user_ID
    JOIN player_in_team pit ON pit.player_ID = ih.user_ID
    WHERE pit.team_ID = %s AND ih.recovery_time > 0
    ORDER BY ih.injury_start_date DESC;
    """
    rows = execute_query(sql, [team_id])
    return JsonResponse({"injuries": rows}, safe=False)


@csrf_exempt
def treat_injury(request):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    team_id, exp = _staff_team(request)
    if not team_id:
        return JsonResponse({"error": "Unauthorized or no team assigned"}, status=401)
    data = parse_body(request)
    player_id = data.get("player_ID") or data.get("player_id")
    injury_id = data.get("injury_ID") or data.get("injury_id")
    if not player_id or injury_id is None:
        return JsonResponse({"error": "player_ID and injury_ID are required"}, status=400)
    try:
        exp_val = int(exp or 0)
        decrement = max(exp_val // 2, 1)
        with connection.cursor() as cursor:
            cursor.execute(
                """
                UPDATE injury_history
                SET recovery_time = GREATEST(recovery_time - %s, 0),
                    severity = CASE WHEN recovery_time - %s <= 0 THEN 'Recovered' ELSE severity END
                WHERE user_ID = %s AND injury_ID = %s
                """,
                [decrement, decrement, player_id, injury_id],
            )
        return JsonResponse({"message": "Treatment applied", "decrement": decrement})
    except Exception as e:
        return JsonResponse({"error": f"Failed to treat injury: {e}"}, status=500)


def approvals(request):
    # List pending approvals if table exists
    exists = execute_query(
        "SELECT COUNT(*) AS cnt FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'medical_approval'"
    )
    if not exists or exists[0]["cnt"] == 0:
        return JsonResponse({"approvals": []})

    rows = execute_query(
        """
        SELECT ma.approval_ID, ma.player_ID, u.user_name AS player_name,
               ma.injury_ID, ma.match_id, ma.training_ID, ma.coach_ID,
               ma.approved, ma.note
        FROM medical_approval ma
        JOIN user u ON u.user_ID = ma.player_ID
        WHERE ma.approved = FALSE OR ma.approved IS NULL
        ORDER BY ma.approval_ID DESC
        """
    )
    return JsonResponse({"approvals": rows}, safe=False)


@csrf_exempt
def approve(request, approval_id: str):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    staff_id = getattr(request, "actor", {}).get("id") or getattr(request, "actor", {}).get("user_id")
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)
    try:
        execute_query(
            "UPDATE medical_approval SET approved = TRUE, staff_ID = %s WHERE approval_ID = %s",
            [staff_id, approval_id],
        )
        return JsonResponse({"message": "Approval recorded"})
    except Exception as e:
        return JsonResponse({"error": f"Failed to approve: {e}"}, status=500)
