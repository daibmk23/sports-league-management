from django.http import JsonResponse
from api.models.match_model import MatchModel

def get_matches(request):
    try:
        matches = MatchModel.get_matches()
        return JsonResponse({'matches': matches}, safe=False)
    except Exception as e:
        print(f"Error fetching matches: {e}")
        return JsonResponse({'error': 'Failed to fetch matches'}, status=500)
