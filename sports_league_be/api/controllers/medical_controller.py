import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.medical_model import MedicalModel


def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}


def _get_staff_id(request):
    actor = getattr(request, "actor", {}) or {}
    return actor.get("id") or actor.get("user_id")


def dashboard(request):
    """Medical staff dashboard."""
    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    team_info = MedicalModel.get_staff_team(staff_id)
    current_injuries = MedicalModel.get_current_injuries(staff_id)
    pending_approvals = MedicalModel.get_pending_approvals(staff_id)

    return JsonResponse({
        'message': 'Welcome to Medical Staff Dashboard',
        'actor': request.actor,
        'team': team_info,
        'current_injuries': current_injuries,
        'pending_approvals_count': len(pending_approvals)
    })


def injuries(request):
    """Get current injuries."""
    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    injuries = MedicalModel.get_current_injuries(staff_id)
    return JsonResponse({"injuries": injuries})


def injury_history(request):
    """Get all injury history."""
    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    injuries = MedicalModel.get_all_injuries(staff_id)
    return JsonResponse({"injuries": injuries})


@csrf_exempt
def treat_injury(request, injury_id: str):
    """Apply treatment to an injury."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    days_to_reduce = data.get("days_to_reduce", 1)
    notes = data.get("notes")

    try:
        result = MedicalModel.apply_treatment(staff_id, injury_id, int(days_to_reduce), notes)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


def approvals(request):
    """Get pending approval requests."""
    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    approvals = MedicalModel.get_pending_approvals(staff_id)
    return JsonResponse({"approvals": approvals})


@csrf_exempt
def respond_approval(request, approval_id: str):
    """Approve or reject a medical approval request."""
    if request.method != "POST":
        return JsonResponse({"error": "Method not allowed"}, status=405)

    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    data = parse_body(request)
    approved = data.get("approved", False)
    notes = data.get("notes")

    try:
        result = MedicalModel.respond_to_approval(staff_id, approval_id, approved, notes)
        return JsonResponse(result)
    except ValueError as e:
        return JsonResponse({"error": str(e)}, status=400)
    except Exception as e:
        return JsonResponse({"error": f"Failed: {e}"}, status=500)


def fixtures(request):
    """Get team fixtures."""
    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    fixtures = MedicalModel.get_team_fixtures(staff_id)
    return JsonResponse({"fixtures": fixtures})


def standings(request):
    """Get league standings."""
    staff_id = _get_staff_id(request)
    if not staff_id:
        return JsonResponse({"error": "Unauthorized"}, status=401)

    standings = MedicalModel.get_standings(staff_id)
    return JsonResponse({"standings": standings})
