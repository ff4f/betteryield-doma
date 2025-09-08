import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useListingsQuery } from "@/hooks/useListingsQuery";
import { useRebalanceSlice } from "@/store/useRebalanceSlice";
import { orderbookSDK } from "@/lib/orderbook";
import { useAccount, useWalletClient } from "wagmi";
import { Eye, ExternalLink, Plus, ShoppingCart } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";

export const MarketTable = () => {
  const { data, isLoading } = useListingsQuery();
  const { setSuggestedBuys, suggestedBuys } = useRebalanceSlice();
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [buyingListingId, setBuyingListingId] = useState<string | null>(null);

  const addToPlan = (listing: any) => {
    const newBuy = {
      tokenId: listing.tokenId,
      name: listing.token.name,
      tld: listing.token.tld,
      length: listing.token.length,
      price: listing.price,
      reason: "Added from market view"
    };
    setSuggestedBuys([...suggestedBuys, newBuy]);
  };

  const handleBuyListing = async (listing: any) => {
    if (!address || !walletClient) {
      console.error('Wallet not connected');
      return;
    }

    setBuyingListingId(listing.id);
    try {
      const result = await orderbookSDK.buyListing(
        {
          listingId: listing.id,
          maxPrice: listing.price.amount
        },
        walletClient
      );
      console.log('Buy listing successful:', result);
    } catch (error) {
      console.error('Buy listing failed:', error);
    } finally {
      setBuyingListingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-12 bg-muted/20 rounded animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>TLD</TableHead>
            <TableHead>Length</TableHead>
            <TableHead>Floor</TableHead>
            <TableHead>Best Offer</TableHead>
            <TableHead>24h Vol</TableHead>
            <TableHead>Liquidity</TableHead>
            <TableHead>Listed</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data?.data.map((listing) => (
            <TableRow key={listing.id}>
              <TableCell className="font-medium">
                <div className="flex items-center gap-3">
                  <img
                    src="/placeholder.svg"
                    alt={listing.token.name}
                    className="h-8 w-8 rounded-md border object-cover"
                  />
                  <span>{listing.token.name}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline">{listing.token.tld}</Badge>
              </TableCell>
              <TableCell>{listing.token.length}</TableCell>
              <TableCell>
                ${listing.price.amount.toLocaleString()} {listing.price.currency}
              </TableCell>
              <TableCell>
                ${Math.floor(listing.price.amount * 0.8).toLocaleString()} {listing.price.currency}
              </TableCell>
              <TableCell>
                ${Math.floor(Math.random() * 50000).toLocaleString()}
              </TableCell>
              <TableCell>
                <Badge variant={Math.random() > 0.5 ? "success" : "secondary"}>
                  {Math.random() > 0.5 ? "High" : "Medium"}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {formatDistanceToNow(listing.createdAt, { addSuffix: true })}
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center gap-2 justify-end">
                  <Button variant="ghost" size="sm" asChild>
                    <a href={listing.explorerUrl} target="_blank" rel="noopener noreferrer">
                      <Eye className="h-4 w-4" />
                    </a>
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => addToPlan(listing)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add to Plan
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm"
                    onClick={() => handleBuyListing(listing)}
                    disabled={buyingListingId === listing.id}
                  >
                    <ShoppingCart className="h-4 w-4 mr-1" />
                    {buyingListingId === listing.id ? 'Buying...' : 'Buy Now'}
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      {data?.data.length === 0 && (
        <div className="p-8 text-center text-muted-foreground">
          No listings match your filters
        </div>
      )}
    </div>
  );
};