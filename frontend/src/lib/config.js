const apiBaseUrl =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8000';

const blockchain = {
  chainId: Number(import.meta.env.VITE_CHAIN_ID || 11155111),
  networkName: import.meta.env.VITE_NETWORK_NAME || 'Sepolia',
  contractAddress:
    import.meta.env.VITE_CONTRACT_ADDRESS ||
    '0xD22a71025fb24CADE9AA10851B259D9dca5Da5Fb',
  explorerBaseUrl:
    import.meta.env.VITE_EXPLORER_BASE_URL || 'https://sepolia.etherscan.io',
};

export const appConfig = {
  apiBaseUrl,
  blockchain,
};
