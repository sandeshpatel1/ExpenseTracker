import axiosClient from './axiosClient';

export const getTrashApi = () => axiosClient.get('/trash').then((r) => r.data);
export const restoreApi = (type, id) => axiosClient.post(`/trash/${type}/${id}/restore`).then((r) => r.data);
