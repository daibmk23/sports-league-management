from django.http import JsonResponse
from api.models.match_model import MatchModel

def get_matches(request):
    try:
        matches = MatchModel.get_matches()
        return JsonResponse({'matches': matches}, safe=False)
    except Exception as e:
        print(f"Error fetching matches: {e}")
        return JsonResponse({'error': 'Failed to fetch matches'}, status=500)


def get_match_detail(request, match_id: str):
    """Return single match with roster information."""
    try:
        match = MatchModel.get_match_detail(match_id)
        if not match:
            return JsonResponse({'error': 'Match not found'}, status=404)
        return JsonResponse(match, safe=False)
    except Exception as e:
        print(f"Error fetching match detail: {e}")
        return JsonResponse({'error': 'Failed to fetch match detail'}, status=500)


def get_match_events(request, match_id: str):
    try:
        events = MatchModel.get_match_events(match_id)
        return JsonResponse({'events': events}, safe=False)
    except Exception as e:
        print(f"Error fetching match events: {e}")
        return JsonResponse({'error': 'Failed to fetch match events'}, status=500)
