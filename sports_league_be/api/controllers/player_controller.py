import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.utils.db_utils import execute_query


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

    sql = """
    SELECT
        u.user_ID,
        u.user_name,
        p.position,
        p.age,
        p.nationality,
        p.wage,
        p.contract_date,
        p.contract_end_date,
        p.canPlay,
        t.team_ID,
        t.name AS team_name,
        pit.jersey_number
    FROM user u
    JOIN player p ON p.user_ID = u.user_ID
    LEFT JOIN player_in_team pit ON pit.player_ID = p.user_ID
    LEFT JOIN team t ON t.team_ID = pit.team_ID
    WHERE u.user_ID = %s
    """
    rows = execute_query(sql, [player_id])
    return JsonResponse({"profile": rows[0] if rows else None})


def stats(request):
    """Aggregate season statistics for the logged-in player."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)
    season = request.GET.get("season")
    filters = ""
    params = [player_id]
    if season:
        filters = "AND m.season = %s"
        params.append(season)
    sql = f"""
    SELECT
        %s AS player_ID,
        COALESCE(SUM(s.goal), 0) AS goals,
        COALESCE(SUM(s.assist), 0) AS assists,
        COALESCE(SUM(s.pass), 0) AS passes,
        COALESCE(SUM(s.corner), 0) AS corners,
        COALESCE(SUM(s.throw_in), 0) AS throw_ins
    FROM match_roster_player mrp
    JOIN statistic s ON s.statistic_ID = mrp.statistic_ID
    JOIN `match` m ON m.match_id = mrp.match_id
    WHERE mrp.player_ID = %s {filters}
    """
    rows = execute_query(sql, params)
    return JsonResponse({"stats": rows[0] if rows else {
        "player_ID": player_id, "goals": 0, "assists": 0, "passes": 0, "corners": 0, "throw_ins": 0
    }})


def incidents(request):
    """Cards, injuries, reports for the logged-in player."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    cards_sql = """
    SELECT
        pch.card_ID,
        pch.card_type,
        pch.match_id,
        CONCAT(m.year, '-', LPAD(m.month,2,'0'), '-', LPAD(m.day,2,'0')) AS match_date
    FROM player_card_history pch
    LEFT JOIN `match` m ON m.match_id = pch.match_id
    WHERE pch.player_ID = %s
    ORDER BY m.year DESC, m.month DESC, m.day DESC;
    """
    injuries_sql = """
    SELECT injury_ID, severity, recovery_time, injury_start_date, match_id
    FROM injury_history
    WHERE user_ID = %s
    ORDER BY injury_start_date DESC;
    """
    reports_sql = """
    SELECT report_ID, description, admin_ID
    FROM player_report
    WHERE report_ID IN (
      SELECT report_ID FROM match_roster_player WHERE player_ID = %s AND report_ID IS NOT NULL
    )
    """
    cards = execute_query(cards_sql, [player_id])
    injuries = execute_query(injuries_sql, [player_id])
    reports = execute_query(reports_sql, [player_id])
    return JsonResponse({"cards": cards, "injuries": injuries, "reports": reports}, safe=False)


def availability(request):
    """Return availability status and reason."""
    player_id = _player_id_from_actor(request)
    if not player_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    base = execute_query("SELECT canPlay FROM player WHERE user_ID = %s", [player_id])
    can_play = base[0]["canPlay"] if base else False
    injury = execute_query("SELECT recovery_time FROM injury_history WHERE user_ID = %s AND recovery_time > 0 LIMIT 1", [player_id])
    reason = None
    if injury:
        reason = "Injured"
        can_play = False
    # Suspension based on reports/cards could be added; placeholder:
    return JsonResponse({"canPlay": bool(can_play), "reason": reason})
