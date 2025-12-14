import React, { useState, useEffect, useCallback } from 'react';
import { Wallet, Heart, Users, TrendingUp, AlertCircle, CheckCircle, ExternalLink, LogOut, Plus, Pause, Play, X, RefreshCw } from 'lucide-react';

// Contract Configuration
const CONTRACT_ADDRESS = '0xE5D5949cC0c4947ECD48754E4014c1e0BCC6b44e';
const ADMIN_ADDRESS = '0x35EB19e991e53A40cfA350Fd6303E42048ad7D02';
const EXPLORER_URL = 'https://sepolia.etherscan.io';
const SEPOLIA_CHAIN_ID = '0xaa36a7'; // 11155111 in hex
const SEPOLIA_CHAIN_ID_DECIMAL = 11155111;

const CONTRACT_ABI = [
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "uint256", "name": "ngoId", "type": "uint256"},
      {"indexed": true, "internalType": "address", "name": "donor", "type": "address"},
      {"indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256"}
    ],
    "name": "DonationMade",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "uint256", "name": "ngoId", "type": "uint256"},
      {"indexed": false, "internalType": "string", "name": "name", "type": "string"},
      {"indexed": false, "internalType": "address", "name": "wallet", "type": "address"}
    ],
    "name": "NGORegistered",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": false, "internalType": "bool", "name": "status", "type": "bool"}
    ],
    "name": "Paused",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {"indexed": true, "internalType": "uint256", "name": "ngoId", "type": "uint256"},
      {"indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256"}
    ],
    "name": "Withdrawal",
    "type": "event"
  },
  {"inputs": [], "name": "admin", "outputs": [{"internalType": "address", "name": "", "type": "address"}], "stateMutability": "view", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "ngoId", "type": "uint256"}], "name": "deactivateNGO", "outputs": [], "stateMutability": "nonpayable", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "ngoId", "type": "uint256"}], "name": "donate", "outputs": [], "stateMutability": "payable", "type": "function"},
  {"inputs": [{"internalType": "address", "name": "", "type": "address"}, {"internalType": "uint256", "name": "", "type": "uint256"}], "name": "donatedNGOs", "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "", "type": "uint256"}, {"internalType": "uint256", "name": "", "type": "uint256"}], "name": "donations", "outputs": [{"internalType": "address", "name": "donor", "type": "address"}, {"internalType": "uint256", "name": "amount", "type": "uint256"}, {"internalType": "uint256", "name": "timestamp", "type": "uint256"}], "stateMutability": "view", "type": "function"},
  {"inputs": [], "name": "getContractBalance", "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "ngoId", "type": "uint256"}, {"internalType": "uint256", "name": "index", "type": "uint256"}], "name": "getDonation", "outputs": [{"internalType": "address", "name": "", "type": "address"}, {"internalType": "uint256", "name": "", "type": "uint256"}, {"internalType": "uint256", "name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "ngoId", "type": "uint256"}], "name": "getNGODonationsCount", "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
  {"inputs": [], "name": "ngoCount", "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}], "stateMutability": "view", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "", "type": "uint256"}], "name": "ngos", "outputs": [{"internalType": "string", "name": "name", "type": "string"}, {"internalType": "string", "name": "description", "type": "string"}, {"internalType": "address", "name": "wallet", "type": "address"}, {"internalType": "uint256", "name": "totalReceived", "type": "uint256"}, {"internalType": "bool", "name": "active", "type": "bool"}], "stateMutability": "view", "type": "function"},
  {"inputs": [], "name": "paused", "outputs": [{"internalType": "bool", "name": "", "type": "bool"}], "stateMutability": "view", "type": "function"},
  {"inputs": [{"internalType": "string", "name": "_name", "type": "string"}, {"internalType": "string", "name": "_description", "type": "string"}, {"internalType": "address", "name": "_wallet", "type": "address"}], "name": "registerNGO", "outputs": [], "stateMutability": "nonpayable", "type": "function"},
  {"inputs": [{"internalType": "bool", "name": "_status", "type": "bool"}], "name": "togglePause", "outputs": [], "stateMutability": "nonpayable", "type": "function"},
  {"inputs": [{"internalType": "uint256", "name": "ngoId", "type": "uint256"}], "name": "withdraw", "outputs": [], "stateMutability": "nonpayable", "type": "function"}
];

// Utility Functions
const formatEther = (wei) => {
  if (!wei) return '0.0';
  const eth = Number(wei) / 1e18;
  return eth.toFixed(4);
};

const parseEther = (eth) => {
  return BigInt(Math.floor(parseFloat(eth) * 1e18));
};

const shortenAddress = (address) => {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

// Notification Component
const Notification = ({ type, message, txHash, onClose }) => {
  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-500" />,
    error: <AlertCircle className="w-5 h-5 text-red-500" />,
    info: <AlertCircle className="w-5 h-5 text-blue-500" />
  };

  const bgColors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    info: 'bg-blue-50 border-blue-200'
  };

  return (
    <div className={`fixed top-4 right-4 max-w-md p-4 border-2 rounded-xl shadow-lg ${bgColors[type]} z-50`}>
      <div className="flex items-start gap-3">
        {icons[type]}
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-900">{message}</p>
          {txHash && (
            <a
              href={`${EXPLORER_URL}/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1"
            >
              View on Explorer <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// Main App Component
export default function App() {
  const [account, setAccount] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [notification, setNotification] = useState(null);
  const [ngoCount, setNgoCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Check if user is admin
  const isAdmin = account?.toLowerCase() === ADMIN_ADDRESS.toLowerCase();
  const isWrongNetwork = account && chainId !== SEPOLIA_CHAIN_ID_DECIMAL;

  // Show notification helper
  const showNotification = useCallback((type, message, txHash = null) => {
    setNotification({ type, message, txHash });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  // Initialize Web3
  useEffect(() => {
    if (typeof window.ethereum !== 'undefined') {
      // Get initial account and chain
      window.ethereum.request({ method: 'eth_accounts' })
        .then(accounts => {
          if (accounts.length > 0) {
            setAccount(accounts[0]);
          }
        });

      window.ethereum.request({ method: 'eth_chainId' })
        .then(chain => setChainId(parseInt(chain, 16)));

      // Listen for account changes
      window.ethereum.on('accountsChanged', (accounts) => {
        setAccount(accounts.length > 0 ? accounts[0] : null);
      });

      // Listen for chain changes
      window.ethereum.on('chainChanged', (chain) => {
        setChainId(parseInt(chain, 16));
        window.location.reload();
      });
    }

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, []);

  // Fetch contract data
  useEffect(() => {
    if (!account || isWrongNetwork) return;

    const fetchContractData = async () => {
      try {
        const provider = window.ethereum;
        
        // Get NGO count
        const countData = await provider.request({
          method: 'eth_call',
          params: [{
            to: CONTRACT_ADDRESS,
            data: '0xa9d6848d' // ngoCount()
          }, 'latest']
        });
        setNgoCount(parseInt(countData, 16));

        // Get paused status
        const pausedData = await provider.request({
          method: 'eth_call',
          params: [{
            to: CONTRACT_ADDRESS,
            data: '0x5c975abb' // paused()
          }, 'latest']
        });
        setIsPaused(parseInt(pausedData, 16) === 1);
      } catch (error) {
        console.error('Error fetching contract data:', error);
      }
    };

    fetchContractData();
    const interval = setInterval(fetchContractData, 10000);
    return () => clearInterval(interval);
  }, [account, isWrongNetwork, refreshKey]);

  // Connect wallet
  const handleConnect = async () => {
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });
      setAccount(accounts[0]);
    } catch (error) {
      showNotification('error', 'Failed to connect wallet');
    }
  };

  // Switch network
  const handleSwitchNetwork = async () => {
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SEPOLIA_CHAIN_ID }]
      });
    } catch (error) {
      if (error.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: SEPOLIA_CHAIN_ID,
              chainName: 'Sepolia',
              nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
              rpcUrls: ['https://rpc.sepolia.org'],
              blockExplorerUrls: ['https://sepolia.etherscan.io']
            }]
          });
        } catch (addError) {
          showNotification('error', 'Failed to add Sepolia network');
        }
      } else {
        showNotification('error', 'Failed to switch network');
      }
    }
  };

  // Disconnect wallet
  const handleDisconnect = () => {
    setAccount(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-3 rounded-2xl shadow-lg">
                <Heart className="w-8 h-8 text-white" fill="white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  NGO Donation Platform
                </h1>
                <p className="text-sm text-gray-600">Ethereum Sepolia Testnet</p>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {isPaused && (
                <div className="flex items-center gap-2 bg-red-100 text-red-700 px-4 py-2 rounded-xl">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm font-medium">Contract Paused</span>
                </div>
              )}
              
              {account ? (
                <div className="flex items-center gap-3">
                  {isWrongNetwork ? (
                    <button
                      onClick={handleSwitchNetwork}
                      className="bg-red-500 hover:bg-red-600 text-white px-6 py-3 rounded-xl font-medium transition-all shadow-lg"
                    >
                      Switch to Sepolia
                    </button>
                  ) : (
                    <>
                      <div className="bg-gradient-to-r from-purple-100 to-pink-100 px-4 py-3 rounded-xl border-2 border-purple-200">
                        <p className="text-xs text-gray-600">Connected</p>
                        <p className="font-mono text-sm font-medium">{shortenAddress(account)}</p>
                      </div>
                      <button
                        onClick={handleDisconnect}
                        className="bg-white hover:bg-gray-50 border-2 border-gray-200 p-3 rounded-xl transition-all"
                      >
                        <LogOut className="w-5 h-5 text-gray-600" />
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <button
                  onClick={handleConnect}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-3 rounded-xl font-medium transition-all shadow-lg flex items-center gap-2"
                >
                  <Wallet className="w-5 h-5" />
                  Connect Wallet
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Notification */}
      {notification && (
        <Notification
          type={notification.type}
          message={notification.message}
          txHash={notification.txHash}
          onClose={() => setNotification(null)}
        />
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!account ? (
          <ConnectPrompt onConnect={handleConnect} />
        ) : isWrongNetwork ? (
          <WrongNetworkPrompt onSwitch={handleSwitchNetwork} />
        ) : (
          <>
            {/* Admin Controls */}
            {isAdmin && (
              <AdminPanel
                isPaused={isPaused}
                showNotification={showNotification}
                onRegister={() => setShowRegisterModal(true)}
                onRefresh={() => setRefreshKey(prev => prev + 1)}
                account={account}
              />
            )}

            {/* Tabs */}
            <div className="mb-8">
              <div className="flex gap-2 bg-white p-2 rounded-2xl shadow-lg border-2 border-gray-100 inline-flex flex-wrap">
                <button
                  onClick={() => setActiveTab('all')}
                  className={`px-6 py-3 rounded-xl font-medium transition-all ${
                    activeTab === 'all'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  All NGOs
                </button>
                <button
                  onClick={() => setActiveTab('my-donations')}
                  className={`px-6 py-3 rounded-xl font-medium transition-all ${
                    activeTab === 'my-donations'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  My Donations
                </button>
                <button
                  onClick={() => setActiveTab('my-ngo')}
                  className={`px-6 py-3 rounded-xl font-medium transition-all ${
                    activeTab === 'my-ngo'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  My NGO
                </button>
              </div>
            </div>

            {/* Content */}
            {activeTab === 'all' && (
              <NGOList
                ngoCount={ngoCount}
                account={account}
                isAdmin={isAdmin}
                isPaused={isPaused}
                showNotification={showNotification}
                refreshKey={refreshKey}
              />
            )}
            {activeTab === 'my-donations' && (
              <MyDonations
                account={account}
                ngoCount={ngoCount}
                showNotification={showNotification}
              />
            )}
            {activeTab === 'my-ngo' && (
              <MyNGOPanel
                account={account}
                ngoCount={ngoCount}
                showNotification={showNotification}
                refreshKey={refreshKey}
              />
            )}
          </>
        )}
      </main>

      {/* Register Modal */}
      {showRegisterModal && (
        <RegisterNGOModal
          onClose={() => setShowRegisterModal(false)}
          showNotification={showNotification}
          onSuccess={() => {
            setRefreshKey(prev => prev + 1);
            setShowRegisterModal(false);
          }}
          account={account}
        />
      )}
    </div>
  );
}

// Connect Prompt Component
function ConnectPrompt({ onConnect }) {
  return (
    <div className="text-center py-20">
      <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md mx-auto border-2 border-gray-100">
        <div className="bg-gradient-to-br from-purple-500 to-pink-500 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
          <Wallet className="w-10 h-10 text-white" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Connect Your Wallet</h2>
        <p className="text-gray-600 mb-8">
          Connect your MetaMask wallet to start donating to NGOs on Ethereum Sepolia
        </p>
        <button
          onClick={onConnect}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-8 py-4 rounded-xl font-medium transition-all shadow-lg"
        >
          Connect MetaMask
        </button>
      </div>
    </div>
  );
}

// Wrong Network Prompt
function WrongNetworkPrompt({ onSwitch }) {
  return (
    <div className="text-center py-20">
      <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md mx-auto border-2 border-red-200">
        <div className="bg-red-100 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-3">Wrong Network</h2>
        <p className="text-gray-600 mb-8">
          Please switch to Ethereum Sepolia testnet to continue
        </p>
        <button
          onClick={onSwitch}
          className="w-full bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-xl font-medium transition-all shadow-lg"
        >
          Switch to Sepolia
        </button>
      </div>
    </div>
  );
}

// Admin Panel Component
function AdminPanel({ isPaused, showNotification, onRegister, onRefresh, account }) {
  const [isPending, setIsPending] = useState(false);

  const handleTogglePause = async () => {
    setIsPending(true);
    try {
      const data = '0x0ffaa001' + (isPaused ? '0'.padStart(64, '0') : '1'.padStart(64, '0'));
      
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: account,
          to: CONTRACT_ADDRESS,
          data: data
        }]
      });

      showNotification('success', 'Transaction submitted! Waiting for confirmation...', txHash);
      
      // Wait for transaction
      let receipt = null;
      while (!receipt) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        receipt = await window.ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash]
        });
      }

      if (receipt.status === '0x1') {
        showNotification('success', 'Contract pause status updated!', txHash);
        onRefresh();
      } else {
        showNotification('error', 'Transaction failed');
      }
    } catch (error) {
      showNotification('error', error.message || 'Failed to toggle pause');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-3xl shadow-2xl p-8 mb-8 text-white">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold mb-2">Admin Panel</h2>
          <p className="text-purple-100">Manage NGOs and platform settings</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={onRegister}
            disabled={isPending}
            className="bg-white text-purple-600 hover:bg-gray-50 px-6 py-3 rounded-xl font-medium transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
          >
            <Plus className="w-5 h-5" />
            Register NGO
          </button>
          <button
            onClick={handleTogglePause}
            disabled={isPending}
            className="bg-white/20 hover:bg-white/30 backdrop-blur-lg px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isPending ? (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
            ) : isPaused ? (
              <><Play className="w-5 h-5" /> Unpause</>
            ) : (
              <><Pause className="w-5 h-5" /> Pause</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// NGO List Component
function NGOList({ ngoCount, account, isAdmin, isPaused, showNotification, refreshKey }) {
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNGOs = async () => {
      if (!ngoCount || ngoCount === 0) {
        setLoading(false);
        setNgos([]);
        return;
      }

      setLoading(true);
      const ngoList = [];

      try {
        for (let i = 1; i <= ngoCount; i++) {
          // Function selector for ngos(uint256)
          const data = '0xb949d161' + i.toString(16).padStart(64, '0');
          
          const result = await window.ethereum.request({
            method: 'eth_call',
            params: [{
              to: CONTRACT_ADDRESS,
              data: data
            }, 'latest']
          });

          // Decode the result (simplified - in production use proper ABI decoder)
          if (result && result !== '0x') {
            // Parse the returned data
            const cleanResult = result.slice(2);
            
            // Extract name (offset at position 0)
            const nameOffset = parseInt(cleanResult.slice(0, 64), 16) * 2;
            const nameLength = parseInt(cleanResult.slice(nameOffset, nameOffset + 64), 16) * 2;
            const nameHex = cleanResult.slice(nameOffset + 64, nameOffset + 64 + nameLength);
            const name = decodeURIComponent(nameHex.match(/.{2}/g).map(byte => '%' + byte).join(''));

            // Extract description (offset at position 1)
            const descOffset = parseInt(cleanResult.slice(64, 128), 16) * 2;
            const descLength = parseInt(cleanResult.slice(descOffset, descOffset + 64), 16) * 2;
            const descHex = cleanResult.slice(descOffset + 64, descOffset + 64 + descLength);
            const description = decodeURIComponent(descHex.match(/.{2}/g).map(byte => '%' + byte).join(''));

            // Extract wallet address (position 2)
            const wallet = '0x' + cleanResult.slice(152, 192);

            // Extract totalReceived (position 3)
            const totalReceived = BigInt('0x' + cleanResult.slice(192, 256));

            // Extract active status (position 4)
            const active = parseInt(cleanResult.slice(256, 320), 16) === 1;

            ngoList.push({
              id: i,
              name: name || `NGO ${i}`,
              description: description || 'No description available',
              wallet,
              totalReceived,
              active
            });
          }
        }
      } catch (error) {
        console.error('Error fetching NGOs:', error);
        showNotification('error', 'Failed to fetch NGO data');
      }

      setNgos(ngoList);
      setLoading(false);
    };

    fetchNGOs();
  }, [ngoCount, refreshKey, showNotification]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-white rounded-2xl shadow-lg p-6 animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        ))}
      </div>
    );
  }

  if (ngos.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="bg-white rounded-3xl shadow-lg p-12 max-w-md mx-auto">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 mb-2">No NGOs Yet</h3>
          <p className="text-gray-600">Be the first to register an NGO!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {ngos.map(ngo => (
        <NGOCard
          key={ngo.id}
          ngo={ngo}
          account={account}
          isAdmin={isAdmin}
          isPaused={isPaused}
          showNotification={showNotification}
        />
      ))}
    </div>
  );
}

// NGO Card Component
function NGOCard({ ngo, account, isAdmin, isPaused, showNotification }) {
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  return (
    <>
      <div className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all border-2 border-gray-100 overflow-hidden group">
        <div className="bg-gradient-to-br from-purple-500 to-pink-500 p-6 text-white">
          <h3 className="text-xl font-bold mb-2">{ngo.name}</h3>
          <p className="text-sm text-purple-100 line-clamp-2">{ngo.description}</p>
        </div>
        
        <div className="p-6">
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Total Raised</span>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${ngo.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {ngo.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{formatEther(ngo.totalReceived)} ETH</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setShowDetailsModal(true)}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-3 rounded-xl font-medium transition-all"
            >
              Details
            </button>
            <button
              onClick={() => setShowDonateModal(true)}
              disabled={!ngo.active || isPaused}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-4 py-3 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Heart className="w-4 h-4" />
              Donate
            </button>
          </div>
        </div>
      </div>

      {showDonateModal && (
        <DonateModal
          ngo={ngo}
          onClose={() => setShowDonateModal(false)}
          showNotification={showNotification}
          account={account}
        />
      )}

      {showDetailsModal && (
        <NGODetailsModal
          ngo={ngo}
          onClose={() => setShowDetailsModal(false)}
          isAdmin={isAdmin}
          showNotification={showNotification}
          account={account}
        />
      )}
    </>
  );
}

// Donate Modal
function DonateModal({ ngo, onClose, showNotification, account }) {
  const [amount, setAmount] = useState('');
  const [isPending, setIsPending] = useState(false);

  const handleDonate = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      showNotification('error', 'Please enter a valid donation amount');
      return;
    }

    setIsPending(true);
    try {
      const value = '0x' + parseEther(amount).toString(16);
      const data = '0xed88c68e' + ngo.id.toString(16).padStart(64, '0');
      
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: account,
          to: CONTRACT_ADDRESS,
          data: data,
          value: value
        }]
      });

      showNotification('success', 'Donation submitted! Waiting for confirmation...', txHash);
      
      // Wait for transaction
      let receipt = null;
      while (!receipt) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        receipt = await window.ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash]
        });
      }

      if (receipt.status === '0x1') {
        showNotification('success', `Successfully donated ${amount} ETH to ${ngo.name}!`, txHash);
        onClose();
      } else {
        showNotification('error', 'Transaction failed');
      }
    } catch (error) {
      showNotification('error', error.message || 'Donation failed');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Donate to {ngo.name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Donation Amount (ETH)
          </label>
          <input
            type="number"
            step="0.001"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.0"
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none text-lg"
          />
        </div>

        <button
          onClick={handleDonate}
          disabled={isPending || !amount}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-4 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isPending ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
              Processing...
            </>
          ) : (
            <>
              <Heart className="w-5 h-5" fill="white" />
              Donate {amount || '0'} ETH
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// NGO Details Modal
function NGODetailsModal({ ngo, onClose, isAdmin, showNotification, account }) {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [donationCount, setDonationCount] = useState(0);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    const fetchDonations = async () => {
      try {
        // Get donation count
        const countData = '0x8c172fa5' + ngo.id.toString(16).padStart(64, '0');
        const countResult = await window.ethereum.request({
          method: 'eth_call',
          params: [{
            to: CONTRACT_ADDRESS,
            data: countData
          }, 'latest']
        });
        const count = parseInt(countResult, 16);
        setDonationCount(count);

        if (count > 0) {
          const donationList = [];
          for (let i = 0; i < Math.min(count, 10); i++) {
            const data = '0x362a3c5d' + 
              ngo.id.toString(16).padStart(64, '0') + 
              i.toString(16).padStart(64, '0');
            
            const result = await window.ethereum.request({
              method: 'eth_call',
              params: [{
                to: CONTRACT_ADDRESS,
                data: data
              }, 'latest']
            });

            if (result && result !== '0x') {
              const cleanResult = result.slice(2);
              const donor = '0x' + cleanResult.slice(24, 64);
              const amount = BigInt('0x' + cleanResult.slice(64, 128));
              const timestamp = BigInt('0x' + cleanResult.slice(128, 192));

              donationList.push({ donor, amount, timestamp });
            }
          }
          setDonations(donationList);
        }
      } catch (error) {
        console.error('Error fetching donations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDonations();
  }, [ngo.id]);

  const handleDeactivate = async () => {
    setIsPending(true);
    try {
      const data = '0x7c0c0b3b' + ngo.id.toString(16).padStart(64, '0');
      
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: account,
          to: CONTRACT_ADDRESS,
          data: data
        }]
      });

      showNotification('success', 'Transaction submitted!', txHash);
      
      let receipt = null;
      while (!receipt) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        receipt = await window.ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash]
        });
      }

      if (receipt.status === '0x1') {
        showNotification('success', 'NGO deactivated successfully!', txHash);
        onClose();
      } else {
        showNotification('error', 'Transaction failed');
      }
    } catch (error) {
      showNotification('error', error.message || 'Failed to deactivate NGO');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-8 my-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">{ngo.name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Description</h3>
            <p className="text-gray-900">{ngo.description}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Wallet Address</h3>
            <div className="flex items-center gap-2">
              <code className="text-sm bg-gray-100 px-3 py-2 rounded-lg font-mono break-all">
                {ngo.wallet}
              </code>
              <a
                href={`${EXPLORER_URL}/address/${ngo.wallet}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-purple-600 hover:text-purple-700"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">Total Received</h3>
            <p className="text-3xl font-bold text-gray-900">
              {formatEther(ngo.totalReceived)} ETH
            </p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">
              Recent Donations ({donationCount})
            </h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {loading ? (
                <p className="text-gray-500 text-center py-4">Loading...</p>
              ) : donations.length > 0 ? (
                donations.map((d, i) => (
                  <div key={i} className="bg-gray-50 p-3 rounded-lg flex items-center justify-between">
                    <div>
                      <code className="text-xs font-mono">{shortenAddress(d.donor)}</code>
                      <p className="text-sm text-gray-600">
                        {new Date(Number(d.timestamp) * 1000).toLocaleDateString()}
                      </p>
                    </div>
                    <p className="font-bold">{formatEther(d.amount)} ETH</p>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No donations yet</p>
              )}
            </div>
          </div>

          {isAdmin && ngo.active && (
            <button
              onClick={handleDeactivate}
              disabled={isPending}
              className="w-full bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-xl font-medium transition-all disabled:opacity-50"
            >
              {isPending ? 'Processing...' : 'Deactivate NGO'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Register NGO Modal
function RegisterNGOModal({ onClose, showNotification, onSuccess, account }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    wallet: ''
  });
  const [isPending, setIsPending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.description || !formData.wallet) {
      showNotification('error', 'Please fill all fields');
      return;
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(formData.wallet)) {
      showNotification('error', 'Invalid wallet address');
      return;
    }

    setIsPending(true);
    try {
      // Encode function call: registerNGO(string,string,address)
      const nameHex = Array.from(formData.name).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
      const descHex = Array.from(formData.description).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
      
      const data = '0x5847a6a6' + // function selector
        '0'.repeat(64 - 2) + '60' + // offset to name
        '0'.repeat(64 - 2) + (96 + Math.ceil(formData.name.length / 32) * 32).toString(16).padStart(2, '0') + // offset to description
        formData.wallet.slice(2).padStart(64, '0') + // wallet address
        formData.name.length.toString(16).padStart(64, '0') + // name length
        nameHex.padEnd(Math.ceil(formData.name.length / 32) * 64, '0') + // name data
        formData.description.length.toString(16).padStart(64, '0') + // description length
        descHex.padEnd(Math.ceil(formData.description.length / 32) * 64, '0'); // description data
      
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: account,
          to: CONTRACT_ADDRESS,
          data: data
        }]
      });

      showNotification('success', 'Registration submitted!', txHash);
      
      let receipt = null;
      while (!receipt) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        receipt = await window.ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash]
        });
      }

      if (receipt.status === '0x1') {
        showNotification('success', 'NGO registered successfully!', txHash);
        onSuccess();
      } else {
        showNotification('error', 'Transaction failed');
      }
    } catch (error) {
      showNotification('error', error.message || 'Failed to register NGO');
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Register New NGO</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              NGO Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
              placeholder="Save the Children"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none"
              placeholder="Help children around the world..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Wallet Address
            </label>
            <input
              type="text"
              value={formData.wallet}
              onChange={(e) => setFormData({...formData, wallet: e.target.value})}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 focus:outline-none font-mono text-sm"
              placeholder="0x..."
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-4 rounded-xl font-medium transition-all disabled:opacity-50"
          >
            {isPending ? 'Registering...' : 'Register NGO'}
          </button>
        </form>
      </div>
    </div>
  );
}

// My Donations Component
function MyDonations({ account, ngoCount, showNotification }) {
  const [myDonations, setMyDonations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMyDonations = async () => {
      if (!ngoCount) {
        setLoading(false);
        return;
      }

      const donations = [];
      try {
        for (let ngoId = 1; ngoId <= ngoCount; ngoId++) {
          const countData = '0x8c172fa5' + ngoId.toString(16).padStart(64, '0');
          const countResult = await window.ethereum.request({
            method: 'eth_call',
            params: [{
              to: CONTRACT_ADDRESS,
              data: countData
            }, 'latest']
          });
          const count = parseInt(countResult, 16);

          for (let i = 0; i < count; i++) {
            const data = '0x362a3c5d' + 
              ngoId.toString(16).padStart(64, '0') + 
              i.toString(16).padStart(64, '0');
            
            const result = await window.ethereum.request({
              method: 'eth_call',
              params: [{
                to: CONTRACT_ADDRESS,
                data: data
              }, 'latest']
            });

            if (result && result !== '0x') {
              const cleanResult = result.slice(2);
              const donor = '0x' + cleanResult.slice(24, 64);
              
              if (donor.toLowerCase() === account.toLowerCase()) {
                const amount = BigInt('0x' + cleanResult.slice(64, 128));
                const timestamp = BigInt('0x' + cleanResult.slice(128, 192));
                donations.push({ ngoId, amount, timestamp });
              }
            }
          }
        }
        setMyDonations(donations);
      } catch (error) {
        console.error('Error fetching donations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMyDonations();
  }, [account, ngoCount]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <h2 className="text-2xl font-bold mb-6">My Donation History</h2>
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold mb-6">My Donation History</h2>
      {myDonations.length > 0 ? (
        <div className="space-y-4">
          {myDonations.map((d, i) => (
            <div key={i} className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-xl border-2 border-purple-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">NGO ID: {d.ngoId}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(Number(d.timestamp) * 1000).toLocaleDateString()}
                  </p>
                </div>
                <p className="text-xl font-bold text-purple-600">
                  {formatEther(d.amount)} ETH
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">You haven't made any donations yet</p>
        </div>
      )}
    </div>
  );
}

// My NGO Panel Component
function MyNGOPanel({ account, ngoCount, showNotification, refreshKey }) {
  const [myNGO, setMyNGO] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    const findMyNGO = async () => {
      if (!ngoCount) {
        setLoading(false);
        return;
      }

      try {
        for (let i = 1; i <= ngoCount; i++) {
          const data = '0xb949d161' + i.toString(16).padStart(64, '0');
          const result = await window.ethereum.request({
            method: 'eth_call',
            params: [{
              to: CONTRACT_ADDRESS,
              data: data
            }, 'latest']
          });

          if (result && result !== '0x') {
            const cleanResult = result.slice(2);
            const wallet = '0x' + cleanResult.slice(152, 192);

            if (wallet.toLowerCase() === account.toLowerCase()) {
              const nameOffset = parseInt(cleanResult.slice(0, 64), 16) * 2;
              const nameLength = parseInt(cleanResult.slice(nameOffset, nameOffset + 64), 16) * 2;
              const nameHex = cleanResult.slice(nameOffset + 64, nameOffset + 64 + nameLength);
              const name = decodeURIComponent(nameHex.match(/.{2}/g).map(byte => '%' + byte).join(''));

              const totalReceived = BigInt('0x' + cleanResult.slice(192, 256));
              const active = parseInt(cleanResult.slice(256, 320), 16) === 1;

              setMyNGO({ id: i, name, wallet, totalReceived, active });
              break;
            }
          }
        }
      } catch (error) {
        console.error('Error finding NGO:', error);
      } finally {
        setLoading(false);
      }
    };

    findMyNGO();
  }, [account, ngoCount, refreshKey]);

  const handleWithdraw = async () => {
    if (!myNGO) return;

    setIsPending(true);
    try {
      const data = '0x2e1a7d4d' + myNGO.id.toString(16).padStart(64, '0');
      
      const txHash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: account,
          to: CONTRACT_ADDRESS,
          data: data
        }]
      });

      showNotification('success', 'Withdrawal submitted!', txHash);
      
      let receipt = null;
      while (!receipt) {
        await new Promise(resolve => setTimeout(resolve, 2000));
        receipt = await window.ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash]
        });
      }

      if (receipt.status === '0x1') {
        showNotification('success', 'Withdrawal successful!', txHash);
      } else {
        showNotification('error', 'Transaction failed');
      }
    } catch (error) {
      showNotification('error', error.message || 'Withdrawal failed');
    } finally {
      setIsPending(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        </div>
      </div>
    );
  }

  if (!myNGO) {
    return (
      <div className="text-center py-20">
        <div className="bg-white rounded-3xl shadow-lg p-12 max-w-md mx-auto">
          <Users className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 mb-2">No NGO Found</h3>
          <p className="text-gray-600">Your wallet is not registered as an NGO</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <h2 className="text-2xl font-bold mb-6">My NGO Dashboard: {myNGO.name}</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-xl border-2 border-purple-100">
          <p className="text-sm text-gray-600 mb-2">Total Received</p>
          <p className="text-3xl font-bold text-purple-600">
            {formatEther(myNGO.totalReceived)} ETH
          </p>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-6 rounded-xl border-2 border-green-100">
          <p className="text-sm text-gray-600 mb-2">Status</p>
          <p className="text-xl font-bold text-green-600">
            {myNGO.active ? 'Active' : 'Inactive'}
          </p>
        </div>
      </div>

      <button
        onClick={handleWithdraw}
        disabled={isPending || !myNGO.active}
        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-4 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isPending ? 'Processing...' : 'Withdraw Funds'}
      </button>
    </div>
  );
}
