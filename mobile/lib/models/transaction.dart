import 'package:intl/intl.dart';

class TransactionModel {
  final int? id;
  final String description;
  final String merchant;
  final double amount;
  final String type; // 'income' or 'expense'
  final String category;
  final DateTime date;
  final String source;
  final bool isAnomaly;
  final bool isSynced;
  final double? currentBalance;

  TransactionModel({
    this.id,
    required this.description,
    this.merchant = '',
    required this.amount,
    required this.type,
    required this.category,
    required this.date,
    this.source = 'manual',
    this.isAnomaly = false,
    this.isSynced = false,
    this.currentBalance,
  });

  factory TransactionModel.fromJson(Map<String, dynamic> json) {
    return TransactionModel(
      id: json['id'],
      description: json['description'] ?? '',
      merchant: json['merchant'] ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      type: json['type'] ?? 'expense',
      category: json['category'] ?? 'Other',
      date: json['date'] != null ? DateTime.parse(json['date']) : DateTime.now(),
      source: json['source'] ?? 'manual',
      isAnomaly: json['is_anomaly'] ?? false,
      isSynced: json['is_synced'] ?? false,
      currentBalance: (json['current_balance'] as num?)?.toDouble(),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      if (id != null) 'id': id,
      'description': description,
      'merchant': merchant,
      'amount': amount,
      'type': type,
      'category': category,
      'date': DateFormat('yyyy-MM-dd').format(date),
      'source': source,
      'is_anomaly': isAnomaly,
      'is_synced': isSynced,
      if (currentBalance != null) 'current_balance': currentBalance,
    };
  }
}

class DashboardSummary {
  final double cumulativeCash;
  final double incoming;
  final double outgoing;
  final double invested;
  final double left;
  final List<TransactionModel> recentTransactions;
  final List<Map<String, dynamic>> spendingSummary;
  final List<Map<String, dynamic>> chartPoints;
  final int pendingSyncCount;

  DashboardSummary({
    required this.cumulativeCash,
    required this.incoming,
    required this.outgoing,
    required this.invested,
    required this.left,
    required this.recentTransactions,
    required this.spendingSummary,
    required this.chartPoints,
    required this.pendingSyncCount,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> json) {
    final cashFlow = json['cash_flow'] ?? {};
    final rawRecent = json['recent_transactions'] as List? ?? [];
    final rawSummary = json['spending_summary'] as List? ?? [];
    final rawPoints = json['chart_points'] as List? ?? [];

    return DashboardSummary(
      cumulativeCash: (json['cumulative_cash'] as num?)?.toDouble() ?? 0.0,
      incoming: (cashFlow['incoming'] as num?)?.toDouble() ?? 0.0,
      outgoing: (cashFlow['outgoing'] as num?)?.toDouble() ?? 0.0,
      invested: (cashFlow['invested'] as num?)?.toDouble() ?? 0.0,
      left: (cashFlow['left'] as num?)?.toDouble() ?? 0.0,
      recentTransactions: rawRecent.map((tx) => TransactionModel.fromJson(tx)).toList(),
      spendingSummary: rawSummary.cast<Map<String, dynamic>>(),
      chartPoints: rawPoints.cast<Map<String, dynamic>>(),
      pendingSyncCount: json['pending_sync_count'] ?? 0,
    );
  }
}
