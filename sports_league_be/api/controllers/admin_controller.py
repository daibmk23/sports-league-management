from django.http import JsonResponse

def dashboard(request):
    # This logic is only accessible by ADMIN routes
    return JsonResponse({
        'message': 'Welcome to Admin Dashboard',
        'actor': request.actor
    })
