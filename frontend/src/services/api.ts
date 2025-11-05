import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  register: async (email: string, password: string, firstName?: string, lastName?: string) => {
    const response = await api.post('/auth/register', { email, password, firstName, lastName });
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/user/profile');
    return response.data.user;
  },
};

export const paymentApi = {
  createStripeIntent: async (amountCents: number, currency: string = 'usd', description?: string) => {
    const response = await api.post('/payments/stripe/create-intent', {
      amountCents,
      currency,
      description,
    });
    return response.data;
  },

  confirmStripePayment: async (paymentIntentId: string, paymentMethodId: string) => {
    const response = await api.post('/payments/stripe/confirm', {
      paymentIntentId,
      paymentMethodId,
    });
    return response.data;
  },

  createPayPalPayment: async (amountCents: number, currency: string = 'USD', description?: string) => {
    const response = await api.post('/payments/paypal/create', {
      amountCents,
      currency,
      description,
    });
    return response.data;
  },

  executePayPalPayment: async (paymentId: string, payerId: string) => {
    const response = await api.post('/payments/paypal/execute', {
      paymentId,
      payerId,
    });
    return response.data;
  },
};

export const kycApi = {
  getToken: async () => {
    const response = await api.get('/kyc/token');
    return response.data;
  },

  getStatus: async () => {
    const response = await api.get('/kyc/status');
    return response.data;
  },
};

export const transactionApi = {
  getTransactions: async (limit: number = 50, offset: number = 0) => {
    const response = await api.get('/user/transactions', {
      params: { limit, offset },
    });
    return response.data;
  },
};

export default api;
