from django.urls import path
from api.controllers import market_controller
from api.middleware.auth_middleware import is_authenticated

urlpatterns = [
    path('listings/', is_authenticated(market_controller.get_listings), name='market_listings'),
    path('transfers/', is_authenticated(market_controller.get_transfers), name='market_transfers'),
    path('listings/create/', is_authenticated(market_controller.create_listing), name='market_create_listing'),
    path('transfers/complete/', is_authenticated(market_controller.complete_transfer), name='market_complete_transfer'),
]
