// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "https://github.com/OpenZeppelin/openzeppelin-contracts/blob/v5.0.2/contracts/utils/ReentrancyGuard.sol";

contract NFTMarketplace is ERC721URIStorage, ReentrancyGuard {
    struct Listing {
        uint256 listingId;
        uint256 tokenId;
        address seller;
        uint256 price;
        bool active;
    }

    uint256 public tokenIdCounter;
    uint256 public listingCount;

    mapping(uint256 => Listing) public listings;
    mapping(uint256 => bool) public isListed;

    event NFTMinted(address indexed owner, uint256 indexed tokenId, string tokenURI);
    event NFTListed(uint256 indexed listingId, uint256 indexed tokenId, address indexed seller, uint256 price);
    event NFTPurchased(
        uint256 indexed listingId,
        uint256 indexed tokenId,
        address indexed seller,
        address buyer,
        uint256 price
    );

    modifier onlyTokenOwner(uint256 tokenId) {
        require(ownerOf(tokenId) == msg.sender, "Only token owner can perform this action");
        _;
    }

    modifier listingExists(uint256 listingId) {
        require(listingId > 0 && listingId <= listingCount, "Listing does not exist");
        _;
    }

    modifier listingActive(uint256 listingId) {
        require(listings[listingId].active, "Listing is not active");
        _;
    }

    constructor() ERC721("SC6106 Mini Market NFT", "SCMKT") {}

    function mintNFT(string memory tokenURI) external returns (uint256) {
        require(bytes(tokenURI).length > 0, "Token URI cannot be empty");

        tokenIdCounter += 1;
        uint256 newTokenId = tokenIdCounter;

        _safeMint(msg.sender, newTokenId);
        _setTokenURI(newTokenId, tokenURI);

        emit NFTMinted(msg.sender, newTokenId, tokenURI);
        return newTokenId;
    }

    function listNFT(uint256 tokenId, uint256 price) external onlyTokenOwner(tokenId) {
        require(price > 0, "Price must be greater than zero");
        require(!isListed[tokenId], "Token is already listed");

        listingCount += 1;
        uint256 newListingId = listingCount;

        listings[newListingId] = Listing({
            listingId: newListingId,
            tokenId: tokenId,
            seller: msg.sender,
            price: price,
            active: true
        });

        isListed[tokenId] = true;

        emit NFTListed(newListingId, tokenId, msg.sender, price);
    }

    function buyNFT(uint256 listingId)
        external
        payable
        listingExists(listingId)
        listingActive(listingId)
        nonReentrant
    {
        Listing storage target = listings[listingId];

        require(msg.sender != target.seller, "Seller cannot buy own NFT");
        require(ownerOf(target.tokenId) == target.seller, "Seller is no longer token owner");
        require(msg.value == target.price, "Incorrect payment amount");

        target.active = false;
        isListed[target.tokenId] = false;

        address seller = target.seller;
        uint256 tokenId = target.tokenId;
        uint256 paid = msg.value;

        _transfer(seller, msg.sender, tokenId);

        (bool sent, ) = payable(seller).call{value: paid}("");
        require(sent, "Payment transfer failed");

        emit NFTPurchased(listingId, tokenId, seller, msg.sender, paid);
    }

    function getActiveListings() external view returns (Listing[] memory) {
        uint256 activeCount = 0;
        uint256 i;

        for (i = 1; i <= listingCount; i++) {
            if (listings[i].active) {
                activeCount += 1;
            }
        }

        Listing[] memory activeListings = new Listing[](activeCount);
        uint256 idx = 0;

        for (i = 1; i <= listingCount; i++) {
            if (listings[i].active) {
                activeListings[idx] = listings[i];
                idx += 1;
            }
        }

        return activeListings;
    }

    function getOwnedTokenIds(address owner) external view returns (uint256[] memory) {
        uint256 ownedCount = balanceOf(owner);
        uint256[] memory ownedTokenIds = new uint256[](ownedCount);

        if (ownedCount == 0) {
            return ownedTokenIds;
        }

        uint256 idx = 0;
        for (uint256 tokenId = 1; tokenId <= tokenIdCounter; tokenId++) {
            if (_ownerOf(tokenId) == owner) {
                ownedTokenIds[idx] = tokenId;
                idx += 1;
            }
        }

        return ownedTokenIds;
    }
}
