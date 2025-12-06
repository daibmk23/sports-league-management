from django.http import JsonResponse

def dashboard(request):
    return JsonResponse({
        'message': 'Welcome to Medical Staff Dashboard',
        'actor': request.actor
    })
