"""
Medical Controller
Handles all medical staff endpoints: injuries, approvals.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from api.models import MedicalModel
from api.middleware.auth_middleware import require_role


# =====================================================
# DASHBOARD
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def dashboard(request):
    """
    Medical staff dashboard.
    GET /api/medical/dashboard
    """
    try:
        user = request.user
        medical = MedicalModel.get_medical_by_user_id(user['user_ID'])
        
        if not medical:
            return JsonResponse({'error': 'Medical staff profile not found'}, status=404)
        
        # Get injured players
        injured, _ = MedicalModel.get_injured_players(user['user_ID'])
        
        # Get pending approval requests
        pending, _ = MedicalModel.get_pending_approvals(user['user_ID'])
        
        # Get match injuries to process
        match_injuries, _ = MedicalModel.get_match_injuries_to_process(user['user_ID'])
        
        # Also get all injuries for stats
        injuries, _ = MedicalModel.get_all_injuries(user['user_ID'])
        
        return JsonResponse({
            'medical_staff': medical,
            'injured_players': injured or [],
            'pending_approvals': pending or [],
            'match_injuries_to_process': match_injuries or [],
            'injuries': injuries or []
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# PLAYER HEALTH MANAGEMENT
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_players(request):
    """
    Get all team players with health status.
    GET /api/medical/players
    """
    try:
        user = request.user
        players, error = MedicalModel.get_team_players(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'players': players})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_injured_players(request):
    """
    Get injured players.
    GET /api/medical/injured
    """
    try:
        user = request.user
        players, error = MedicalModel.get_injured_players(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'players': players})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_injuries(request):
    """
    Get all injury records (active and recovered).
    GET /api/medical/injuries
    """
    try:
        user = request.user
        injuries, error = MedicalModel.get_all_injuries(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'injuries': injuries})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['medical_staff'])
def add_injury(request):
    """
    Add a new injury record for a player.
    POST /api/medical/injuries
    Body: {
        "player_id": string,
        "injury_type": string,
        "injury_day": int,
        "injury_month": int,
        "injury_year": int,
        "recovery_days": int,
        "medical_notes": string (optional),
        "match_id": string (optional)
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = MedicalModel.add_injury(
            user['user_ID'],
            player_id=data.get('player_id'),
            injury_type=data.get('injury_type'),
            injury_day=data.get('injury_day'),
            injury_month=data.get('injury_month'),
            injury_year=data.get('injury_year'),
            recovery_days=data.get('recovery_days'),
            medical_notes=data.get('medical_notes'),
            match_id=data.get('match_id')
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
@require_role(['medical_staff'])
def add_injury_details(request):
    """
    Add/update injury details for an existing injury record.
    Used when referee has already reported the injury.
    POST /api/medical/injuries/add-details
    Body: {
        "player_id": string,
        "injury_type": string,
        "recovery_days": int,
        "medical_notes": string (optional)
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        player_id = data.get('player_id')
        injury_type = data.get('injury_type')
        recovery_days = data.get('recovery_days')
        medical_notes = data.get('medical_notes')
        
        print(f"[Medical] Adding/updating injury details for player {player_id}")
        print(f"[Medical] Injury type: {injury_type}, Recovery days: {recovery_days}")
        
        result, error = MedicalModel.add_injury_details(
            user['user_ID'],
            player_id=player_id,
            injury_type=injury_type,
            recovery_days=recovery_days,
            medical_notes=medical_notes
        )
        
        if error:
            print(f"[Medical] Error: {error}")
            return JsonResponse({'error': error}, status=400)
        
        action = 'updated' if result.get('updated') else 'created'
        print(f"[Medical] Injury details {action} successfully. Injury ID: {result.get('injury_ID')}, Severity: {result.get('severity')}")
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        print(f"[Medical] Exception: {str(e)}")
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['medical_staff'])
def mark_injury_recovered(request, injury_id):
    """
    Mark a specific injury as recovered.
    POST /api/medical/injuries/<injury_id>/recover
    """
    try:
        user = request.user
        result, error = MedicalModel.mark_injury_recovered(user['user_ID'], injury_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["PUT"])
@require_role(['medical_staff'])
def update_injury(request, player_id):
    """
    Update injury details for a player.
    PUT /api/medical/players/<player_id>/injury
    Body: {
        "injury_description": string,
        "recovery_day": int,
        "recovery_month": int,
        "recovery_year": int
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = MedicalModel.update_injury(
            user['user_ID'],
            player_id,
            injury_type=data.get('injury_description'),
            recovery_day=data.get('recovery_day'),
            recovery_month=data.get('recovery_month'),
            recovery_year=data.get('recovery_year')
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
@require_role(['medical_staff'])
def clear_injury(request, player_id):
    """
    Clear injury status (mark player as recovered).
    POST /api/medical/players/<player_id>/clear-injury
    """
    try:
        user = request.user
        result, error = MedicalModel.clear_injury(user['user_ID'], player_id)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['medical_staff'])
def set_match_injury(request, player_id):
    """
    Set injury details for a player injured during a match.
    POST /api/medical/players/<player_id>/match-injury
    Body: {
        "injury_description": string,
        "recovery_day": int,
        "recovery_month": int,
        "recovery_year": int
    }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = MedicalModel.set_injury_from_match(
            user['user_ID'],
            player_id,
            injury_type=data.get('injury_description'),
            recovery_day=data.get('recovery_day'),
            recovery_month=data.get('recovery_month'),
            recovery_year=data.get('recovery_year')
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# MEDICAL APPROVAL REQUESTS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_pending_approvals(request):
    """
    Get pending approval requests from coach.
    GET /api/medical/approvals
    """
    try:
        user = request.user
        approvals, error = MedicalModel.get_pending_approvals(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'approvals': approvals})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['medical_staff'])
def respond_to_approval(request, request_id):
    """
    Respond to a medical approval request.
    POST /api/medical/approvals/<request_id>/respond
    Body: { "approve": boolean, "notes": string }
    """
    try:
        data = json.loads(request.body)
        user = request.user
        
        result, error = MedicalModel.respond_to_approval(
            user['user_ID'],
            request_id,
            approve=data.get('approve', False),
            notes=data.get('notes')
        )
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_approval_history(request):
    """
    Get approval request history.
    GET /api/medical/approvals/history
    """
    try:
        user = request.user
        history, error = MedicalModel.get_approval_history(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'history': history})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# =====================================================
# FIXTURES & STANDINGS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_fixtures(request):
    """
    Get team fixtures.
    GET /api/medical/fixtures
    """
    try:
        user = request.user
        fixtures, error = MedicalModel.get_team_fixtures(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'fixtures': fixtures})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_standings(request):
    """
    Get league standings.
    GET /api/medical/standings
    """
    try:
        user = request.user
        standings, error = MedicalModel.get_league_standings(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'standings': standings})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_match_injuries(request):
    """
    Get injuries from today's matches that need processing.
    GET /api/medical/match-injuries
    """
    try:
        user = request.user
        injuries, error = MedicalModel.get_match_injuries_to_process(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'injuries': injuries})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

# =====================================================
# CLEARANCE REQUESTS
# =====================================================

@csrf_exempt
@require_http_methods(["GET"])
@require_role(['medical_staff'])
def get_clearance_requests(request):
    """
    Get all clearance requests from coaches.
    GET /api/medical/clearance-requests
    """
    try:
        user = request.user
        requests, error = MedicalModel.get_clearance_requests(user['user_ID'])
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse({'requests': requests or []})
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['medical_staff'])
def process_clearance_request(request, request_id: str):
    """
    Approve or deny a clearance request.
    POST /api/medical/clearance-requests/<request_id>/process
    Body: { approve: bool, notes?: string }
    """
    try:
        user = request.user
        data = json.loads(request.body)
        
        approve = data.get('approve', False)
        notes = data.get('notes', '')
        
        result, error = MedicalModel.process_clearance_request(user['user_ID'], request_id, approve, notes)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
@require_role(['medical_staff'])
def update_recovery_date(request, player_id: str):
    """
    Shorten a player's recovery date. Can only reduce (move earlier), not extend.
    POST /api/medical/players/<player_id>/recovery-date
    Body: { day: int, month: int, year: int }
    """
    try:
        user = request.user
        data = json.loads(request.body)
        
        day = data.get('day')
        month = data.get('month')
        year = data.get('year')
        
        if not all([day, month, year]):
            return JsonResponse({'error': 'day, month, and year are required'}, status=400)
        
        result, error = MedicalModel.update_recovery_date(user['user_ID'], player_id, day, month, year)
        
        if error:
            return JsonResponse({'error': error}, status=400)
        
        return JsonResponse(result)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)