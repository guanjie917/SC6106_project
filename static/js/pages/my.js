function setPageMessage(type, text) {
  if (window.DAPP_UI?.setMessage) {
    window.DAPP_UI.setMessage(type, text);
  }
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

async function buildOwnedCards(tokenIds) {
  const { web3 } = window.DAPP_CONTRACT.assertContractReady();

  return await Promise.all(tokenIds.map(async (tokenId) => {
    const tokenURI = await window.DAPP_CONTRACT.getTokenURIOnChain(tokenId);
    const listed = await window.DAPP_CONTRACT.isListedOnChain(tokenId);

    return {
      tokenId,
      tokenURI,
      listed,
      suggestedPrice: web3.utils.fromWei("10000000000000000", "ether")
    };
  }));
}

function renderOwnedCards(cards) {
  const listNode = document.getElementById("owned-list");
  const countNode = document.getElementById("owned-count");
  if (!listNode || !countNode) return;

  countNode.textContent = `${cards.length} items`;
  if (!cards.length) {
    renderEmpty(listNode, "This wallet does not own any NFTs yet. Go to Mint to create one.");
    return;
  }

  listNode.innerHTML = cards.map((card) => {
    const safeUri = sanitizeAttr(card.tokenURI || "");
    const disabledAttr = card.listed ? "disabled" : "";
    const listedText = card.listed ? "Listed" : "Not Listed";

    return `
      <article class="nft-card">
        <img class="nft-card-media" src="${safeUri}" alt="NFT ${card.tokenId}" loading="lazy" />
        <div class="nft-card-content">
          <p class="nft-token">Token #${card.tokenId}</p>
          <p class="meta">${listedText}</p>
          <form class="list-form" data-token-id="${card.tokenId}">
            <input type="number" min="0.0001" step="0.0001" value="${card.suggestedPrice}" ${disabledAttr} />
            <button class="btn btn-primary" type="submit" ${disabledAttr}>List NFT</button>
          </form>
        </div>
      </article>
    `;
  }).join("");
}

async function loadOwnedNFTs() {
  const listNode = document.getElementById("owned-list");

  try {
    setPageMessage("info", "Loading your NFTs...");
    const account = await window.DAPP_WALLET.ensureWalletAndNetwork();
    const tokenIds = await window.DAPP_CONTRACT.getOwnedTokenIdsOnChain(account);
    const cards = await buildOwnedCards(tokenIds);

    renderOwnedCards(cards);
    setPageMessage("success", "Your NFT list has been refreshed.");
  } catch (err) {
    if (listNode) {
      renderEmpty(listNode, "Unable to load NFTs. Connect your wallet and check the network and contract address.");
    }
    setPageMessage("error", err.message || "Failed to load NFTs");
  }
}

function bindListActions() {
  const listNode = document.getElementById("owned-list");
  if (!listNode) return;

  listNode.addEventListener("submit", async (event) => {
    const form = event.target.closest("form[data-token-id]");
    if (!form) return;
    event.preventDefault();

    const tokenId = Number(form.getAttribute("data-token-id"));
    const input = form.querySelector("input[type='number']");
    const priceEth = input ? Number(input.value) : 0;

    if (!Number.isFinite(tokenId) || tokenId <= 0) {
      setPageMessage("error", "Invalid token ID.");
      return;
    }
    if (!Number.isFinite(priceEth) || priceEth <= 0) {
      setPageMessage("error", "Price must be greater than 0 ETH.");
      return;
    }

    try {
      setPageMessage("info", `Creating listing for Token #${tokenId}...`);
      await window.DAPP_CONTRACT.listNFTOnChain(tokenId, priceEth);
      setPageMessage("success", `Token #${tokenId} listed successfully.`);
      await loadOwnedNFTs();
    } catch (err) {
      setPageMessage("error", err.message || "Listing failed");
    }
  });
}

function registerEvents() {
  const refreshBtn = document.getElementById("refresh-owned");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", loadOwnedNFTs);
  }

  window.addEventListener("wallet:updated", loadOwnedNFTs);
  window.addEventListener("contract:updated", loadOwnedNFTs);
}

document.addEventListener("DOMContentLoaded", () => {
  bindListActions();
  registerEvents();
  "Wallet imfo update"
  if(Window.DAPP_WALLET.walletState.account){
    loadOwnedNFTs();
  }
  
});
