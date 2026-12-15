import axiosClient from './axiosClient';

export const getPlatformStatsApi = () => axiosClient.get('/companies/platform-stats').then((r) => r.data);
