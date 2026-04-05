const walletState = {
  account: null,
  chainId: null,
  loggedIn: false
};

const WALLET_LOGIN_STORAGE_KEY = "nft_market_wallet_logged_in";

function getEthereumProvider() {
  if (!window.ethereum) {
    return null;
  }

  if (window.ethereum.providers && Array.isArray(window.ethereum.providers)) {
    const metamaskProvider = window.ethereum.providers.find((p) => p && p.isMetaMask);
    return metamaskProvider || window.ethereum;
  }

  return window.ethereum;
}

function shortenAddress(address) {
  if (!address) return "Not connected";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function setLoggedIn(value) {
  walletState.loggedIn = Boolean(value);
  if (walletState.loggedIn) {
    window.localStorage.setItem(WALLET_LOGIN_STORAGE_KEY, "1");
  } else {
    window.localStorage.removeItem(WALLET_LOGIN_STORAGE_KEY);
  }
}

function isLoggedInPersisted() {
  return window.localStorage.getItem(WALLET_LOGIN_STORAGE_KEY) === "1";
}

function updateWalletButtons() {
  const loginBtn = document.getElementById("wallet-login");
  const logoutBtn = document.getElementById("wallet-logout");
  if (!loginBtn || !logoutBtn) return;

  loginBtn.hidden = walletState.loggedIn;
  logoutBtn.hidden = !walletState.loggedIn;
}

function updateWalletDom() {
  const accountNode = document.getElementById("wallet-account");
  const chainNode = document.getElementById("wallet-chain");
  const statusNode = document.getElementById("wallet-status");
  if (!accountNode || !chainNode || !statusNode) return;

  accountNode.textContent = walletState.loggedIn && walletState.account
    ? shortenAddress(walletState.account)
    : "Not connected";

  const expected = window.DAPP_CONFIG.chainId.toLowerCase();
  const current = (walletState.chainId || "").toLowerCase();
  const chainOk = walletState.chainId && expected === current;

  chainNode.textContent = walletState.chainId
    ? `${window.DAPP_CONFIG.chainName} (${walletState.chainId})`
    : "Unknown network";

  statusNode.classList.remove("ok", "warn");
  if (!walletState.loggedIn) {
    statusNode.textContent = "Click Connect Wallet to sign in with MetaMask";
    statusNode.classList.add("warn");
  } else if (!walletState.account) {
    statusNode.textContent = "Wallet access not authorized. Please reconnect";
    statusNode.classList.add("warn");
  } else if (!chainOk) {
    statusNode.textContent = `Please switch to ${window.DAPP_CONFIG.chainName}`;
    statusNode.classList.add("warn");
  } else {
    statusNode.textContent = "Wallet and network are ready";
    statusNode.classList.add("ok");
  }

  updateWalletButtons();
}

async function syncWalletState() {
  const provider = getEthereumProvider();
  if (!provider) {
    updateWalletDom();
    return;
  }

  const chainId = await provider.request({ method: "eth_chainId" });
  walletState.chainId = chainId;

  if (!isLoggedInPersisted()) {
    walletState.account = null;
    setLoggedIn(false);
    updateWalletDom();
    return;
  }

  const accounts = await provider.request({ method: "eth_accounts" });
  walletState.account = accounts[0] || null;
  setLoggedIn(Boolean(walletState.account));
  updateWalletDom();
}

async function loginWallet() {
  const provider = getEthereumProvider();
  if (!provider) {
    throw new Error("MetaMask not detected. Please install the browser wallet first");
  }

  try {
    await provider.request({
      method: "wallet_requestPermissions",
      params: [{ eth_accounts: {} }]
    });
  } catch (err) {
    // ignore and continue to request accounts
  }

  const accounts = await provider.request({ method: "eth_requestAccounts" });
  walletState.account = accounts[0] || null;
  walletState.chainId = await provider.request({ method: "eth_chainId" });

  if (!walletState.account) {
    throw new Error("Account authorization was not granted. Please try again");
  }

  setLoggedIn(true);
  updateWalletDom();
  window.dispatchEvent(new CustomEvent("wallet:updated"));
  return walletState.account;
}

async function logoutWallet() {
  const provider = getEthereumProvider();
  if (provider) {
    try {
      await provider.request({
        method: "wallet_revokePermissions",
        params: [{ eth_accounts: {} }]
      });
    } catch (err) {
      // unsupported in some wallets
    }
  }

  walletState.account = null;
  setLoggedIn(false);
  updateWalletDom();
  window.dispatchEvent(new CustomEvent("wallet:updated"));
}

async function ensureWalletAndNetwork() {
  if (!walletState.loggedIn || !walletState.account) {
    throw new Error("Please connect your wallet first");
  }

  const expected = window.DAPP_CONFIG.chainId.toLowerCase();
  const current = (walletState.chainId || "").toLowerCase();
  if (expected !== current) {
    throw new Error(`Please switch to the ${window.DAPP_CONFIG.chainName} network before continuing`);
  }

  return walletState.account;
}

function registerWalletEvents() {
  const provider = getEthereumProvider();
  if (!provider) return;

  provider.on("accountsChanged", (accounts) => {
    walletState.account = accounts[0] || null;
    if (!walletState.account) {
      setLoggedIn(false);
    }
    updateWalletDom();
    window.dispatchEvent(new CustomEvent("wallet:updated"));
  });

  provider.on("chainChanged", (chainId) => {
    walletState.chainId = chainId;
    updateWalletDom();
    window.dispatchEvent(new CustomEvent("wallet:updated"));
  });
}

window.DAPP_WALLET = {
  walletState,
  getEthereumProvider,
  loginWallet,
  logoutWallet,
  ensureWalletAndNetwork,
  syncWalletState,
  registerWalletEvents,
  shortenAddress
};
