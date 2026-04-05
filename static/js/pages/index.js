function setPageMessage(type, text) {
  if (window.DAPP_UI?.setMessage) {
    window.DAPP_UI.setMessage(type, text);
  }
}

function shortAddress(value) {
  if (!value) return "";
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function sameAddress(left, right) {
  return Boolean(left) && Boolean(right) && left.toLowerCase() === right.toLowerCase();
}

function sanitizeAttr(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderEmpty(container, text) {
  container.innerHTML = `<div class="empty">${sanitizeAttr(text)}</div>`;
}

function renderMarketCards(listings) {
  const listNode = document.getElementById("market-list");
  const countNode = document.getElementById("listing-count");
  if (!listNode || !countNode) return;
  const currentAccount = window.DAPP_WALLET?.walletState?.account || "";

  countNode.textContent = `${listings.length} items`;
  if (!listings.length) {
    renderEmpty(listNode, "No NFTs are currently listed. Mint one and create a listing first.");
    return;
  }

  listNode.innerHTML = listings.map((item) => {
    const safeUri = sanitizeAttr(item.tokenURI || "");
    const isOwnListing = sameAddress(item.seller, currentAccount);
    const sellerText = isOwnListing ? "Seller: You" : `Seller: ${shortAddress(item.seller)}`;
    const buttonText = isOwnListing ? "Your Listing" : "Buy";
    const disabledAttr = isOwnListing ? "disabled" : "";
    return `
      <article class="nft-card">
        <img class="nft-card-media" src="${safeUri}" alt="NFT ${item.tokenId}" loading="lazy" />
        <div class="nft-card-content">
          <p class="nft-token">Listing #${item.listingId} · Token #${item.tokenId}</p>
          <p class="meta">${sellerText}</p>
          <p class="nft-price">${item.priceEth} ETH</p>
          <button class="btn btn-primary" data-buy-id="${item.listingId}" ${disabledAttr}>${buttonText}</button>
        </div>
      </article>
    `;
  }).join("");
}

async function loadMarket() {
  const listNode = document.getElementById("market-list");
  if (!listNode) return;

  try {
    setPageMessage("info", "Loading market data...");

    const { web3 } = window.DAPP_CONTRACT.assertContractReady();
    const listings = await window.DAPP_CONTRACT.getActiveListingsOnChain();

    const enriched = await Promise.all(
      listings.map(async (item) => {
        const tokenURI = await window.DAPP_CONTRACT.getTokenURIOnChain(item.tokenId);
        return {
          ...item,
          tokenURI,
          priceEth: window.DAPP_CONTRACT.fromWei(web3, item.price)
        };
      })
    );

    renderMarketCards(enriched);
    setPageMessage("success", "Market data refreshed.");
  } catch (err) {
    renderEmpty(listNode, "Unable to load market data. Check the wallet status and contract address.");
    setPageMessage("error", err.message || "Failed to load data");
  }
}

async function handleBuyClick(listingId) {
  try {
    setPageMessage("info", `Submitting purchase transaction for Listing #${listingId}...`);

    const account = await window.DAPP_WALLET.ensureWalletAndNetwork();
    const listings = await window.DAPP_CONTRACT.getActiveListingsOnChain();
    const target = listings.find((x) => Number(x.listingId) === Number(listingId));
    if (!target) {
      throw new Error("This listing does not exist or is no longer active");
    }
    if (sameAddress(target.seller, account)) {
      throw new Error("You cannot buy your own NFT listing. Use another wallet to test the purchase flow");
    }

    await window.DAPP_CONTRACT.buyNFTOnChain(target.listingId, target.price);
    setPageMessage("success", "Purchase successful. Refreshing market...");
    await loadMarket();
  } catch (err) {
    setPageMessage("error", err.message || "Purchase failed");
  }
}

function registerEvents() {
  const refreshBtn = document.getElementById("refresh-market");
  const listNode = document.getElementById("market-list");

  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadMarket);
  }

  if (listNode) {
    listNode.addEventListener("click", async (event) => {
      const btn = event.target.closest("[data-buy-id]");
      if (!btn) return;
      const listingId = Number(btn.getAttribute("data-buy-id"));
      if (!Number.isFinite(listingId) || listingId <= 0) return;
      await handleBuyClick(listingId);
    });
  }

  window.addEventListener("wallet:updated", loadMarket);
  window.addEventListener("contract:updated", loadMarket);
}

document.addEventListener("DOMContentLoaded", () => {
  registerEvents();
  loadMarket();
});
