import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useLogout, useMe } from '../features/useMe';
import { qk } from '../lib/api';
import { connectSocket, disconnectSocket, onBadgeEarned, onNotification } from '../lib/socket';
import { useToast } from './ToastContext';
import { Avatar } from '../components/Avatar';
import { Assistant } from '../components/Assistant';
import {
  BrandLogo,
  IconAward,
  IconBell,
  IconCalendar,
  IconCompass,
  IconFeed,
  IconLogOut,
  IconMoon,
  IconRocket,
  IconSearch,
  IconSettings,
  IconShield,
  IconStations,
  IconSun,
  IconUsers,
} from '../components/Icons';
import styles from './AppShell.module.css';

const NAV = [
  { to: '/', label: 'Orbit Feed', icon: IconFeed, end: true },
  { to: '/spaces', label: 'Stations', icon: IconStations },
  { to: '/events', label: 'Departures', icon: IconCalendar },
  { to: '/campuses', label: '25 Campuses', icon: IconCompass },
  { to: '/meet', label: 'Meet Riders', icon: IconUsers },
  { to: '/launchpad', label: 'Launchpad', icon: IconRocket },
];

export function AppShell() {
  const { data: me } = useMe();
  const logout = useLogout();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pushToast, pushBadgeToast } = useToast();
  const [q, setQ] = useState('');
  const [colorMode, setColorMode] = useState<'dark' | 'light'>(() =>
    document.documentElement.getAttribute('data-color-mode') === 'light' ? 'light' : 'dark',
  );

  function toggleColorMode() {
    const next = colorMode === 'dark' ? 'light' : 'dark';
    setColorMode(next);
    document.documentElement.setAttribute('data-color-mode', next);
    try {
      localStorage.setItem('pc_color_mode', next);
    } catch {
      // ignore storage errors
    }
  }

  useEffect(() => {
    if (!me) return;
    connectSocket();
    const offN = onNotification((n) => {
      pushToast({ kind: 'info', message: n.payload.message, link: n.payload.link });
      qc.invalidateQueries({ queryKey: qk.notifications });
      qc.invalidateQueries({ queryKey: qk.me });
    });
    const offB = onBadgeEarned((b) => {
      pushBadgeToast(b);
      qc.invalidateQueries({ queryKey: qk.userBadges(me.username) });
      qc.invalidateQueries({ queryKey: qk.me });
    });
    return () => {
      offN();
      offB();
    };
  }, [me?.id, pushToast, pushBadgeToast, qc]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length >= 2) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  function handleLogout() {
    logout.mutate(undefined, {
      onSuccess: () => {
        disconnectSocket();
        navigate('/login');
      },
    });
  }

  return (
    <div className={styles.layout}>
      <a className={styles.skip} href="#main">Skip to content</a>

      <aside className={styles.sidebar}>
        <Link to="/" className={styles.brand}>
          <BrandLogo size={40} />
          <div>
            <div className={`sign ${styles.brandName}`}>Planet CUNY</div>
            <div className={styles.brandSub}>25 Stations · One Orbit</div>
          </div>
        </Link>

        <nav className={styles.sideNav} aria-label="Main navigation">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className={styles.navDivider} />

          {me && (
            <>
              <NavLink to={`/u/${me.username}`} className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}>
                <Avatar src={me.avatarUrl} name={me.displayName} accent={me.accent} size="sm" />
                <span>My Profile</span>
              </NavLink>
              <NavLink to="/me/badges" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}>
                <IconAward size={18} />
                <span>Badges &amp; Passport</span>
              </NavLink>
              <NavLink to="/deck" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}>
                <IconUsers size={18} />
                <span>Card Deck &amp; Crew</span>
              </NavLink>
              <NavLink to="/admin" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}>
                <IconShield size={18} />
                <span>Mod &amp; Admin</span>
              </NavLink>
              <NavLink to="/settings" className={({ isActive }) => `${styles.navItem} ${isActive ? styles.navActive : ''}`}>
                <IconSettings size={18} />
                <span>Theme &amp; Settings</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className={styles.sideFoot}>
          {me ? (
            <button type="button" className={styles.logoutBtn} onClick={handleLogout}>
              <IconLogOut size={16} /> Log out (@{me.username})
            </button>
          ) : (
            <Link to="/login" className={styles.loginBtn}>Sign in with CUNY email</Link>
          )}
        </div>
      </aside>

      <div className={styles.contentWrap}>
        <header className={styles.topbar}>
          <Link to="/" className={styles.mobileBrand}>
            <BrandLogo size={28} />
            <span className="sign">Planet CUNY</span>
          </Link>

          <form className={styles.searchBox} onSubmit={onSearch} role="search">
            <IconSearch size={16} className={styles.searchIcon} />
            <input
              type="search"
              placeholder="Search stations, posts, events, students…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className={styles.searchInput}
            />
          </form>

          <div className={styles.topActions}>
            <button
              type="button"
              className={styles.bellBtn}
              onClick={toggleColorMode}
              aria-label={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={colorMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {colorMode === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
            </button>

            {me ? (
              <>
                <Link to="/notifications" className={styles.bellBtn} aria-label="Notifications">
                  <IconBell size={18} />
                  {me.unreadNotifications > 0 && (
                    <span className={`mono ${styles.badge}`}>{me.unreadNotifications}</span>
                  )}
                </Link>
                <Link to={`/u/${me.username}`} className={styles.topProfile} title={me.displayName}>
                  <Avatar src={me.avatarUrl} name={me.displayName} accent={me.accent} size="sm" />
                </Link>
              </>
            ) : (
              <Link to="/login" className={styles.topLogin}>Log in</Link>
            )}
          </div>
        </header>

        <main id="main" className={styles.main}>
          <Outlet />
        </main>

        <SiteFooter />
      </div>

      <nav className={styles.mobileBar} aria-label="Mobile navigation">
        {NAV.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `${styles.mobItem} ${isActive ? styles.mobActive : ''}`}>
              <Icon size={20} />
              <span>{item.label.split(' ')[0]}</span>
            </NavLink>
          );
        })}
      </nav>

      {me && <Assistant me={me} />}
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <p>Planet CUNY is a student project, not affiliated with or endorsed by The City University of New York.</p>
    </footer>
  );
}
