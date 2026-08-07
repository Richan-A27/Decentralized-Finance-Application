import 'package:flutter/material.dart';
import '../models/transaction.dart';
import '../services/api_service.dart';

class FinanceProvider extends ChangeNotifier {
  late ApiService _apiService;
  String _baseUrl = 'http://127.0.0.1:8000';

  DashboardSummary? _dashboard;
  List<TransactionModel> _transactions = [];
  bool _isLoading = false;
  String? _errorMessage;
  bool _isConnected = false;

  FinanceProvider() {
    _apiService = ApiService(baseUrl: _baseUrl);
    refreshData();
  }

  String get baseUrl => _baseUrl;
  DashboardSummary? get dashboard => _dashboard;
  List<TransactionModel> get transactions => _transactions;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  bool get isConnected => _isConnected;

  void setBaseUrl(String url) {
    _baseUrl = url;
    _apiService = ApiService(baseUrl: _baseUrl);
    refreshData();
    notifyListeners();
  }

  Future<void> refreshData() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final health = await _apiService.checkBackendHealth();
      _isConnected = health['status'] == 'connected';

      if (_isConnected) {
        _dashboard = await _apiService.getDashboard();
        _transactions = await _apiService.getTransactions();
      } else {
        _errorMessage = health['message'];
      }
    } catch (e) {
      _isConnected = false;
      _errorMessage = e.toString();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> addNewTransaction(TransactionModel tx) async {
    _isLoading = true;
    notifyListeners();

    try {
      await _apiService.addTransaction(tx);
      await refreshData();
      return true;
    } catch (e) {
      _errorMessage = 'Failed to create transaction: $e';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }
}
