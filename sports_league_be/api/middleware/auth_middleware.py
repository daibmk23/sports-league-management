from django.http import JsonResponse
from api.utils.jwt_utils import decode_token
from functools import wraps

# Since we are moving logic to routes, we need these functions to be callable wrappers.
# In simple functions logic:
# verify_token(request) -> returns True/False or modifies request?
# The user provided Node.js example: verifyToken calls next() or returns 401.
# In Django View wrappers, it's:
# def wrapper(request, *args, **kwargs):
#    if not valid: return 401
#    return view_func(request, *args, **kwargs)

def verify_token(request):
    """
    Verifies the token in the request.
    Returns decoded payload if valid, None otherwise.
    Appends actor to request.
    """
    auth_header = request.headers.get('Authorization') or request.META.get('HTTP_AUTHORIZATION')
    # Support "Bearer <token>" or "x-access-token"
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
            request.actor = payload # Attach user info to request
            return payload
    except Exception as e:
        print(f"Token verification error: {e}")
        return None
    
    return None

def auth_wrapper(view_func, required_roles=None):
    """
    Wrapper to enforce authentication and optional role authorization.
    Mimics the chain: [verifyToken, isRole]
    """
    @wraps(view_func)
    def _wrapped_view(request, *args, **kwargs):
        # 1. Verify Token
        actor = verify_token(request)
        if not actor:
            return JsonResponse({'message': 'Unauthorized! Token missing or invalid.'}, status=401)
        
        # 2. Check Roles
        if required_roles:
            user_role = (actor.get('role') or "").lower()
            allowed = [r.lower() for r in required_roles]
            if user_role not in allowed:
                 return JsonResponse({'message': f'Forbidden! Requires one of {allowed} Role!'}, status=403)
        
        return view_func(request, *args, **kwargs)
    return _wrapped_view

# Specific Role Wrappers (shortcuts)
def is_admin(view_func):
    # Accept both "admin" and "administrator" roles to match frontend payloads.
    return auth_wrapper(view_func, required_roles=['admin', 'administrator'])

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
