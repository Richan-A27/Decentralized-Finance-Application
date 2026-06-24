// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract AuditLedger {
    event RecordStored(address indexed user, string recordHash, uint256 timestamp);

    // Store a hash of the financial record to verify it hasn't been tampered with
    function storeRecordHash(string memory _recordHash) public {
        emit RecordStored(msg.sender, _recordHash, block.timestamp);
    }
}
