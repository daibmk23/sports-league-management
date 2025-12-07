import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from api.models.user_model import UserModel
from api.utils.jwt_utils import generate_token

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
    
    # Collect extra data for specific roles
    extra_data = {
        'email': data.get('email'),
        'position': data.get('position'),
        'age': data.get('age'),
        'nationality': data.get('nationality')
    }

    if not username or not password:
        return JsonResponse({'error': 'Username and password required'}, status=400)

    if UserModel.get_user_by_username(username):
        return JsonResponse({'error': 'Username already exists'}, status=400)

    try:
        user_id = UserModel.create_user(username, password, role, extra_data)
        if user_id:
            return JsonResponse({'message': 'User created', 'user_id': user_id, 'role': role}, status=201)
        else:
             return JsonResponse({'error': 'Failed to create user (DB Error)'}, status=500)
    except ValueError as e:
        return JsonResponse({'error': str(e)}, status=400)

@csrf_exempt
def login(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    data = parse_body(request)
    username = data.get('username')
    password = data.get('password')

    user = UserModel.get_user_by_username(username)
    if user and UserModel.check_password(password, user['password']):
        payload = {
            'id': user['user_ID'], # Changed from id
            'username': user['user_name'], # Changed from username
            'role': user['role']
        }
        token = generate_token(payload)
        return JsonResponse({'token': token, 'message': 'Login successful', 'role': user['role']})
    
    return JsonResponse({'error': 'Invalid credentials'}, status=401)
