from django.http import JsonResponse

def profile(request):
    # This logic is only accessible by PLAYER routes
    return JsonResponse({
        'message': 'Welcome to Player Profile',
        'actor': request.actor
    })
