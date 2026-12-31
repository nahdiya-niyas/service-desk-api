import { api } from './client';
import { AuthResponse } from '../types';

export function login(email: string, password: string) {
  return api.post<AuthResponse>('/auth/login', { email, password });
}
