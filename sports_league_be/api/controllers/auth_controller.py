"""
Auth Controller
Handles authentication endpoints: login, register.
"""
import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from api.models import UserModel
from api.utils.jwt_utils import generate_token


@csrf_exempt
@require_http_methods(["POST"])
def login(request):
    """
    Login endpoint.
    POST /api/auth/login
    Body: { "user_id": string, "password": string }
    """
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        password = data.get('password')
        
        if not user_id or not password:
            return JsonResponse({'error': 'User ID and password required'}, status=400)
        
        result, error = UserModel.login_by_user_id(user_id, password)
        
        if error:
            return JsonResponse({'error': error}, status=401)
        
        # Generate JWT token
        token = generate_token({
            'user_ID': result['user_ID'],
            'role': result['role'],
            'email': result['email']
        })
        
        return JsonResponse({
            'token': token,
            'user': result
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def register(request):
    """
    Register endpoint.
    POST /api/auth/register
    Body: {
        "user_name": string,
        "email": string,
        "password": string,
        "role": "player" | "coach" | "referee" | "medical_staff",
        "team_ID": string (required for coach, medical_staff),
        "league_ID": string (required for referee),
        // Role-specific fields
        "position": string (for player),
        "age": int (for player),
        "nationality": string (for player),
        "market_value": float (for player),
        "specialization": string (for medical_staff)
    }
    """
    try:
        data = json.loads(request.body)
        
        result, error, status_code = UserModel.register(data)
        
        if error:
            return JsonResponse({'error': error}, status=status_code)
        
        # Generate JWT token for new user
        token = generate_token({
            'user_ID': result['user_ID'],
            'role': result['role'],
            'email': data['email']
        })
        
        return JsonResponse({
            'token': token,
            'user': result
        }, status=status_code)
        
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def next_id(request):
    """
    Get the next available user ID (sequential, DB-safe).
    GET /api/auth/next-id/
    """
    try:
        role = request.GET.get('role')
        if not role:
            return JsonResponse({'error': 'role query param is required'}, status=400)
        if role not in ('player', 'coach', 'referee', 'medical_staff'):
            return JsonResponse({'error': 'Invalid role'}, status=400)
        user_id = UserModel.get_next_user_id(role)
        return JsonResponse({'user_id': user_id})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def get_registration_options(request):
    """
    Get available teams/leagues for registration.
    GET /api/auth/registration-options
    """
    try:
        league_id = request.GET.get('league_id')
        teams = UserModel.get_available_teams_for_registration(league_id)
        leagues = UserModel.get_available_leagues_for_registration()
        
        return JsonResponse({
            'teams_need_coach': teams.get('teams_need_coach', []),
            'teams_need_medical': teams.get('teams_need_medical', []),
            'leagues': leagues
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["GET"])
def me(request):
    """
    Get current user info.
    GET /api/auth/me
    Requires: Auth token
    """
    try:
        user = getattr(request, 'user', None)
        if not user:
            return JsonResponse({'error': 'Not authenticated'}, status=401)
        
        # Get role-specific data
        role_data = UserModel.get_role_data(user['user_ID'], user['role'])
        
        return JsonResponse({
            'user': user,
            'role_data': role_data
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
