import React, { useState } from 'react';
import { Calendar, Plus, Trash2, CreditCard, Clock, Wallet, AlertCircle, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Bills() {
  const [bills, setBills] = useState([
    { id: 1, name: "Netflix Premium", amount: 199.00, dueDate: "2026-04-14", status: "Upcoming", color: "#ef4444" },
    { id: 2, name: "Indigo Internet", amount: 979.00, dueDate: "2026-04-19", status: "Active", color: "#6366f1" },
    { id: 3, name: "AWS Cloud Node", amount: 1540.00, dueDate: "2026-04-22", status: "Active", color: "#10b981" },
  ]);

  const [newBill, setNewBill] = useState({ name: "", amount: "", dueDate: "" });

  const addBill = () => {
    if (newBill.name && newBill.amount) {
      setBills([...bills, { ...newBill, id: Date.now(), status: "Active", amount: parseFloat(newBill.amount), color: "#6366f1" }]);
      setNewBill({ name: "", amount: "", dueDate: "" });
    }
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h2 className="text-4xl font-black tracking-tighter text-white uppercase">RECURRING OBLIGATIONS</h2>
          <p className="text-gray-400 mt-2 flex items-center space-x-2 font-medium">
            <Clock className="w-4 h-4 text-brand-accent" />
            <span>Deterministic scheduling for future liquidity requirements.</span>
          </p>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-10 bg-brand-accent/[0.03] border-brand-accent/20 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <Wallet className="w-48 h-48 text-white" />
        </div>
        
        <h3 className="text-xl font-bold mb-8 flex items-center space-x-3 text-white relative z-10">
          <Plus className="w-6 h-6 text-brand-accent" />
          <span>Initialize New Payment Schedule</span>
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 relative z-10">
          <div className="md:col-span-5 space-y-3">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] px-1">Service Identifier</label>
            <div className="relative group">
               <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-brand-accent transition-colors" />
               <input 
                 className="w-full bg-dark-panel border border-white/10 rounded-2xl p-4 pl-12 outline-none focus:border-brand-accent transition-all text-sm font-bold text-white shadow-inner"
                 placeholder="e.g. AWS INFRASTRUCTURE"
                 value={newBill.name}
                 onChange={e => setNewBill({...newBill, name: e.target.value})}
               />
            </div>
          </div>
          <div className="md:col-span-3 space-y-3">
            <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] px-1">Magnitude (INR)</label>
            <input 
              className="w-full bg-dark-panel border border-white/10 rounded-2xl p-4 outline-none focus:border-brand-accent transition-all text-sm font-bold text-white shadow-inner text-center"
              placeholder="0.00"
              type="number"
              value={newBill.amount}
              onChange={e => setNewBill({...newBill, amount: e.target.value})}
            />
          </div>
          <div className="md:col-span-4 flex items-end">
            <button 
              onClick={addBill}
              className="w-full h-[58px] bg-gradient-to-r from-brand-accent to-indigo-600 hover:to-brand-accent text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all transform hover:scale-[1.02] active:scale-95 shadow-xl shadow-brand-accent/20 flex items-center justify-center space-x-3"
            >
              <Plus className="w-4 h-4" />
              <span>Register Obligation</span>
            </button>
          </div>
        </div>
      </motion.div>

      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
           <h3 className="text-sm font-black uppercase tracking-[0.3em] text-gray-500">Active Node Schedules</h3>
           <div className="flex items-center space-x-2 text-[10px] font-bold text-gray-600">
              <div className="w-2 h-2 rounded-full bg-brand-highlight" />
              <span>All systems healthy</span>
           </div>
        </div>

        <div className="grid grid-cols-1 gap-4">
          <AnimatePresence>
            {bills.map((bill, idx) => (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: idx * 0.05 }}
                key={bill.id} 
                className="glass-card p-6 flex items-center justify-between group hover:border-brand-accent/20 transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-center space-x-8">
                  <div className="relative">
                    <div className="w-14 h-14 bg-white/[0.03] rounded-2xl flex items-center justify-center border border-white/5 relative z-10">
                      <CreditCard className="w-7 h-7 text-gray-400 group-hover:text-brand-accent transition-all duration-500" />
                    </div>
                    <div className="absolute inset-0 bg-brand-accent/20 blur-xl opacity-0 group-hover:opacity-40 transition-opacity rounded-full scale-50" />
                  </div>
                  
                  <div>
                    <h4 className="font-bold text-xl text-white tracking-tight">{bill.name}</h4>
                    <div className="flex items-center space-x-4 text-[10px] text-gray-500 mt-2 uppercase font-black tracking-widest">
                      <span className="flex items-center space-x-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>NEXT SYNC: {bill.dueDate}</span>
                      </span>
                      <span className={`px-2 py-0.5 rounded-md border ${
                        bill.status === 'Upcoming' 
                          ? 'bg-brand-alert/10 text-brand-alert border-brand-alert/20' 
                          : 'bg-brand-highlight/10 text-brand-highlight border-brand-highlight/20'
                      }`}>
                        {bill.status}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-10">
                  <div className="text-right">
                    <p className="text-3xl font-black text-white leading-none">₹{bill.amount.toFixed(2)}</p>
                    <p className="text-[10px] font-bold text-gray-600 uppercase tracking-widest mt-2">Monthly Cycle</p>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={() => setBills(bills.filter(b => b.id !== bill.id))} 
                      className="p-3 text-gray-600 hover:text-brand-alert hover:bg-brand-alert/10 rounded-2xl transition-all border border-transparent hover:border-brand-alert/20"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                    <ChevronRight className="w-5 h-5 text-gray-700 group-hover:text-brand-accent transition-colors" />
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <div className="glass-card p-8 bg-brand-highlight/[0.02] border-brand-highlight/10">
            <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-6">Upcoming Liquidity Shift</h4>
            <div className="flex items-center justify-between">
               <div>
                 <p className="text-xs font-bold text-gray-400">Total Obligation (Next 7 days)</p>
                 <p className="text-3xl font-black text-white mt-1">₹1,178.00</p>
               </div>
               <div className="w-12 h-12 rounded-2xl bg-brand-highlight/10 flex items-center justify-center border border-brand-highlight/20">
                 <AlertCircle className="w-6 h-6 text-brand-highlight" />
               </div>
            </div>
         </div>
         <div className="glass-card p-8 bg-brand-accent/[0.02] border-brand-accent/10">
            <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-6">Historical Precision</h4>
            <div className="flex items-center justify-between">
               <div>
                 <p className="text-xs font-bold text-gray-400">Payment Accuracy</p>
                 <p className="text-3xl font-black text-white mt-1">100%</p>
               </div>
               <div className="w-12 h-12 rounded-2xl bg-brand-accent/10 flex items-center justify-center border border-brand-accent/20">
                 <Clock className="w-6 h-6 text-brand-accent" />
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
