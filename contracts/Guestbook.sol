// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title Guestbook
/// @notice Anyone can sign with a short message. Messages live onchain forever.
///         The owner can hide an entry from apps, but cannot delete or edit it.
contract Guestbook is Ownable {
    uint256 public constant MAX_LENGTH = 140; // bytes
    uint256 public constant COOLDOWN = 1 minutes; // per address, to slow down spam

    struct Entry {
        address author;
        uint64 timestamp;
        bool hidden; // a hint for apps: the message is still readable onchain
        string message;
    }

    Entry[] private _entries;
    mapping(address => uint64) public lastSignedAt;

    event Signed(address indexed author, uint256 indexed id, string message);
    event HiddenChanged(uint256 indexed id, bool hidden);

    error EmptyMessage();
    error MessageTooLong(uint256 length, uint256 max);
    error TooSoon(uint256 secondsLeft);
    error NoSuchEntry();

    constructor(address owner_) Ownable(owner_) {}

    /// @notice Add a message to the guestbook.
    function sign(string calldata message) external {
        uint256 length = bytes(message).length;
        if (length == 0) revert EmptyMessage();
        if (length > MAX_LENGTH) revert MessageTooLong(length, MAX_LENGTH);

        uint64 last = lastSignedAt[msg.sender];
        if (last != 0 && block.timestamp < last + COOLDOWN) {
            revert TooSoon(last + COOLDOWN - block.timestamp);
        }

        lastSignedAt[msg.sender] = uint64(block.timestamp);
        _entries.push(Entry(msg.sender, uint64(block.timestamp), false, message));
        emit Signed(msg.sender, _entries.length - 1, message);
    }

    function totalEntries() external view returns (uint256) {
        return _entries.length;
    }

    /// @notice Read a page of entries, oldest first. Entry ids are their array positions.
    function getEntries(uint256 offset, uint256 limit) external view returns (Entry[] memory page) {
        uint256 total = _entries.length;
        if (offset >= total) return new Entry[](0);
        if (limit > total - offset) limit = total - offset;

        page = new Entry[](limit);
        for (uint256 i = 0; i < limit; ++i) {
            page[i] = _entries[offset + i];
        }
    }

    /// @notice Hide or unhide an entry in apps that respect the flag.
    function setHidden(uint256 id, bool hidden_) external onlyOwner {
        if (id >= _entries.length) revert NoSuchEntry();
        _entries[id].hidden = hidden_;
        emit HiddenChanged(id, hidden_);
    }
}
