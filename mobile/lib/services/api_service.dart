import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/transaction.dart';

class ApiService {
  String baseUrl;

  ApiService({this.baseUrl = 'http://127.0.0.1:8000'});

  Future<DashboardSummary> getDashboard() async {
    final response = await http.get(Uri.parse('$baseUrl/dashboard'));
    if (response.statusCode == 200) {
      final data = json.decode(response.body);
      return DashboardSummary.fromJson(data);
    } else {
      throw Exception('Failed to load dashboard data: ${response.statusCode}');
    }
  }

  Future<List<TransactionModel>> getTransactions() async {
    final response = await http.get(Uri.parse('$baseUrl/transactions'));
    if (response.statusCode == 200) {
      final List data = json.decode(response.body);
      return data.map((item) => TransactionModel.fromJson(item)).toList();
    } else {
      throw Exception('Failed to load transactions');
    }
  }

  Future<TransactionModel> addTransaction(TransactionModel tx) async {
    final response = await http.post(
      Uri.parse('$baseUrl/transactions'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode(tx.toJson()),
    );
    if (response.statusCode == 200 || response.statusCode == 201) {
      return TransactionModel.fromJson(json.decode(response.body));
    } else {
      throw Exception('Failed to add transaction: ${response.body}');
    }
  }

  Future<Map<String, dynamic>> checkBackendHealth() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/')).timeout(const Duration(seconds: 4));
      if (response.statusCode == 200) {
        return {'status': 'connected', 'message': 'Backend is online'};
      }
      return {'status': 'error', 'message': 'HTTP ${response.statusCode}'};
    } catch (e) {
      return {'status': 'disconnected', 'message': 'Could not reach server ($e)'};
    }
  }
}
