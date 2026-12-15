import axiosClient from './axiosClient';

export const createEntryApi = (payload) => axiosClient.post('/entries', payload).then((r) => r.data);
export const getMyEntriesApi = () => axiosClient.get('/entries/mine').then((r) => r.data);
export const getEntriesApi = (params) => axiosClient.get('/entries', { params }).then((r) => r.data);
export const getEntryStatsApi = () => axiosClient.get('/entries/stats').then((r) => r.data);
export const voidEntryApi = (id, reason) => axiosClient.patch(`/entries/${id}/void`, { reason }).then((r) => r.data);
export const editEntryApi = (id, payload) => axiosClient.put(`/entries/${id}`, payload).then((r) => r.data);
