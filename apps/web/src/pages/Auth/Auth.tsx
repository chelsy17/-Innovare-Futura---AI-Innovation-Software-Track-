import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, fieldErrors, isApiError, qk } from '../../lib/api';
import { connectSocket } from '../../lib/socket';
import { useToast } from '../../app/ToastContext';
import { makeWelcomeOrbitBadge } from '../../components/BadgeArt';
import { Panel, ErrorPanel } from '../../components/Panel';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { IconPlanet } from '../../components/Icons';
import styles from './Auth.module.css';

export function Login() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { pushBadgeToast } = useToast();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('maya.demo@login.cuny.edu');
  const [password, setPassword] = useState('planetcuny');

  const mut = useMutation({
    mutationFn: () => api.auth.login(email.trim(), password),
    onSuccess: (me) => {
      qc.setQueryData(qk.me, me);
      connectSocket();
      pushBadgeToast(makeWelcomeOrbitBadge(me.memberSince));
      navigate(me.onboarded ? from : '/welcome', { replace: true });
    },
    onError: (err) => {
      if (isApiError(err) && err.code === 'EMAIL_NOT_VERIFIED') {
        navigate('/verify', { state: { email: email.trim() } });
      }
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mut.mutate();
  }

  return (
    <div className={styles.wrap}>
      <Panel heavy className={styles.card}>
        <div className={styles.head}>
          <span className={styles.orb}><IconPlanet size={24} /></span>
          <h1 className="sign">Sign in to Planet CUNY</h1>
          <p className={styles.sub}>Enter your CUNY orbit. Demo: maya.demo@login.cuny.edu / planetcuny</p>
        </div>
        <form className={styles.form} onSubmit={onSubmit}>
          <TextField label="CUNY Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {mut.isError && <ErrorPanel message={errorMessage(mut.error)} />}
          <Button type="submit" variant="accent" size="lg" fullWidth disabled={mut.isPending}>
            {mut.isPending ? 'Launching…' : 'Sign in & Claim First Orbit Badge'}
          </Button>
        </form>
        <p className={styles.foot}>New to Planet CUNY? <Link to="/signup" className={styles.link}>Create an account</Link></p>
      </Panel>
    </div>
  );
}

export function Signup() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [birthYear, setBirthYear] = useState('2004');

  const mut = useMutation({
    mutationFn: () =>
      api.auth.signup({
        email: email.trim(),
        password,
        username: username.trim().toLowerCase(),
        displayName: displayName.trim(),
        birthYear: Number(birthYear),
      }),
    onSuccess: (res) => {
      navigate('/verify', { state: { email: res.email, hint: res.hint } });
    },
  });

  const fErr = mut.isError ? fieldErrors(mut.error) : {};

  return (
    <div className={styles.wrap}>
      <Panel heavy className={styles.card}>
        <div className={styles.head}>
          <span className={styles.orb}><IconPlanet size={24} /></span>
          <h1 className="sign">Join Planet CUNY</h1>
          <p className={styles.sub}>Only verified @cuny.edu emails can board.</p>
        </div>
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}>
          <TextField label="CUNY Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@login.cuny.edu" error={fErr.email} required />
          <TextField label="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Maya Torres" error={fErr.displayName} required />
          <TextField label="Username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="maya_t" error={fErr.username} required />
          <div className={styles.twoCol}>
            <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={fErr.password} required />
            <TextField label="Birth Year" type="number" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} error={fErr.birthYear} required />
          </div>
          {mut.isError && <ErrorPanel message={errorMessage(mut.error)} />}
          <Button type="submit" variant="accent" size="lg" fullWidth disabled={mut.isPending}>
            {mut.isPending ? 'Sending code…' : 'Create Account'}
          </Button>
        </form>
        <p className={styles.foot}>Already have an account? <Link to="/login" className={styles.link}>Sign in</Link></p>
      </Panel>
    </div>
  );
}

export function Verify() {
  const location = useLocation();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { pushBadgeToast, pushToast } = useToast();
  const state = (location.state as { email?: string; hint?: string } | null) ?? {};

  const [email, setEmail] = useState(state.email ?? '');
  const [code, setCode] = useState('');

  const verifyMut = useMutation({
    mutationFn: () => api.auth.verify(email.trim(), code.trim()),
    onSuccess: (me) => {
      qc.setQueryData(qk.me, me);
      connectSocket();
      pushBadgeToast(makeWelcomeOrbitBadge(me.memberSince));
      navigate('/welcome', { replace: true });
    },
  });

  const resendMut = useMutation({
    mutationFn: () => api.auth.resendCode(email.trim()),
    onSuccess: (res) => pushToast({ kind: 'info', message: res.hint }),
  });

  return (
    <div className={styles.wrap}>
      <Panel heavy className={styles.card}>
        <div className={styles.head}>
          <h1 className="sign">Verify your CUNY email</h1>
          <p className={styles.sub}>{state.hint ?? 'Enter the 6-digit code printed in the API terminal.'}</p>
        </div>
        <form className={styles.form} onSubmit={(e) => { e.preventDefault(); verifyMut.mutate(); }}>
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <TextField label="6-Digit Code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} placeholder="123456" required />
          {verifyMut.isError && <ErrorPanel message={errorMessage(verifyMut.error)} />}
          <Button type="submit" variant="accent" size="lg" fullWidth disabled={verifyMut.isPending}>
            {verifyMut.isPending ? 'Verifying…' : 'Verify & Launch'}
          </Button>
          <Button variant="quiet" onClick={() => resendMut.mutate()} disabled={resendMut.isPending || !email}>
            Resend verification code
          </Button>
        </form>
      </Panel>
    </div>
  );
}
