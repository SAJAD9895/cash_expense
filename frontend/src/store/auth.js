import { create } from 'zustand';
import { api, getToken, setToken } from '../lib/api';

export const useAuth = create((set, get) => ({
  user: null,
  loading: true,
  async bootstrap() {
    if (!getToken()) {
      set({ user: null, loading: false });
      return;
    }
    try {
      const { user } = await api.me();
      set({ user, loading: false });
    } catch {
      setToken(null);
      set({ user: null, loading: false });
    }
  },
  async login(email, password) {
    const { token, user } = await api.login({ email, password });
    setToken(token);
    set({ user });
    return user;
  },
  async signup(email, password, name) {
    const { token, user } = await api.signup({ email, password, name });
    setToken(token);
    set({ user });
    return user;
  },
  logout() {
    setToken(null);
    set({ user: null });
  },
  async updateUser(patch) {
    const { user } = await api.updateMe(patch);
    set({ user });
  },
}));
