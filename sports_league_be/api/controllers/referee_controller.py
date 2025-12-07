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
    filters = ""
    params = [ref_id]
    if season:
        filters = "AND m.season = %s"
        params.append(season)
    sql = f"""
    SELECT
        m.match_id,
        m.week,
        m.season,
        m.leagueID,
        m.host_team_score,
        m.away_team_score,
        CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')) AS match_date,
        th.name AS host_team,
        ta.name AS away_team
    FROM direct d
    JOIN `match` m ON m.match_id = d.match_id
    JOIN team th ON th.team_ID = m.host_team_ID
    JOIN team ta ON ta.team_ID = m.away_team_ID
    WHERE d.referee_ID = %s {filters}
    ORDER BY m.week;
    """
    rows = execute_query(sql, params)
    return JsonResponse({"matches": rows}, safe=False)


def match_detail(request, match_id: str):
    """Match details: info, roster stats, cards."""
    info_sql = """
    SELECT
        m.match_id,
        m.week,
        m.season,
        m.leagueID,
        m.host_team_score,
        m.away_team_score,
        CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')) AS match_date,
        th.name AS host_team,
        ta.name AS away_team
    FROM `match` m
    JOIN team th ON th.team_ID = m.host_team_ID
    JOIN team ta ON ta.team_ID = m.away_team_ID
    WHERE m.match_id = %s
    """
    roster_sql = """
    SELECT
        mrp.match_id,
        p.user_ID,
        u.user_name,
        p.position,
        s.goal,
        s.assist,
        s.pass,
        s.corner,
        s.throw_in
    FROM match_roster_player mrp
    JOIN player p ON p.user_ID = mrp.player_ID
    JOIN user u ON u.user_ID = p.user_ID
    LEFT JOIN statistic s ON s.statistic_ID = mrp.statistic_ID
    WHERE mrp.match_id = %s
    """
    cards_sql = """
    SELECT
        pch.card_ID,
        pch.player_ID,
        u.user_name,
        pch.card_type
    FROM player_card_history pch
    JOIN user u ON u.user_ID = pch.player_ID
    WHERE pch.match_id = %s
    """
    info = execute_query(info_sql, [match_id])
    roster = execute_query(roster_sql, [match_id])
    cards = execute_query(cards_sql, [match_id])
    return JsonResponse({
        "match": info[0] if info else None,
        "roster": roster,
        "cards": cards
    })


@csrf_exempt
def record_goal(request, match_id: str):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    data = parse_body(request)
    team_side = (data.get("team") or "").lower()
    if team_side not in ["host", "away"]:
        return JsonResponse({"error": "team must be 'host' or 'away'"}, status=400)
    column = "host_team_score" if team_side == "host" else "away_team_score"
    with connection.cursor() as cursor:
        try:
            cursor.execute(f"UPDATE `match` SET {column} = {column} + 1 WHERE match_id = %s", [match_id])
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
    card_id = uuid.uuid4().hex[:8]
    try:
        execute_query(
            "INSERT INTO player_card_history (card_ID, player_ID, match_id, card_type) VALUES (%s, %s, %s, %s)",
            [card_id, player_id, match_id, card_type],
        )
        return JsonResponse({"message": "Card recorded", "card_ID": card_id}, status=201)
    except Exception as e:
        return JsonResponse({"error": f"Failed to record card: {e}"}, status=500)
