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
    username = data.get('username') # Frontend still sends 'username'
    password = data.get('password')
    # Normalize roles such as "Administrator" -> "admin"
    raw_role = data.get('role', 'player')
    role = str(raw_role).lower().replace(' ', '_')
    requested_user_id_raw = data.get('user_id') or data.get('id')
    requested_user_id = str(requested_user_id_raw).strip() if requested_user_id_raw else None
    
    # Collect extra data for specific roles
    extra_data = {
        'email': data.get('email'),
        'position': data.get('position'),
        'age': data.get('age'),
        'nationality': data.get('nationality')
    }

    if not username or not password:
        return JsonResponse({'error': 'Username and password required'}, status=400)

    try:
        user_id = UserModel.create_user(username, password, role, extra_data, requested_user_id)
        if user_id:
            return JsonResponse({'message': 'User created', 'user_id': user_id, 'role': role}, status=201)
        else:
             return JsonResponse({'error': 'Failed to create user (DB Error)'}, status=500)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)
    except Exception as e:
        # Surface DB errors for easier debugging during development
        return JsonResponse({'error': f'Failed to create user: {str(e)}'}, status=500)

@csrf_exempt
def login(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    data = parse_body(request)
    user_id = data.get('user_id') or data.get('username')
    password = data.get('password')

    if not user_id or not password:
        return JsonResponse({'error': 'User ID and password required'}, status=400)

    user = UserModel.get_user_by_id(user_id) or UserModel.get_user_by_username(user_id)
    if user and UserModel.check_password(password, user['password']):
        payload = {
            'id': user['user_ID'], # Changed from id
            'username': user['user_name'], # Changed from username
            'role': user['role']
        }
        token = generate_token(payload)
        return JsonResponse({
            'token': token,
            'message': 'Login successful',
            'role': user['role'],
            'user_id': user['user_ID'],
            'username': user['user_name'],
        })
    
    return JsonResponse({'error': 'Invalid credentials'}, status=401)

@csrf_exempt
@is_authenticated
def delete_account(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    actor = getattr(request, 'actor', {}) or {}
    data = parse_body(request)

    # Admins can delete any target passed; others can only delete themselves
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
    """
    Returns a new available user_id without creating the user.
    """
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    user_id = UserModel.generate_id()
    return JsonResponse({'user_id': user_id})
