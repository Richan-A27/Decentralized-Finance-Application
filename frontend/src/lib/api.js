import axios from 'axios';

import { appConfig } from './config';

export const api = axios.create({
  baseURL: appConfig.apiBaseUrl,
});

export const fetchDashboard = async () => {
  const response = await api.get('/insights', { params: { user_id: 1 } });
  return response.data;
};

export const fetchPrediction = async () => {
  const response = await api.get('/predict-expense');
  return response.data;
};

export const fetchHistory = async () => {
  const response = await api.get('/expense-history');
  return response.data;
};

export const fetchForecast = async (periods = 3) => {
  const response = await api.get('/forecast-expense', { params: { periods } });
  return response.data;
};

export const fetchTransactions = async (period = 'all') => {
  const response = await api.get('/transactions', {
    params: { user_id: 1, period },
  });
  return response.data;
};

export const correctTransactionCategory = async (transactionId, newCategory) => {
  const response = await api.post(
    `/transactions/${transactionId}/correct`,
    null,
    { params: { new_category: newCategory } },
  );
  return response.data;
};

export const reviewTransaction = async (transactionId, reviewed = true) => {
  const response = await api.post(`/transactions/${transactionId}/review`, {
    reviewed,
  });
  return response.data;
};

export const importBankStatement = async (file) => {
  const content = await file.text();

  const response = await api.post('/transactions/import?user_id=1', {
    file_name: file.name,
    content,
  });
  return response.data;
};

export const syncTransactionToBackend = async (transactionId, payload) => {
  const response = await api.post(`/transactions/${transactionId}/sync`, payload);
  return response.data;
};

export const syncBatchTransactionsToBackend = async (payload) => {
  const response = await api.post(`/transactions/batch-sync`, payload);
  return response.data;
};
