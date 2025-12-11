from django.http import JsonResponse
from api.models.market_model import MarketModel


def get_listings(request):
    status = request.GET.get('status')
    try:
        listings = MarketModel.list_listings(status)
        return JsonResponse({'listings': listings}, safe=False)
    except Exception as e:
        print(f"Error fetching listings: {e}")
        return JsonResponse({'error': 'Failed to fetch listings'}, status=500)


def get_transfers(request):
    limit = request.GET.get('limit')
    try:
        lim = int(limit) if limit else 50
        transfers = MarketModel.list_transfers(lim)
        return JsonResponse({'transfers': transfers}, safe=False)
    except Exception as e:
        print(f"Error fetching transfers: {e}")
        return JsonResponse({'error': 'Failed to fetch transfers'}, status=500)


def create_listing(request):
    try:
        body = request.POST or request.GET
        listing_id = body.get('listing_id')
        player_id = body.get('player_id')
        listed_by_team = body.get('listed_by_team')
        price = float(body.get('price', 0))
        expires_at = body.get('expires_at')
        if not listing_id or not player_id:
            return JsonResponse({'error': 'listing_id and player_id are required'}, status=400)
        MarketModel.create_listing(listing_id, player_id, listed_by_team, price, expires_at)
        return JsonResponse({'ok': True})
    except Exception as e:
        print(f"Error creating listing: {e}")
        return JsonResponse({'error': 'Failed to create listing'}, status=500)


def complete_transfer(request):
    try:
        body = request.POST or request.GET
        transfer_id = body.get('transfer_id')
        player_id = body.get('player_id')
        from_team = body.get('from_team')
        to_team = body.get('to_team')
        price = float(body.get('price', 0))
        contract_start = body.get('contract_start')
        contract_end = body.get('contract_end')
        if not transfer_id or not player_id or not to_team:
            return JsonResponse({'error': 'transfer_id, player_id, to_team are required'}, status=400)
        MarketModel.record_transfer(transfer_id, player_id, from_team, to_team, price, contract_start, contract_end)
        return JsonResponse({'ok': True})
    except Exception as e:
        print(f"Error completing transfer: {e}")
        return JsonResponse({'error': 'Failed to complete transfer'}, status=500)
