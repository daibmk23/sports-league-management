from django.http import JsonResponse
from api.models.league_model import LeagueModel

def get_player_stats(request):
    """
    Controller to fetch player statistics.
    """
    try:
        stats = LeagueModel.get_player_stats()
        # Convert Decimals to float/int if necessary handled by JSON encoder usually, 
        # but execute_query returns dicts.
        return JsonResponse({'stats': stats}, safe=False)
    except Exception as e:
        print(f"Error fetching player stats: {e}")
        return JsonResponse({'error': 'Failed to fetch player stats'}, status=500)
