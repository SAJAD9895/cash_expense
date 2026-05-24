import { useEffect, useState } from 'react';
import { Menu, Sun, Moon, Bell, LogOut, User as UserIcon } from 'lucide-react';
import { useTheme } from '../store/theme';
import { useAuth } from '../store/auth';
import { api } from '../lib/api';
import { useNavigate } from 'react-router-dom';

export function Topbar({ onMenu }) {
  const { theme, setTheme } = useTheme();
  const { user, logout } = useAuth();
  const [notifs, setNotifs] = useState([]);
  const [openMenu, setOpenMenu] = useState(false);
  const [openNotif, setOpenNotif] = useState(false);
  const nav = useNavigate();

  async function load() {
    try {
      const { items } = await api.notifications.list();
      setNotifs(items);
    } catch {}
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="sticky top-0 z-20 bg-bg/80 backdrop-blur border-b border-border">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3">
        <div className="flex items-center gap-2">
          <button onClick={onMenu} className="lg:hidden p-2 rounded-lg hover:bg-muted">
            <Menu className="size-5" />
          </button>
          <h1 className="text-sm sm:text-base font-semibold">Welcome back, {user?.name || 'there'} 👋</h1>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-lg hover:bg-muted"
            title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
          >
            {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </button>
          <div className="relative">
            <button
              onClick={() => { setOpenNotif((v) => !v); setOpenMenu(false); }}
              className="p-2 rounded-lg hover:bg-muted relative"
            >
              <Bell className="size-5" />
              {notifs.length > 0 && (
                <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-danger" />
              )}
            </button>
            {openNotif && (
              <div className="absolute right-0 mt-2 w-80 card p-2 z-30">
                <p className="px-2 py-1 text-xs font-semibold text-subink uppercase">Reminders</p>
                {notifs.length === 0 ? (
                  <p className="px-2 py-3 text-sm text-subink">You're all caught up.</p>
                ) : (
                  notifs.map((n) => (
                    <div key={n.id} className="px-2 py-2 rounded-lg hover:bg-muted">
                      <p className="text-sm font-medium">{n.title}</p>
                      {n.message && <p className="text-xs text-subink mt-0.5">{n.message}</p>}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
          <div className="relative">
            <button
              onClick={() => { setOpenMenu((v) => !v); setOpenNotif(false); }}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-muted"
            >
              <div className="size-7 rounded-full bg-brand text-brand-fg flex items-center justify-center text-sm font-semibold">
                {(user?.name || user?.email || '?')[0].toUpperCase()}
              </div>
            </button>
            {openMenu && (
              <div className="absolute right-0 mt-2 w-56 card p-2 z-30">
                <div className="px-2 py-2 border-b border-border mb-1">
                  <p className="text-sm font-medium truncate">{user?.name}</p>
                  <p className="text-xs text-subink truncate">{user?.email}</p>
                </div>
                <button
                  onClick={() => { setOpenMenu(false); nav('/settings'); }}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-muted text-sm"
                >
                  <UserIcon className="size-4" />
                  Settings
                </button>
                <button
                  onClick={() => { logout(); nav('/login'); }}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-muted text-sm text-danger"
                >
                  <LogOut className="size-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
