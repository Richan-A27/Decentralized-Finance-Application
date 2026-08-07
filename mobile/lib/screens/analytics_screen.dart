import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:intl/intl.dart';
import '../providers/finance_provider.dart';

class AnalyticsScreen extends StatelessWidget {
  const AnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final provider = Provider.of<FinanceProvider>(context);
    final currencyFormatter = NumberFormat.currency(symbol: '\$', decimalDigits: 2);
    final summary = provider.dashboard?.spendingSummary ?? [];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Financial Analytics'),
      ),
      body: summary.isEmpty
          ? const Center(child: Text('No spending data to visualize'))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Category Distribution', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 20),

                  // Pie Chart
                  SizedBox(
                    height: 220,
                    child: PieChart(
                      PieChartData(
                        sectionsSpace: 4,
                        centerSpaceRadius: 40,
                        sections: summary.asMap().entries.map((entry) {
                          final idx = entry.key;
                          final item = entry.value;
                          final percentage = (item['percentage'] as num?)?.toDouble() ?? 0.0;

                          final colors = [
                            Colors.tealAccent,
                            Colors.purpleAccent,
                            Colors.orangeAccent,
                            Colors.blueAccent,
                            Colors.pinkAccent,
                            Colors.amberAccent,
                          ];
                          final color = colors[idx % colors.length];

                          return PieChartSectionData(
                            color: color,
                            value: percentage,
                            title: '${percentage.toStringAsFixed(0)}%',
                            radius: 50,
                            titleStyle: const TextStyle(
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                              color: Colors.black,
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                  ),

                  const SizedBox(height: 30),
                  const Text('Spending Details', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                  const SizedBox(height: 12),

                  ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: summary.length,
                    itemBuilder: (context, index) {
                      final item = summary[index];
                      final cat = item['category'] ?? 'Other';
                      final amt = (item['amount'] as num?)?.toDouble() ?? 0.0;
                      final pct = (item['percentage'] as num?)?.toDouble() ?? 0.0;

                      return ListTile(
                        title: Text(cat),
                        subtitle: Text('${pct.toStringAsFixed(1)}% of expenses'),
                        trailing: Text(
                          currencyFormatter.format(amt),
                          style: const TextStyle(fontWeight: FontWeight.bold),
                        ),
                      );
                    },
                  )
                ],
              ),
            ),
    );
  }
}
