import { API_BASE_URL, IS_LOCAL_HOST } from '@/config/env.js';

const LOCAL_DEV_API_BASE_URL = 'https://development.sibadi.org';

export const getBaseUrl = () => {
    if (API_BASE_URL) return API_BASE_URL;

    return IS_LOCAL_HOST ? LOCAL_DEV_API_BASE_URL : window.location.origin;
};
