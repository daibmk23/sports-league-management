from django.http import JsonResponse

def dashboard(request):
    return JsonResponse({
        'message': 'Welcome to Coach Dashboard',
        'actor': request.actor
    })
