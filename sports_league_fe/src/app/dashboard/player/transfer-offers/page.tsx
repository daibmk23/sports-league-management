'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Trophy, AlertCircle, CheckCircle, Info } from 'lucide-react';
import { playerApi } from '@/lib/api-helpers';

interface Offer {
  offer_ID: string;
  from_team_name: string;
  offered_price: number;
  offered_wage: number;
  contract_years: number;
  status: string;
}

interface MarketplaceStatus {
  has_team: boolean;
  can_access_marketplace: boolean;
  message: string;
  has_pending_offers?: boolean;
  team_name?: string;
  offers: any[];
}

export default function PlayerTransferOffers() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [marketplaceStatus, setMarketplaceStatus] = useState<MarketplaceStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      // First get marketplace status to check if player has a team
      const marketStatus = await playerApi.getMarketplace();
      setMarketplaceStatus(marketStatus);

      // Only load offers if player can access marketplace (is a free agent)
      if (marketStatus.can_access_marketplace) {
        try {
          const offerRes = await playerApi.getTransferOffers();
          const rawOffers = offerRes.offers || [];
          setOffers(rawOffers.map((o: any) => ({
            offer_ID: o.offer_ID,
            from_team_name: o.offering_team_name,
            offered_price: o.offered_price,
            offered_wage: o.offered_wage,
            contract_years: calculateContractYears(o),
            status: o.status,
          })));
        } catch (e) {
          console.warn('Offers not available:', e);
          setOffers([]);
        }
      }
    } catch (err: any) {
      console.error('Load data error:', err);
      setError(err.response?.data?.error || 'Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  // Helper to calculate contract length from offer dates
  const calculateContractYears = (offer: any): number => {
    if (!offer.contract_end_year) return 3;
    const currentYear = new Date().getFullYear();
    return Math.max(1, offer.contract_end_year - currentYear);
  };

  const handleRespondToOffer = async (offerId: string, accept: boolean) => {
    setError('');
    setSuccess('');
    try {
      await playerApi.respondToOffer(offerId, accept);
      setSuccess(accept ? 'Transfer offer accepted!' : 'Transfer offer rejected');
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to respond to offer');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  // If player has a team, show informational message
  if (marketplaceStatus?.has_team) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Trophy className="h-5 w-5 mr-2" />
              Transfer Offers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
              <div className="flex items-start">
                <Info className="h-6 w-6 text-blue-500 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-blue-900 mb-2">Team Player Notice</h3>
                  <p className="text-blue-800">
                    {marketplaceStatus.message}
                  </p>
                  {marketplaceStatus.team_name && (
                    <p className="text-blue-700 mt-2 text-sm">
                      Current Team: <span className="font-semibold">{marketplaceStatus.team_name}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
          <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
          <span className="text-red-700">{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
          <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
          <span className="text-green-700">{success}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Trophy className="h-5 w-5 mr-2" />
            Transfer Offers
          </CardTitle>
        </CardHeader>
        <CardContent>
          {offers.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>From Team</TableHead>
                  <TableHead>Transfer Fee</TableHead>
                  <TableHead>Annual Wage</TableHead>
                  <TableHead>Contract Length</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {offers.map((offer) => (
                  <TableRow key={offer.offer_ID}>
                    <TableCell className="font-medium">{offer.from_team_name}</TableCell>
                    <TableCell>${offer.offered_price?.toLocaleString()}</TableCell>
                    <TableCell>${offer.offered_wage?.toLocaleString()}/yr</TableCell>
                    <TableCell>{offer.contract_years} years</TableCell>
                    <TableCell>
                      <Badge variant={
                        offer.status === 'accepted' ? 'default' :
                          offer.status === 'rejected' ? 'destructive' :
                            'secondary'
                      }>
                        {offer.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {offer.status === 'pending' && (
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => handleRespondToOffer(offer.offer_ID, true)}>
                            Accept
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => handleRespondToOffer(offer.offer_ID, false)}>
                            Reject
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <p className="text-gray-500">No transfer offers at the moment</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

