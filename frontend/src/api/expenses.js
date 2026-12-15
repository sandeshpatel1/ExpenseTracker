import axiosClient from './axiosClient';

export const createExpenseApi = (payload) => axiosClient.post('/expenses', payload).then((r) => r.data);
export const getExpensesApi = (params) => axiosClient.get('/expenses', { params }).then((r) => r.data);
export const deleteExpenseApi = (id, reason) => axiosClient.delete(`/expenses/${id}`, { data: { reason } }).then((r) => r.data);
