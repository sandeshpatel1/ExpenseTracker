import axiosClient from './axiosClient';

// username is "name@companycode" for company users, or just "name" for the platform superadmin
export const loginApi = (username, password) =>
  axiosClient.post('/auth/login', { username, password }).then((r) => r.data);

export const getMeApi = () => axiosClient.get('/auth/me').then((r) => r.data);

export const updateMeApi = (payload) => axiosClient.put('/auth/me', payload).then((r) => r.data);
