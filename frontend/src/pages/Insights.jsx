import React, { useEffect, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { AlertCircle, Brain, ExternalLink, ShieldAlert, Target, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

import { fetchDashboard, fetchPrediction, fetchForecast, fetchHistory } from '../lib/api';
import { formatCurrency } from '../lib/format';
import MLVisuals3D from '../components/MLVisuals3D';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#38bdf8', '#f472b6'];

export default function Insights() {
  const [insights, setInsights] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchDashboard().then(setInsights).catch(console.error);
    fetchPrediction().then(res => setPrediction(res.predicted_next_month_expense)).catch(console.error);
    fetchForecast().then(res => setForecast(res.forecast)).catch(console.error);
    fetchHistory().then(res => setHistory(res.history)).catch(console.error);
  }, []);

  const chartData = insights?.spending_summary || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
          <h2 className="text-4xl font-black tracking-tighter text-white">Smart Insights</h2>
          <p className="text-gray-400 mt-2 flex items-center space-x-2 font-medium">
            <Brain className="w-4 h-4 text-brand-accent" />
            <span>{chartData.length} active spending categories this month</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2 glass-card p-10 flex flex-col h-[600px] border-white/5 relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-brand-accent/5 rounded-full blur-3xl -mr-32 -mt-32" />
          
          <h3 className="text-xl font-bold mb-10 flex items-center space-x-3 text-white relative z-10">
            <Target className="w-6 h-6 text-brand-highlight" />
            <span>Category spending map</span>
          </h3>
          
          <div className="flex-1 relative z-10">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  innerRadius={120}
                  outerRadius={180}
                  paddingAngle={8}
                  dataKey="amount"
                  stroke="none"
                  animationBegin={200}
                  animationDuration={1500}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="hover:opacity-80 transition-opacity outline-none" />
                  ))}
                </Pie>
                <Tooltip 
                   formatter={(value) => formatCurrency(value)}
                   contentStyle={{ backgroundColor: 'rgba(22, 22, 26, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', backdropFilter: 'blur(12px)' }}
                   itemStyle={{ color: '#fff', fontSize: '14px', fontWeight: 'bold' }}
                   cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            
            {/* Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
               <p className="text-gray-500 text-xs font-black uppercase tracking-[0.2em]">Total spent</p>
               <p className="text-4xl font-black text-white mt-1">
                 {formatCurrency(chartData.reduce((acc, curr) => acc + curr.amount, 0))}
               </p>
            </div>
          </div>
          
          <div className="mt-10 flex flex-wrap gap-4 justify-center relative z-10">
            {chartData.map((d, i) => (
              <div key={d.name} className="flex items-center space-x-2 bg-white/[0.03] px-4 py-2 rounded-xl border border-white/5 transition-all hover:bg-white/[0.08]">
                <div className="w-2.5 h-2.5 rounded-full shadow-[0_0_8px_currentColor]" style={{ backgroundColor: COLORS[i % COLORS.length], color: COLORS[i % COLORS.length] }} />
                <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">{d.name}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="space-y-8">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-8 bg-gradient-to-br from-brand-accent/20 to-transparent border-brand-accent/30 relative overflow-hidden group"
          >
            <div className="absolute bottom-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
              <Zap className="w-32 h-32 text-white" />
            </div>
            <div className="flex items-center space-x-4 mb-6 relative z-10">
              <div className="p-3 bg-brand-accent/20 rounded-2xl border border-brand-accent/30 shadow-lg shadow-brand-accent/20">
                <Zap className="w-6 h-6 text-brand-accent" />
              </div>
              <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest">Model status</h4>
            </div>
            <p className="text-4xl font-black text-white tracking-tighter relative z-10">
              {insights?.last_model_training ? 'Ready' : 'Learning'}
            </p>
            <p className="text-xs text-gray-500 mt-4 font-bold uppercase tracking-wider relative z-10">
              Last trained: {insights?.last_model_training ? new Date(insights.last_model_training).toLocaleString() : 'Not available'}
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-8 border-brand-alert/20 relative"
          >
            <div className="flex items-center space-x-4 mb-8">
              <div className="p-3 bg-brand-alert/10 rounded-2xl border border-brand-alert/20">
                <ShieldAlert className="w-6 h-6 text-brand-alert" />
              </div>
              <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest">Pending blockchain sync</h4>
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-500">
                   <span>Transactions waiting</span>
                   <span className="text-brand-alert">{insights?.pending_sync_count || 0}</span>
                </div>
                <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((insights?.pending_sync_count || 0) * 12, 100)}%` }}
                    transition={{ duration: 1.5, delay: 0.5 }}
                    className="h-full bg-brand-alert shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                  />
                </div>
              </div>
              <div className="p-4 bg-brand-alert/5 rounded-2xl border border-brand-alert/10">
                <p className="text-xs text-brand-alert font-bold uppercase tracking-tight italic flex items-center space-x-2">
                   <AlertCircle className="w-3 h-3" />
                   <span>{insights?.pending_sync_count ? 'Upload pending records to blockchain.' : 'All records are synced.'}</span>
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div 
             initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
             className="glass-card p-8 border-white/5 flex-1"
          >
             <h4 className="text-xs font-black text-gray-500 uppercase tracking-[0.2em] mb-6">Quick notes</h4>
             <div className="space-y-4">
                {[
                  `${insights?.recent_transactions?.length || 0} recent transactions are available for review.`,
                  `Top spending category: ${insights?.spending_focus?.name || 'Not enough data'}.`,
                  `Contract address: ${insights?.contract?.address || 'Unavailable'}.`
                ].map((text) => (
                  <div key={text} className="flex items-start space-x-3 text-sm font-medium text-gray-300">
                    <div className="w-1.5 h-1.5 bg-brand-highlight rounded-full mt-1.5 shrink-0" />
                    {text.startsWith('Contract address') && insights?.contract?.explorer_url ? (
                      <a href={insights.contract.explorer_url} target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-2">
                        <span>{text}</span>
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    ) : (
                      <p>{text}</p>
                    )}
                  </div>
                ))}
             </div>
          </motion.div>
        </div>
      </div>
      
      {/* Advanced Neural Modeling Section */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card p-10 border-white/5 relative overflow-hidden mt-8"
      >
        <div className="absolute top-0 left-0 w-64 h-64 bg-brand-highlight/5 rounded-full blur-3xl -ml-32 -mt-32" />
        <div className="flex flex-col md:flex-row justify-between items-start mb-8 relative z-10">
          <div>
            <h3 className="text-2xl font-black text-white flex items-center gap-3">
              <Brain className="w-6 h-6 text-brand-highlight" />
              Advanced Neural Predictions
            </h3>
            <p className="text-gray-400 mt-2 text-sm font-medium max-w-xl">
              Ridge regression tracks next month's predicted expense baseline, while ARIMA temporal modeling forecasts future cyclic variations.
            </p>
          </div>
          <div className="mt-4 md:mt-0 text-right">
            <p className="text-xs text-brand-highlight font-bold uppercase tracking-wider mb-1">Ridge Estimate Next Month</p>
            <p className="text-3xl font-black text-white">
              {prediction ? formatCurrency(prediction) : 'Calculating...'}
            </p>
          </div>
        </div>
        
        <div className="h-[450px] w-full rounded-2xl overflow-hidden border border-white/5 relative z-10 shadow-2xl">
           <MLVisuals3D forecast={forecast} prediction={prediction} history={history} />
        </div>
      </motion.div>
      
    </div>
  );
}
