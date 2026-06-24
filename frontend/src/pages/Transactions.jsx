import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Clock3,
  Edit3,
  ExternalLink,
  Network,
  Upload,
  X,
} from 'lucide-react';
import { ethers } from 'ethers';
import { AnimatePresence, motion } from 'framer-motion';
import { MerkleTree } from 'merkletreejs';
import { Buffer } from 'buffer';

// Essential for Vite to work with Buffer in crypto operations
window.Buffer = window.Buffer || Buffer;

import {
  correctTransactionCategory,
  fetchTransactions,
  importBankStatement,
  reviewTransaction,
  syncTransactionToBackend,
  syncBatchTransactionsToBackend,
} from '../lib/api';
import { appConfig } from '../lib/config';
import { formatCurrency, formatDateLabel } from '../lib/format';

const CONTRACT_ABI = [
  { "anonymous": false, "inputs": [ { "indexed": true, "internalType": "address", "name": "user", "type": "address" }, { "indexed": false, "internalType": "string", "name": "recordHash", "type": "string" }, { "indexed": false, "internalType": "uint256", "name": "timestamp", "type": "uint256" } ], "name": "RecordStored", "type": "event" },
  { "inputs": [ { "internalType": "string", "name": "_recordHash", "type": "string" } ], "name": "storeRecordHash", "outputs": [], "stateMutability": "nonpayable", "type": "function" }
];

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [newCategory, setNewCategory] = useState("");
  const [syncingId, setSyncingId] = useState(null);
  const [bulkSyncing, setBulkSyncing] = useState(false);
  const [syncReceipt, setSyncReceipt] = useState(null);
  const [period, setPeriod] = useState('month');
  const [importState, setImportState] = useState({ loading: false, result: null, error: '' });

  const categories = [
    "Food & Drinks",
    "Shopping",
    "Bills",
    "Transport",
    "Medical",
    "Subscriptions",
    "Investment",
    "Transfers",
    "Income",
    "Cash",
    "Entertainment",
    "Other",
  ];
  const periodOptions = [
    { value: 'week', label: 'Weekly' },
    { value: 'month', label: 'Monthly' },
    { value: 'year', label: 'Yearly' },
    { value: 'all', label: 'All' },
  ];

  useEffect(() => {
    loadTransactions();
  }, [period]);

  const loadTransactions = () => {
    fetchTransactions(period)
      .then((data) => setTransactions(data))
      .catch((error) => console.error(error));
  };

  const handleCorrectCategory = async (id, originalCat) => {
    if (newCategory === originalCat || !newCategory) {
      setEditingId(null);
      return;
    }
    try {
      await correctTransactionCategory(id, newCategory);
      setEditingId(null);
      loadTransactions();
    } catch (err) {
      console.error(err);
    }
  };

  const pendingCount = useMemo(
    () => transactions.filter((transaction) => !transaction.is_synced).length,
    [transactions],
  );

  const reviewedPendingTransactions = useMemo(
    () => transactions.filter((transaction) => transaction.is_reviewed && !transaction.is_synced),
    [transactions],
  );

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportState({ loading: true, result: null, error: '' });
    try {
      const result = await importBankStatement(file);
      setImportState({ loading: false, result, error: '' });
      loadTransactions();
    } catch (error) {
      setImportState({
        loading: false,
        result: null,
        error: error?.response?.data?.detail || 'Could not import this CSV file.',
      });
    } finally {
      event.target.value = '';
    }
  };

  const syncToBlockchain = async (transaction) => {
    setSyncingId(transaction.id);
    try {
      if (!window.ethereum) throw new Error("Please install MetaMask to secure audit trail.");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== appConfig.blockchain.chainId) {
        throw new Error(`Switch MetaMask to ${appConfig.blockchain.networkName} before syncing.`);
      }
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(appConfig.blockchain.contractAddress, CONTRACT_ABI, signer);
      
      const txData = JSON.stringify({ id: transaction.id, amount: transaction.amount, desc: transaction.description, cat: transaction.category, date: transaction.date });
      const recordHash = ethers.id(txData);

      const tx = await contract.storeRecordHash(recordHash);
      await tx.wait();
      
      const backendReceipt = await syncTransactionToBackend(transaction.id, {
        tx_hash: tx.hash,
        record_hash: recordHash,
      });
      setSyncReceipt(backendReceipt);
      loadTransactions();
      
    } catch (err) {
      console.error(err);
      alert("Blockchain sync failed: " + (err.reason || err.message));
    } finally {
      setSyncingId(null);
    }
  };

  const handleReview = async (transactionId, reviewed = true) => {
    try {
      await reviewTransaction(transactionId, reviewed);
      loadTransactions();
    } catch (error) {
      console.error(error);
      alert('Could not update review status.');
    }
  };

  const handleAllDone = async () => {
    if (!reviewedPendingTransactions.length) {
      alert('Review the tags first, then use All done to sync them.');
      return;
    }

    setBulkSyncing(true);
    try {
      if (!window.ethereum) throw new Error("Please install MetaMask to secure audit trail.");
      const provider = new ethers.BrowserProvider(window.ethereum);
      const network = await provider.getNetwork();
      if (Number(network.chainId) !== appConfig.blockchain.chainId) {
        throw new Error(`Switch MetaMask to ${appConfig.blockchain.networkName} before syncing.`);
      }
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(appConfig.blockchain.contractAddress, CONTRACT_ABI, signer);

      // Build Merkle Tree
      const leaves = reviewedPendingTransactions.map(transaction => {
        const txData = JSON.stringify({ 
          id: transaction.id, 
          amount: transaction.amount, 
          desc: transaction.description, 
          cat: transaction.category, 
          date: transaction.date 
        });
        return ethers.id(txData);
      });

      const elementBufferList = leaves.map(leaf => Buffer.from(leaf.slice(2), 'hex'));
      const tree = new MerkleTree(elementBufferList, (d) => Buffer.from(ethers.id('0x' + d.toString('hex')).slice(2), 'hex'), { sortPairs: true });
      const merkleRootStr = tree.getHexRoot();

      const tx = await contract.storeRecordHash(merkleRootStr);
      await tx.wait();

      // Sync batch to backend
      const transactionIds = reviewedPendingTransactions.map(tx => tx.id);
      const backendReceipt = await syncBatchTransactionsToBackend({
        transaction_ids: transactionIds,
        tx_hash: tx.hash,
        merkle_root: merkleRootStr
      });
      
      setSyncReceipt(backendReceipt);
      loadTransactions();
    } catch (err) {
      console.error(err);
      alert("Batch Blockchain sync failed: " + (err.reason || err.message));
    } finally {
      setBulkSyncing(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-4xl font-bold tracking-tight">Intelligence Audit</h2>
          <p className="text-gray-400 mt-2 text-sm">Upload bank statements, review categories, and sync records to blockchain.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="glass-card p-1 flex items-center gap-1">
            {periodOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setPeriod(option.value)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
                  period === option.value
                    ? 'bg-brand-accent/20 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-brand-accent/20 border border-brand-accent/30 text-brand-accent hover:bg-brand-accent/30 transition text-sm font-semibold cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{importState.loading ? 'Importing...' : 'Upload CSV'}</span>
            <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
          </label>
          <button
            onClick={handleAllDone}
            disabled={bulkSyncing || !reviewedPendingTransactions.length}
            className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-brand-highlight/20 border border-brand-highlight/30 text-brand-highlight hover:bg-brand-highlight/30 transition text-sm font-semibold disabled:opacity-40"
          >
            <Check className="w-4 h-4" />
            <span>{bulkSyncing ? 'Syncing reviewed tags...' : 'All done'}</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {syncReceipt && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="glass-card p-4 bg-brand-highlight/10 border-brand-highlight/20 flex items-center justify-between mb-6 gap-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-brand-highlight/20 rounded-lg">
                  <Check className="w-5 h-5 text-brand-highlight" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Permanent Audit Record Stored</p>
                  <a
                    href={syncReceipt.explorer_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-gray-300 font-mono truncate max-w-sm inline-flex items-center gap-2 hover:text-white"
                  >
                    {syncReceipt.tx_hash}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
              <button onClick={() => setSyncReceipt(null)} className="text-gray-500 hover:text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-6">
        <div className="glass-card p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-gray-500 font-bold">Blockchain</p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-sm font-semibold text-white">{appConfig.blockchain.networkName}</span>
              <a
                href={`${appConfig.blockchain.explorerBaseUrl}/address/${appConfig.blockchain.contractAddress}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-brand-accent hover:text-white inline-flex items-center gap-2 break-all"
              >
                {appConfig.blockchain.contractAddress}
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.22em] text-gray-500 font-bold">Pending sync</p>
            <p className={`text-3xl font-black mt-2 ${pendingCount > 0 ? 'text-brand-alert' : 'text-sky-400'}`}>
              {pendingCount}
            </p>
            <p className="text-xs text-gray-500 mt-2">
              {reviewedPendingTransactions.length} reviewed and ready
            </p>
          </div>
        </div>

        <div className="glass-card p-5">
          <p className="text-xs uppercase tracking-[0.22em] text-gray-500 font-bold">Import status</p>
          {importState.error ? (
            <p className="mt-3 text-sm text-brand-alert">{importState.error}</p>
          ) : importState.result ? (
            <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Imported</p>
                <p className="text-2xl font-black text-white mt-1">{importState.result.imported_count}</p>
              </div>
              <div>
                <p className="text-gray-500">Duplicates removed</p>
                <p className="text-2xl font-black text-white mt-1">{importState.result.duplicate_count}</p>
              </div>
              <div>
                <p className="text-gray-500">Skipped rows</p>
                <p className="text-2xl font-black text-white mt-1">{importState.result.skipped_count}</p>
              </div>
              <div>
                <p className="text-gray-500">Training</p>
                <p className="text-xl font-black text-white mt-2">
                  {importState.result.trained ? 'Updated' : 'Not enough new data'}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Retagged</p>
                <p className="text-2xl font-black text-white mt-1">{importState.result.backfilled_count || 0}</p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-gray-400">Upload a bank statement CSV to clean columns, append only new rows, and retrain the model.</p>
          )}
        </div>
      </div>

      <div className="glass-card overflow-hidden border-white/5 shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/5 text-gray-500 text-xs uppercase tracking-widest">
                <th className="px-6 py-4 font-semibold italic">Ref ID</th>
                <th className="px-6 py-4 font-semibold">Timeline</th>
                <th className="px-6 py-4 font-semibold">Descriptor</th>
                <th className="px-6 py-4 font-semibold">Magnitude</th>
                <th className="px-6 py-4 font-semibold text-brand-accent">Category</th>
                <th className="px-6 py-4 font-semibold">Source</th>
                <th className="px-6 py-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {transactions.map((tx, idx) => (
                <motion.tr 
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03 }}
                  key={tx.id} 
                  className="group hover:bg-white/[0.03] transition-colors"
                >
                  <td className="px-6 py-5 text-xs font-mono text-gray-600">#{tx.id.toString().padStart(4, '0')}</td>
                  <td className="px-6 py-5 text-sm text-gray-400 font-medium">{formatDateLabel(tx.date)}</td>
                  <td className="px-6 py-5 font-semibold text-white tracking-tight">{tx.description}</td>
                  <td className="px-6 py-5">
                    <div className="flex flex-col">
                      <span className={`text-lg font-bold ${tx.type === 'income' ? 'text-brand-highlight' : 'text-white'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                      <div className="flex items-center space-x-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        {tx.type === 'income' ? <ArrowUpRight className="w-3 h-3 text-brand-highlight" /> : <ArrowDownLeft className="w-3 h-3 text-gray-500" />}
                        <span className="text-[10px] text-gray-500 uppercase">{tx.type} flow</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    {editingId === tx.id ? (
                      <select 
                        className="bg-dark-panel border border-brand-accent rounded-lg p-2 text-sm outline-none w-full animate-fade-in"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        autoFocus
                      >
                        <option value="">Select...</option>
                        {categories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    ) : (
                      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold leading-none ${
                        tx.category === 'Other' 
                          ? 'bg-brand-alert/10 text-brand-alert border border-brand-alert/20' 
                          : 'bg-brand-accent/10 text-brand-accent border border-brand-accent/20'
                      }`}>
                        {tx.category}
                        {tx.category === 'Other' && <AlertCircle className="w-3 h-3 ml-1" />}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                      <Clock3 className="w-4 h-4" />
                      <span>{tx.source === 'bank_upload' ? 'Bank upload' : 'Manual'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center space-x-4">
                      {editingId === tx.id ? (
                        <div className="flex space-x-2">
                          <button onClick={() => handleCorrectCategory(tx.id, tx.category)} className="p-2 bg-brand-highlight/20 text-brand-highlight rounded-lg hover:bg-brand-highlight/30 transition">
                            <Check className="w-4 h-4" />
                          </button>
                          <button onClick={() => setEditingId(null)} className="p-2 bg-white/5 text-gray-400 rounded-lg hover:bg-white/10 transition">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <button 
                            onClick={() => { setEditingId(tx.id); setNewCategory(tx.category); }} 
                            className="p-2 text-gray-500 hover:text-white hover:bg-white/5 rounded-lg transition"
                            title="Refine Neural Prediction"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => syncToBlockchain(tx)} 
                            disabled={syncingId === tx.id || tx.is_synced || !tx.is_reviewed} 
                            className={`p-2 rounded-lg transition ${
                              tx.is_synced 
                                ? 'text-brand-highlight bg-brand-highlight/10' 
                                : 'text-gray-500 hover:text-brand-accent hover:bg-brand-accent/10 disabled:opacity-30'
                            }`}
                            title={tx.is_synced ? "Synced to ledger" : "Immutable Secure Sync"}
                          >
                            {tx.is_synced ? <Check className="w-4 h-4" /> : syncingId === tx.id ? <Clock3 className="w-4 h-4 animate-spin" /> : <Network className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => handleReview(tx.id, !tx.is_reviewed)}
                            className={`p-2 rounded-lg transition ${
                              tx.is_reviewed
                                ? 'text-brand-highlight bg-brand-highlight/10'
                                : 'text-gray-500 hover:text-white hover:bg-white/5'
                            }`}
                            title={tx.is_reviewed ? 'Reviewed by you' : 'Verify tag'}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
