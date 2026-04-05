function getActiveContractAddress() {
  return window.DAPP_CONFIG_HELPERS.getStoredContractAddress();
}

function assertContractReady() {
  const { contractABI } = window.DAPP_CONFIG;
  const contractAddress = getActiveContractAddress();
  const provider = window.DAPP_WALLET?.getEthereumProvider
    ? window.DAPP_WALLET.getEthereumProvider()
    : window.ethereum;

  if (!provider) {
    throw new Error("Please install MetaMask first");
  }
  if (!contractAddress || !window.DAPP_CONFIG_HELPERS.isValidAddress(contractAddress)) {
    throw new Error("Please enter and save a valid contract address at the top of the page first");
  }

  const web3 = new Web3(provider);
  const contract = new web3.eth.Contract(contractABI, contractAddress);
  return { web3, contract };
}

function toWei(web3, ethValue) {
  return web3.utils.toWei(String(ethValue), "ether");
}

function fromWei(web3, weiValue) {
  return Number(web3.utils.fromWei(String(weiValue), "ether"));
}

async function mintNFTOnChain(tokenURI) {
  const account = await window.DAPP_WALLET.ensureWalletAndNetwork();
  const { contract } = assertContractReady();

  const receipt = await contract.methods.mintNFT(tokenURI).send({ from: account });
  const eventData = receipt.events?.NFTMinted?.returnValues;
  return {
    receipt,
    tokenId: eventData ? Number(eventData.tokenId) : null
  };
}

async function listNFTOnChain(tokenId, priceEth) {
  const account = await window.DAPP_WALLET.ensureWalletAndNetwork();
  const { web3, contract } = assertContractReady();
  const priceWei = toWei(web3, priceEth);

  const receipt = await contract.methods.listNFT(tokenId, priceWei).send({ from: account });
  return { receipt };
}

async function buyNFTOnChain(listingId, priceWei) {
  const account = await window.DAPP_WALLET.ensureWalletAndNetwork();
  const { contract } = assertContractReady();

  const receipt = await contract.methods.buyNFT(listingId).send({
    from: account,
    value: String(priceWei)
  });

  return { receipt };
}

async function getActiveListingsOnChain() {
  const { contract } = assertContractReady();
  const listings = await contract.methods.getActiveListings().call();

  return listings.map((item) => ({
    listingId: Number(item.listingId),
    tokenId: Number(item.tokenId),
    seller: item.seller,
    price: item.price,
    active: item.active
  }));
}

async function getOwnedTokenIdsOnChain(ownerAddress) {
  const { contract } = assertContractReady();
  const tokenIds = await contract.methods.getOwnedTokenIds(ownerAddress).call();
  return tokenIds.map((id) => Number(id));
}

async function getTokenURIOnChain(tokenId) {
  const { contract } = assertContractReady();
  return await contract.methods.tokenURI(tokenId).call();
}

async function isListedOnChain(tokenId) {
  const { contract } = assertContractReady();
  return await contract.methods.isListed(tokenId).call();
}

window.DAPP_CONTRACT = {
  assertContractReady,
  toWei,
  fromWei,
  mintNFTOnChain,
  listNFTOnChain,
  buyNFTOnChain,
  getActiveListingsOnChain,
  getOwnedTokenIdsOnChain,
  getTokenURIOnChain,
  isListedOnChain
};
