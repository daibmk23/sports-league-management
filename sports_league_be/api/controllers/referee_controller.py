from django.http import JsonResponse

def dashboard(request):
    return JsonResponse({
        'message': 'Welcome to Referee Dashboard',
        'actor': request.actor
    })
