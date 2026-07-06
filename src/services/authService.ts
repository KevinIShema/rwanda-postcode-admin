import { apiRequest, setStoredToken } from './apiClient';

type LoginResponse = {
  accessToken: string;
  user: {
    id: string;
    fullName?: string;
    email: string;
    role?: string;
  };
};

export async function login(email: string, password: string) {
  const response = await apiRequest<LoginResponse>('/auth/login', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({ email, password }),
  });

  setStoredToken(response.accessToken);
  return response;
}

export function getCurrentUser() {
  return apiRequest<LoginResponse['user']>('/auth/me');
}
