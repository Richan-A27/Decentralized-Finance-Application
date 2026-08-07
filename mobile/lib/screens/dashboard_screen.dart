import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/finance_provider.dart';
import 'add_transaction_screen.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final provider = Provider.of<FinanceProvider>(context);
    final currencyFormatter = NumberFormat.currency(symbol: '\$', decimalDigits: 2);

    return Scaffold(
      appBar: AppBar(
        title: const Row(
          children: [
            Icon(Icons.account_balance_wallet_outlined, color: Colors.tealAccent),
            SizedBox(width: 8),
            Text('Paisa Finance', style: TextStyle(fontWeight: FontWeight.bold)),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: provider.isLoading ? null : () => provider.refreshData(),
          ),
        ],
      ),
      body: provider.isLoading && provider.dashboard == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: () => provider.refreshData(),
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(16.0),
                physics: const AlwaysScrollableScrollPhysics(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (!provider.isConnected)
                      Card(
                        color: Colors.redAccent.withOpacity(0.2),
                        child: ListTile(
                          leading: const Icon(Icons.warning_amber_rounded, color: Colors.redAccent),
                          title: const Text('Backend Disconnected'),
                          subtitle: Text(provider.errorMessage ?? 'Ensure server is running on http://127.0.0.1:8000'),
                        ),
                      ),
                    const SizedBox(height: 12),

                    // Paisa Total Balance Header Card
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(20.0),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF1E3A8A), Color(0xFF0D9488)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.teal.withOpacity(0.3),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          )
                        ],
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Cumulative Balance',
                            style: TextStyle(color: Colors.white70, fontSize: 14),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            currencyFormatter.format(provider.dashboard?.cumulativeCash ?? 0.0),
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 32,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 16),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              _buildBalancePill('Incoming', currencyFormatter.format(provider.dashboard?.incoming ?? 0.0), Colors.greenAccent),
                              _buildBalancePill('Outgoing', currencyFormatter.format(provider.dashboard?.outgoing ?? 0.0), Colors.redAccent),
                            ],
                          )
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),

                    // Category Breakdown Summary
                    const Text('Top Category Spending', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 12),
                    if (provider.dashboard?.spendingSummary.isEmpty ?? true)
                      const Text('No transaction category data available', style: TextStyle(color: Colors.grey))
                    else
                      Column(
                        children: (provider.dashboard?.spendingSummary ?? []).take(4).map((item) {
                          final category = item['category'] ?? 'Other';
                          final amount = (item['amount'] as num?)?.toDouble() ?? 0.0;
                          final percentage = (item['percentage'] as num?)?.toDouble() ?? 0.0;

                          return Card(
                            margin: const EdgeInsets.only(bottom: 8.0),
                            child: ListTile(
                              leading: CircleAvatar(
                                backgroundColor: _getCategoryColor(category).withOpacity(0.2),
                                child: Icon(_getCategoryIcon(category), color: _getCategoryColor(category)),
                              ),
                              title: Text(category, style: const TextStyle(fontWeight: FontWeight.w600)),
                              subtitle: LinearProgressIndicator(
                                value: (percentage / 100).clamp(0.0, 1.0),
                                backgroundColor: Colors.grey.withOpacity(0.2),
                                color: _getCategoryColor(category),
                              ),
                              trailing: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(currencyFormatter.format(amount), style: const TextStyle(fontWeight: FontWeight.bold)),
                                  Text('${percentage.toStringAsFixed(1)}%', style: const TextStyle(fontSize: 12, color: Colors.grey)),
                                ],
                              ),
                            ),
                          );
                        }).toList(),
                      ),

                    const SizedBox(height: 24),
                    const Text('Recent Transactions', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 12),
                    if (provider.dashboard?.recentTransactions.isEmpty ?? true)
                      const Text('No recent activity recorded', style: TextStyle(color: Colors.grey))
                    else
                      ListView.builder(
                        shrinkWrap: true,
                        physics: const NeverScrollableScrollPhysics(),
                        itemCount: provider.dashboard?.recentTransactions.length ?? 0,
                        itemBuilder: (context, index) {
                          final tx = provider.dashboard!.recentTransactions[index];
                          final isIncome = tx.type == 'income';

                          return Card(
                            margin: const EdgeInsets.only(bottom: 8.0),
                            child: ListTile(
                              leading: CircleAvatar(
                                backgroundColor: isIncome ? Colors.green.withOpacity(0.2) : Colors.red.withOpacity(0.2),
                                child: Icon(
                                  isIncome ? Icons.arrow_downward : Icons.arrow_upward,
                                  color: isIncome ? Colors.green : Colors.red,
                                ),
                              ),
                              title: Text(tx.description, style: const TextStyle(fontWeight: FontWeight.w600)),
                              subtitle: Text('${tx.category} • ${DateFormat('MMM dd').format(tx.date)}'),
                              trailing: Text(
                                '${isIncome ? '+' : '-'}${currencyFormatter.format(tx.amount)}',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: isIncome ? Colors.green : Colors.red,
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                  ],
                ),
              ),
            ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () {
          showModalBottomSheet(
            context: context,
            isScrollControlled: true,
            builder: (_) => const AddTransactionScreen(),
          );
        },
        icon: const Icon(Icons.add),
        label: const Text('Add Transaction'),
        backgroundColor: Colors.tealAccent,
        foregroundColor: Colors.black,
      ),
    );
  }

  Widget _buildBalancePill(String label, String amount, Color color) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(color: Colors.white60, fontSize: 12)),
        Text(
          amount,
          style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 16),
        ),
      ],
    );
  }

  IconData _getCategoryIcon(String cat) {
    switch (cat.toLowerCase()) {
      case 'shopping':
        return Icons.shopping_bag_outlined;
      case 'food & dining':
      case 'food':
        return Icons.restaurant;
      case 'utilities':
        return Icons.bolt;
      case 'investment':
        return Icons.trending_up;
      case 'entertainment':
        return Icons.movie_outlined;
      default:
        return Icons.category_outlined;
    }
  }

  Color _getCategoryColor(String cat) {
    switch (cat.toLowerCase()) {
      case 'shopping':
        return Colors.purpleAccent;
      case 'food & dining':
      case 'food':
        return Colors.orangeAccent;
      case 'utilities':
        return Colors.amberAccent;
      case 'investment':
        return Colors.tealAccent;
      case 'entertainment':
        return Colors.pinkAccent;
      default:
        return Colors.blueAccent;
    }
  }
}
