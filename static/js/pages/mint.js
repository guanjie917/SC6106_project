function setPageMessage(type, text) {
  if (window.DAPP_UI?.setMessage) {
    window.DAPP_UI.setMessage(type, text);
  }
}

function bindMintForm() {
  const form = document.getElementById("mint-form");
  const tokenUriInput = document.getElementById("token-uri");
  const resultNode = document.getElementById("mint-result");
  const submitBtn = document.getElementById("mint-submit");

  if (!form || !tokenUriInput || !resultNode || !submitBtn) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const tokenURI = tokenUriInput.value.trim();
    if (!tokenURI) {
      setPageMessage("error", "Token URI cannot be empty.");
      return;
    }

    submitBtn.disabled = true;
    setPageMessage("info", "Submitting mint transaction...");
    resultNode.textContent = "";

    try {
      const { tokenId, receipt } = await window.DAPP_CONTRACT.mintNFTOnChain(tokenURI);
      const txHash = receipt?.transactionHash || "";
      resultNode.textContent = tokenId
        ? `Mint successful. Token ID: ${tokenId}, Tx: ${txHash}`
        : `Mint successful. Tx: ${txHash}`;
      setPageMessage("success", "Mint transaction confirmed.");
      form.reset();
    } catch (err) {
      setPageMessage("error", err.message || "Mint failed");
    } finally {
      submitBtn.disabled = false;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindMintForm();
});
