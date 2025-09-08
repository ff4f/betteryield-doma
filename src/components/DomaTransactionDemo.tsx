import React, { useState } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ExternalLink, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { createListing, buyListing, type CreateListingParams, type BuyListingParams, type OrderExecutionResult } from '@/lib/execution';
import { isDomaTestnet } from '@/lib/chain';
import { useChainId } from 'wagmi';

interface TransactionResult {
  type: 'createListing' | 'buyListing';
  result: OrderExecutionResult;
  timestamp: number;
}

export const DomaTransactionDemo: React.FC = () => {
  const { isConnected, address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const chainId = useChainId();
  const [isLoading, setIsLoading] = useState(false);
  const [transactions, setTransactions] = useState<TransactionResult[]>([]);
  
  // Create Listing Form State
  const [listingForm, setListingForm] = useState({
    contract: '0x1234567890123456789012345678901234567890', // Mock contract address
    tokenId: '1',
    price: '1000000000000000000' // 1 DOMA in wei
  });
  
  // Buy Listing Form State
  const [buyForm, setBuyForm] = useState({
    orderId: 'order_1',
    fulFillerAddress: address || ''
  });

  const isCorrectChain = isDomaTestnet(chainId);
  const canTransact = isConnected && isCorrectChain && walletClient;

  const handleCreateListing = async () => {
    if (!walletClient) return;
    
    setIsLoading(true);
    try {
      const params: CreateListingParams = {
        contract: listingForm.contract,
        tokenId: listingForm.tokenId,
        price: listingForm.price
      };
      
      const result = await createListing(params, walletClient);
      
      setTransactions(prev => [{
        type: 'createListing',
        result,
        timestamp: Date.now()
      }, ...prev]);
      
    } catch (error) {
      console.error('Create listing failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBuyListing = async () => {
    if (!walletClient || !address) return;
    
    setIsLoading(true);
    try {
      const params: BuyListingParams = {
        orderId: buyForm.orderId,
        fulFillerAddress: address
      };
      
      const result = await buyListing(params, walletClient);
      
      setTransactions(prev => [{
        type: 'buyListing',
        result,
        timestamp: Date.now()
      }, ...prev]);
      
    } catch (error) {
      console.error('Buy listing failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getExplorerUrl = (txHash: string) => {
    const baseUrl = import.meta.env.VITE_DOMA_EXPLORER_BASE || 'https://explorer-testnet.doma.xyz';
    return `${baseUrl}/tx/${txHash}`;
  };

  if (!isConnected) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Doma Testnet Transaction Demo</CardTitle>
          <CardDescription>
            Connect your wallet to test Doma Orderbook SDK integration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription>
              Please connect your wallet to continue with the transaction demo.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  if (!isCorrectChain) {
    return (
      <Card className="w-full max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Doma Testnet Transaction Demo</CardTitle>
          <CardDescription>
            Switch to Doma Testnet to test transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription>
              Please switch to Doma Testnet (Chain ID: 97476) to continue.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Doma Testnet Transaction Demo</CardTitle>
          <CardDescription>
            Test Doma Orderbook SDK integration with real transactions on testnet
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            {/* Create Listing Form */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Create Listing</h3>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="contract">Contract Address</Label>
                  <Input
                    id="contract"
                    value={listingForm.contract}
                    onChange={(e) => setListingForm(prev => ({ ...prev, contract: e.target.value }))}
                    placeholder="0x..."
                  />
                </div>
                <div>
                  <Label htmlFor="tokenId">Token ID</Label>
                  <Input
                    id="tokenId"
                    value={listingForm.tokenId}
                    onChange={(e) => setListingForm(prev => ({ ...prev, tokenId: e.target.value }))}
                    placeholder="1"
                  />
                </div>
                <div>
                  <Label htmlFor="price">Price (Wei)</Label>
                  <Input
                    id="price"
                    value={listingForm.price}
                    onChange={(e) => setListingForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="1000000000000000000"
                  />
                </div>
                <Button 
                  onClick={handleCreateListing}
                  disabled={!canTransact || isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Listing'
                  )}
                </Button>
              </div>
            </div>

            {/* Buy Listing Form */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Buy Listing</h3>
              <div className="space-y-3">
                <div>
                  <Label htmlFor="orderId">Order ID</Label>
                  <Input
                    id="orderId"
                    value={buyForm.orderId}
                    onChange={(e) => setBuyForm(prev => ({ ...prev, orderId: e.target.value }))}
                    placeholder="order_1"
                  />
                </div>
                <div>
                  <Label htmlFor="fulFillerAddress">Your Address</Label>
                  <Input
                    id="fulFillerAddress"
                    value={address || ''}
                    disabled
                    className="bg-gray-50"
                  />
                </div>
                <Button 
                  onClick={handleBuyListing}
                  disabled={!canTransact || isLoading}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Buying...
                    </>
                  ) : (
                    'Buy Listing'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction Results */}
      {transactions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Transaction Results</CardTitle>
            <CardDescription>
              Recent transactions executed on Doma Testnet
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {transactions.map((tx, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      {tx.result.success ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                      <span className="font-medium">
                        {tx.type === 'createListing' ? 'Create Listing' : 'Buy Listing'}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(tx.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  
                  {tx.result.success ? (
                    <div className="space-y-2">
                      {tx.result.transactionHash && (
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium">Tx Hash:</span>
                          <a
                            href={getExplorerUrl(tx.result.transactionHash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline text-sm flex items-center"
                          >
                            {tx.result.transactionHash.slice(0, 10)}...{tx.result.transactionHash.slice(-8)}
                            <ExternalLink className="w-3 h-3 ml-1" />
                          </a>
                        </div>
                      )}
                      {tx.result.orderId && (
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium">Order ID:</span>
                          <span className="text-sm text-gray-600">{tx.result.orderId}</span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-red-600 text-sm">
                      Error: {tx.result.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default DomaTransactionDemo;