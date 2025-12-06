from django.http import JsonResponse
from api.models.statistic_model import StatisticModel

def get_player_stats(request):
    try:
        stats = StatisticModel.get_player_stats()
        return JsonResponse({'stats': stats}, safe=False)
    except Exception as e:
        print(f"Error fetching player stats: {e}")
        return JsonResponse({'error': 'Failed to fetch player stats'}, status=500)

def get_standings(request):
    try:
        standings = StatisticModel.get_standings()
        return JsonResponse({'standings': standings}, safe=False)
    except Exception as e:
        print(f"Error fetching standings: {e}")
        return JsonResponse({'error': 'Failed to fetch standings'}, status=500)
