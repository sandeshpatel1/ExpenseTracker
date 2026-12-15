import axiosClient from './axiosClient';

export const getCompaniesApi = () => axiosClient.get('/companies').then((r) => r.data);
export const getCompanyByIdApi = (id) => axiosClient.get(`/companies/${id}`).then((r) => r.data);
export const createCompanyApi = (payload) => axiosClient.post('/companies', payload).then((r) => r.data);
export const updateCompanyApi = (id, payload) => axiosClient.put(`/companies/${id}`, payload).then((r) => r.data);
export const setCompanyStatusApi = (id, isActive) => axiosClient.patch(`/companies/${id}/status`, { isActive }).then((r) => r.data);
export const updateSubscriptionApi = (id, payload) => axiosClient.put(`/companies/${id}/subscription`, payload).then((r) => r.data);
export const getExpiringCompaniesApi = (days) =>
  axiosClient.get('/companies/expiring', { params: days ? { days } : undefined }).then((r) => r.data);
export const deleteCompanyApi = (id) => axiosClient.delete(`/companies/${id}`).then((r) => r.data);
