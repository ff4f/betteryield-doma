import { ethers } from 'ethers';
import { riskEngine, RiskViolation, formatRiskViolation } from './risk';
import { logger, logTransactionStart, logTransactionSuccess, logTransactionError, logExecutionSession, logRiskViolation } from './logger';

// Doma Testnet Configuration
const DOMA_TESTNET_CONFIG = {
  chainId: 97476,
  rpcUrl: import.meta.env.VITE_DOMA_RPC || 'https://rpc-testnet.doma.xyz',
  explorerUrl: import.meta.env.VITE_DOMA_EXPLORER_BASE || 'https://explorer-testnet.doma.xyz',
  apiUrl: import.meta.env.VITE_DOMA_API_URL || 'https://api-testnet.doma.xyz'
};

// Smart Contract ABIs (simplified for marketplace operations)
const MARKETPLACE_ABI = [
  'function createListing(uint256 tokenId, uint256 price, address paymentToken) external',
  'function createOffer(uint256 tokenId, uint256 price, address paymentToken) external payable',
  'function cancelListing(uint256 listingId) external',
  'function cancelOffer(uint256 offerId) external',
  'function acceptOffer(uint256 offerId) external',
  'function buyListing(uint256 listingId) external payable',
  'event ListingCreated(uint256 indexed tokenId, uint256 indexed listingId, address seller, uint256 price)',
  'event OfferCreated(uint256 indexed tokenId, uint256 indexed offerId, address buyer, uint256 price)',
  'event ListingCancelled(uint256 indexed listingId)',
  'event OfferCancelled(uint256 indexed offerId)'
];

// Mock marketplace contract address (replace with actual deployed address)
const MARKETPLACE_CONTRACT_ADDRESS = '0x1234567890123456789012345678901234567890';

// Utility function to get provider and signer
const getProviderAndSigner = async () => {
  if (!window.ethereum) {
    throw new Error('MetaMask not installed');
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  
  // Check if we're on the correct network
  const network = await provider.getNetwork();
  if (Number(network.chainId) !== DOMA_TESTNET_CONFIG.chainId) {
    // Request network switch
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${DOMA_TESTNET_CONFIG.chainId.toString(16)}` }],
      });
    } catch (switchError: any) {
      // Network doesn't exist, add it
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: `0x${DOMA_TESTNET_CONFIG.chainId.toString(16)}`,
            chainName: 'Doma Testnet',
            nativeCurrency: {
              name: 'ETH',
              symbol: 'ETH',
              decimals: 18
            },
            rpcUrls: [DOMA_TESTNET_CONFIG.rpcUrl],
            blockExplorerUrls: [DOMA_TESTNET_CONFIG.explorerUrl]
          }]
        });
      } else {
        throw switchError;
      }
    }
  }

  return { provider, signer };
};

// Create a listing for a domain token
export const createListing = async (tokenId: string, price: any) => {
  logTransactionStart('list', tokenId);
  
  try {
    const { signer } = await getProviderAndSigner();
    const contract = new ethers.Contract(MARKETPLACE_CONTRACT_ADDRESS, MARKETPLACE_ABI, signer);
    
    // Convert price to wei (assuming USDC with 6 decimals)
    const priceInWei = ethers.parseUnits(price.amount.toString(), 6);
    
    // USDC contract address on Doma Testnet (mock address)
    const usdcAddress = '0xA0b86a33E6441E6C7D5b0E4b8C8C8C8C8C8C8C8C';
    
    const tx = await contract.createListing(tokenId, priceInWei, usdcAddress);
    
    logTransactionSuccess(tx.hash, 'list', tokenId);
    
    return {
      txHash: tx.hash,
      explorerUrl: `${DOMA_TESTNET_CONFIG.explorerUrl}/tx/${tx.hash}`,
      wait: () => tx.wait()
    };
  } catch (error: any) {
    logTransactionError('list', tokenId, error.message, error.code);
    console.error('Error creating listing:', error);
    throw error;
  }
};

// Create an offer for a domain token
export const createOffer = async (tokenId: string, price: any) => {
  logTransactionStart('bid', tokenId);
  
  try {
    const { signer } = await getProviderAndSigner();
    const contract = new ethers.Contract(MARKETPLACE_CONTRACT_ADDRESS, MARKETPLACE_ABI, signer);
    
    // Convert price to wei
    const priceInWei = ethers.parseUnits(price.amount.toString(), 6);
    
    // USDC contract address on Doma Testnet (mock address)
    const usdcAddress = '0xA0b86a33E6441E6C7D5b0E4b8C8C8C8C8C8C8C8C';
    
    const tx = await contract.createOffer(tokenId, priceInWei, usdcAddress, {
      value: priceInWei // For native token offers
    });
    
    logTransactionSuccess(tx.hash, 'bid', tokenId);
    
    return {
      txHash: tx.hash,
      explorerUrl: `${DOMA_TESTNET_CONFIG.explorerUrl}/tx/${tx.hash}`,
      wait: () => tx.wait()
    };
  } catch (error: any) {
    logTransactionError('bid', tokenId, error.message, error.code);
    console.error('Error creating offer:', error);
    throw error;
  }
};

// Cancel an order (listing or offer)
export const cancelOrder = async (orderId: string, orderType: 'listing' | 'offer' = 'listing') => {
  try {
    const { signer } = await getProviderAndSigner();
    const contract = new ethers.Contract(MARKETPLACE_CONTRACT_ADDRESS, MARKETPLACE_ABI, signer);
    
    let tx;
    if (orderType === 'listing') {
      tx = await contract.cancelListing(orderId);
    } else {
      tx = await contract.cancelOffer(orderId);
    }
    
    return {
      txHash: tx.hash,
      explorerUrl: `${DOMA_TESTNET_CONFIG.explorerUrl}/tx/${tx.hash}`,
      wait: () => tx.wait()
    };
  } catch (error) {
    console.error('Error cancelling order:', error);
    throw error;
  }
};

// Execute auto-list for multiple domains with risk validation
export const executeAutoList = async (orders: any[]) => {
  const sessionStartTime = Date.now();
  
  try {
    // Start risk assessment session
    const sessionAssessment = riskEngine.startSession();
    if (!sessionAssessment.passed) {
      const errorMessages = sessionAssessment.violations.map(formatRiskViolation);
      sessionAssessment.violations.forEach(v => 
        logRiskViolation(v.type, v.severity, 'blocked', { 
          riskScore: sessionAssessment.riskScore,
          domain: 'session_validation'
        })
      );
      throw new Error(`Risk validation failed: ${errorMessages.join('; ')}`);
    }

    const results = [];
    const violations: RiskViolation[] = [];
    
    for (const order of orders) {
      // Validate domain
      const domainValidation = riskEngine.validateDomain(order.domain || `domain${order.tokenId}.eth`);
      if (!domainValidation.isValid) {
        violations.push(...domainValidation.violations);
        domainValidation.violations.forEach(v => 
          logRiskViolation(v.type, v.severity, 'blocked', { 
            riskScore: 50,
            domain: domainValidation.domain
          })
        );
        continue;
      }

      // Validate order (assuming current market price for slippage check)
      const orderValidation = riskEngine.validateOrder(
        order.tokenId,
        domainValidation.domain,
        parseFloat(order.price) || 0,
        parseFloat(order.price) || 0, // expected price
        parseFloat(order.price) || 0  // actual price (same for listings)
      );
      
      if (!orderValidation.isValid) {
        violations.push(...orderValidation.violations);
        orderValidation.violations.forEach(v => 
          logRiskViolation(v.type, v.severity, 'blocked', { 
            riskScore: 60,
            domain: domainValidation.domain,
            value: parseFloat(order.price) || 0
          })
        );
        continue;
      }

      // Execute the listing
      const result = await createListing(order.tokenId, order.price);
      
      // Record successful execution
      riskEngine.recordOrderExecution(parseFloat(order.price) || 0);
      
      results.push({
        tokenId: order.tokenId,
        domain: domainValidation.domain,
        txHash: result.txHash,
        explorerUrl: result.explorerUrl,
        status: 'pending',
        riskScore: 0
      });
      
      // Check for session timeout
      if (riskEngine.checkSessionTimeout()) {
        const timeoutViolation = {
          type: 'EXECUTION_TIMEOUT',
          message: 'Session execution timeout reached',
          severity: 'error',
          suggestion: 'Complete remaining orders in a new session.'
        } as RiskViolation;
        violations.push(timeoutViolation);
        logRiskViolation('EXECUTION_TIMEOUT', 'error', 'blocked', { 
          riskScore: 80,
          domain: 'session_timeout'
        });
        break;
      }
      
      // Wait a bit between transactions to avoid nonce issues
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Complete the session
    riskEngine.completeSession();
    
    // Log violations for monitoring
    if (violations.length > 0) {
      console.warn('Risk violations during auto-list execution:', violations.map(formatRiskViolation));
    }
    
    logExecutionSession('auto_list', {
      ordersProcessed: orders.length,
      ordersSuccessful: results.length,
      ordersFailed: violations.length,
      totalValue: results.reduce((sum, r) => sum + (parseFloat(r.domain) || 0), 0),
      duration: Date.now() - sessionStartTime,
      riskScore: violations.length > 0 ? 60 : 20,
      violationsCount: violations.length
    });
    
    return {
      results,
      violations,
      metrics: riskEngine.getCurrentMetrics()
    };
  } catch (error: any) {
    logger.error('execution', `Auto-list execution failed: ${error.message}`, {
      ordersProcessed: orders?.length || 0,
      duration: Date.now() - sessionStartTime
    });
    console.error('Error executing auto-list:', error);
    throw error;
  }
};

// Execute auto-bid for multiple domains with risk validation
export const executeAutoBid = async (orders: any[]) => {
  const sessionStartTime = Date.now();
  
  try {
    // Start risk assessment session
    const sessionAssessment = riskEngine.startSession();
    if (!sessionAssessment.passed) {
      const errorMessages = sessionAssessment.violations.map(formatRiskViolation);
      sessionAssessment.violations.forEach(v => 
        logRiskViolation(v.type, v.severity, 'blocked', { 
          riskScore: sessionAssessment.riskScore,
          domain: 'session_validation'
        })
      );
      throw new Error(`Risk validation failed: ${errorMessages.join('; ')}`);
    }

    const results = [];
    const violations: RiskViolation[] = [];
    
    for (const order of orders) {
      // Validate domain
      const domainValidation = riskEngine.validateDomain(order.domain || `domain${order.tokenId}.eth`);
      if (!domainValidation.isValid) {
        violations.push(...domainValidation.violations);
        domainValidation.violations.forEach(v => 
          logRiskViolation(v.type, v.severity, 'blocked', { 
            riskScore: 50,
            domain: domainValidation.domain
          })
        );
        continue;
      }

      // Validate order with potential slippage
      const expectedPrice = parseFloat(order.price) || 0;
      const marketPrice = expectedPrice * (1 + Math.random() * 0.02); // Simulate 0-2% slippage
      
      const orderValidation = riskEngine.validateOrder(
        order.tokenId,
        domainValidation.domain,
        expectedPrice,
        expectedPrice,
        marketPrice
      );
      
      if (!orderValidation.isValid) {
        violations.push(...orderValidation.violations);
        orderValidation.violations.forEach(v => 
          logRiskViolation(v.type, v.severity, 'blocked', { 
            riskScore: 60,
            domain: domainValidation.domain,
            value: expectedPrice
          })
        );
        continue;
      }

      // Execute the bid
      const result = await createOffer(order.tokenId, order.price);
      
      // Record successful execution
      riskEngine.recordOrderExecution(expectedPrice);
      
      results.push({
        tokenId: order.tokenId,
        domain: domainValidation.domain,
        txHash: result.txHash,
        explorerUrl: result.explorerUrl,
        status: 'pending',
        slippage: orderValidation.slippageBps,
        riskScore: orderValidation.violations.length * 10
      });
      
      // Check for session timeout
      if (riskEngine.checkSessionTimeout()) {
        const timeoutViolation = {
          type: 'EXECUTION_TIMEOUT',
          message: 'Session execution timeout reached',
          severity: 'error',
          suggestion: 'Complete remaining orders in a new session.'
        } as RiskViolation;
        violations.push(timeoutViolation);
        logRiskViolation('EXECUTION_TIMEOUT', 'error', 'blocked', { 
          riskScore: 80,
          domain: 'session_timeout'
        });
        break;
      }
      
      // Wait a bit between transactions to avoid nonce issues
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Complete the session
    riskEngine.completeSession();
    
    // Log violations for monitoring
    if (violations.length > 0) {
      console.warn('Risk violations during auto-bid execution:', violations.map(formatRiskViolation));
    }
    
    logExecutionSession('auto_bid', {
      ordersProcessed: orders.length,
      ordersSuccessful: results.length,
      ordersFailed: violations.length,
      totalValue: results.reduce((sum, r) => sum + (r.slippage || 0), 0),
      duration: Date.now() - sessionStartTime,
      riskScore: violations.length > 0 ? 60 : 20,
      violationsCount: violations.length,
      slippageAvg: results.length > 0 ? results.reduce((sum, r) => sum + (r.slippage || 0), 0) / results.length : 0
    });
    
    return {
      results,
      violations,
      metrics: riskEngine.getCurrentMetrics()
    };
  } catch (error: any) {
    logger.error('execution', `Auto-bid execution failed: ${error.message}`, {
      ordersProcessed: orders?.length || 0,
      duration: Date.now() - sessionStartTime
    });
    console.error('Error executing auto-bid:', error);
    throw error;
  }
};

// Utility function to check transaction status
export const checkTransactionStatus = async (txHash: string) => {
  try {
    const { provider } = await getProviderAndSigner();
    const receipt = await provider.getTransactionReceipt(txHash);
    
    if (!receipt) {
      return { status: 'pending' };
    }
    
    return {
      status: receipt.status === 1 ? 'success' : 'failed',
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString(),
      explorerUrl: `${DOMA_TESTNET_CONFIG.explorerUrl}/tx/${txHash}`
    };
  } catch (error) {
    console.error('Error checking transaction status:', error);
    return { status: 'error', error: error.message };
  }
};

// Get current gas price
export const getCurrentGasPrice = async () => {
  try {
    const { provider } = await getProviderAndSigner();
    const gasPrice = await provider.getFeeData();
    
    return {
      gasPrice: gasPrice.gasPrice?.toString(),
      maxFeePerGas: gasPrice.maxFeePerGas?.toString(),
      maxPriorityFeePerGas: gasPrice.maxPriorityFeePerGas?.toString()
    };
  } catch (error) {
    console.error('Error getting gas price:', error);
    throw error;
  }
};