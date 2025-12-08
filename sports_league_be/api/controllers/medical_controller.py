import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.medical_model import MedicalModel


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
    return MedicalModel.staff_team(sid)


def injuries(request):
    staff_id = getattr(request, "actor", {}).get("id") or getattr(request, "actor", {}).get("user_id")
    team_id, _ = _staff_team(request)
    if not staff_id or not team_id:
        return JsonResponse({"error": "Unauthorized or no team assigned"}, status=401)
    rows = MedicalModel.get_injuries(team_id)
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
        MedicalModel.apply_treatment(player_id, injury_id, decrement)
        return JsonResponse({"message": "Treatment applied", "decrement": decrement})
    except Exception as e:
        return JsonResponse({"error": f"Failed to treat injury: {e}"}, status=500)


def approvals(request):
    # List pending approvals if table exists
    if not MedicalModel.approvals_table_exists():
        return JsonResponse({"approvals": []})

    rows = MedicalModel.get_pending_approvals()
    return JsonResponse({"approvals": rows}, safe=False)


@csrf_exempt
def approve(request, approval_id: str):
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)
    staff_id = getattr(request, "actor", {}).get("id") or getattr(request, "actor", {}).get("user_id")
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)
    try:
        MedicalModel.approve(approval_id, staff_id)
        return JsonResponse({"message": "Approval recorded"})
    except Exception as e:
        return JsonResponse({"error": f"Failed to approve: {e}"}, status=500)
