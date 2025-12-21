import jwt
from django.conf import settings
from datetime import datetime, timedelta

def generate_token(payload, expiry_hours=0.5):
    """
    Generates a JWT token.
    Default expiry is 0.5 hours - 30 mins.
    """
    exp = datetime.utcnow() + timedelta(hours=expiry_hours)
    payload['exp'] = exp
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)
    return token

def decode_token(token):
    """
    Decodes a JWT token. Returns payload or None if invalid/expired.
    """
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
