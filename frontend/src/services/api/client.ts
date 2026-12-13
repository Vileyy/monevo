import axios from 'axios';
import { useAuthStore } from '@/store/auth.store';
import { useSettingsStore } from '@/store/settings.store';
import { getLocaleTag } from '@/i18n/core';
import { shouldClearSession } from './session-guard';

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // The API uses this to seed a new account in the app's language.
    const language = useSettingsStore.getState().language;
    if (language) {
      config.headers['Accept-Language'] = getLocaleTag(language);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

let isHandling401 = false;

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const usedToken = useAuthStore.getState().token;
      const requestAuth = error.config?.headers?.Authorization;

      if (shouldClearSession(requestAuth, usedToken) && !isHandling401) {
        isHandling401 = true;
        useAuthStore.getState().logout();
        setTimeout(() => {
          isHandling401 = false;
        }, 3000);
      }
    }
    return Promise.reject(error);
  },
);
