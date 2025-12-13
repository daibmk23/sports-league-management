from django.http import JsonResponse
from api.utils.jwt_utils import decode_token
from functools import wraps


def verify_token(request):
    """
    Verifies the token in the request.
    Returns decoded payload if valid, None otherwise.
    Appends user to request.
    """
    auth_header = request.headers.get('Authorization') or request.META.get('HTTP_AUTHORIZATION')
    token = None
    if auth_header and auth_header.startswith('Bearer '):
        token = auth_header.split(' ')[1]
    elif request.headers.get('x-access-token'):
        token = request.headers.get('x-access-token')
    
    if not token:
        return None

    try:
        payload = decode_token(token)
        if payload:
            request.user = payload  # Attach user info to request
            request.actor = payload  # Keep for backward compatibility
            return payload
    except Exception as e:
        print(f"Token verification error: {e}")
        return None
    
    return None


def require_role(roles):
    """
    Decorator to enforce authentication and role authorization.
    Usage: @require_role(['admin', 'coach'])
    """
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            # 1. Verify Token
            user = verify_token(request)
            if not user:
                return JsonResponse({'error': 'Unauthorized - Token missing or invalid'}, status=401)
            
            # 2. Check Roles
            user_role = (user.get('role') or "").lower()
            allowed = [r.lower() for r in roles]
            if user_role not in allowed:
                return JsonResponse({'error': f'Forbidden - Requires one of {allowed} role'}, status=403)
            
            return view_func(request, *args, **kwargs)
        return _wrapped_view
    return decorator


def auth_wrapper(view_func, required_roles=None):
    """
    Wrapper to enforce authentication and optional role authorization.
    """
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        user = verify_token(request)
        if not user:
            return JsonResponse({'error': 'Unauthorized - Token missing or invalid'}, status=401)
        
        if required_roles:
            user_role = (user.get('role') or "").lower()
            allowed = [r.lower() for r in required_roles]
            if user_role not in allowed:
                return JsonResponse({'error': f'Forbidden - Requires one of {allowed} role'}, status=403)
        
        return view_func(request, *args, **kwargs)
    return _wrapped_view


# Specific Role Wrappers (shortcuts)
def is_admin(view_func):
    return auth_wrapper(view_func, required_roles=['admin'])

def is_player(view_func):
    return auth_wrapper(view_func, required_roles=['player'])

def is_coach(view_func):
    return auth_wrapper(view_func, required_roles=['coach'])

def is_referee(view_func):
    return auth_wrapper(view_func, required_roles=['referee'])

def is_medical_staff(view_func):
    return auth_wrapper(view_func, required_roles=['medical_staff'])

def is_authenticated(view_func):
    return auth_wrapper(view_func, required_roles=None)
