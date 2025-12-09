import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.user_model import UserModel
from api.utils.jwt_utils import generate_token
from api.middleware.auth_middleware import is_authenticated

def parse_body(request):
    try:
        return json.loads(request.body)
    except json.JSONDecodeError:
        return {}

@csrf_exempt
def register(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    data = parse_body(request)
    user_name = data.get('user_name', '').strip() or data.get('username', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password')
    raw_role = data.get('role', 'player')
    role = str(raw_role).lower().replace(' ', '_')
    requested_user_id = data.get('user_id') or data.get('id')
    
    # Collect extra data for specific roles
    extra_data = {
        # Player specific
        'position': data.get('position'),
        'nationality': data.get('nationality'),
        'height': data.get('height'),
        'weight': data.get('weight'),
        'age': data.get('age'),
        'market_value': data.get('market_value'),
        # Coach specific
        'team_id': data.get('team_id'),
        'preferred_formation': data.get('preferred_formation'),
        # Referee specific
        'league_id': data.get('league_id'),
        'licence_no': data.get('licence_no'),
        'years_of_experience': data.get('years_of_experience') or data.get('experience_years'),
        # Medical staff specific
        'specialization': data.get('specialization'),
        # Admin specific
        'phone_number': data.get('phone_number'),
    }

    if not user_name or not email or not password:
        return JsonResponse({'error': 'Username, email and password required'}, status=400)

    try:
        user_id = UserModel.create_user(user_name, email, password, role, extra_data, requested_user_id)
        if user_id:
            return JsonResponse({'message': 'User created', 'user_id': user_id, 'role': role}, status=201)
        else:
            return JsonResponse({'error': 'Failed to create user (DB Error)'}, status=500)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'Failed to create user: {str(e)}'}, status=500)

@csrf_exempt
def login(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    data = parse_body(request)
    identifier = data.get('user_id') or data.get('username') or data.get('user_name') or data.get('email')
    password = data.get('password')

    if not identifier or not password:
        return JsonResponse({'error': 'Username/email and password required'}, status=400)

    # Try to find user by ID, username, or email
    user = UserModel.get_user_by_id(identifier)
    if not user:
        user = UserModel.get_user_by_username(identifier)
    if not user:
        user = UserModel.get_user_by_email(identifier)
    
    if user and UserModel.check_password(password, user['password']):
        # Get role-specific data
        role_data = UserModel.get_role_specific_data(user['user_ID'], user['role'])
        
        payload = {
            'id': user['user_ID'],
            'username': user['user_name'],
            'role': user['role']
        }
        token = generate_token(payload)
        
        response_data = {
            'token': token,
            'message': 'Login successful',
            'role': user['role'],
            'user_id': user['user_ID'],
            'username': user['user_name'],
            'email': user['email'],
        }
        
        # Add role-specific data to response
        if role_data:
            if user['role'] == 'coach':
                response_data['team_id'] = role_data.get('team_ID')
                response_data['team_name'] = role_data.get('team_name')
            elif user['role'] == 'medical_staff':
                response_data['team_id'] = role_data.get('team_ID')
                response_data['team_name'] = role_data.get('team_name')
            elif user['role'] == 'referee':
                response_data['league_id'] = role_data.get('league_ID')
                response_data['league_name'] = role_data.get('league_name')
            elif user['role'] == 'player':
                response_data['team_id'] = role_data.get('team_ID')
                response_data['team_name'] = role_data.get('team_name')
        
        return JsonResponse(response_data)
    
    return JsonResponse({'error': 'Invalid credentials'}, status=401)

@csrf_exempt
@is_authenticated
def delete_account(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    actor = getattr(request, 'actor', {}) or {}
    data = parse_body(request)

    target_user_id = None
    if actor.get('role') == 'admin' and data.get('user_id'):
        target_user_id = data.get('user_id')
    else:
        target_user_id = actor.get('id') or actor.get('user_id')

    if not target_user_id:
        return JsonResponse({'error': 'User ID missing for deletion'}, status=400)

    deleted = UserModel.soft_delete(target_user_id)
    if deleted:
        return JsonResponse({'message': 'Account deleted (soft delete)', 'user_id': target_user_id})
    return JsonResponse({'error': 'Account not found or already deleted'}, status=404)

@csrf_exempt
def next_user_id(request):
    """Returns a new available user_id without creating the user."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    user_id = UserModel.generate_id()
    return JsonResponse({'user_id': user_id})

@csrf_exempt
def get_teams(request):
    """Get all teams with has_coach and has_medical_staff flags."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    teams = UserModel.get_all_teams()
    return JsonResponse({'teams': teams})

@csrf_exempt
def get_leagues(request):
    """Get all leagues for referee registration."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    leagues = UserModel.get_leagues()
    return JsonResponse({'leagues': leagues})
