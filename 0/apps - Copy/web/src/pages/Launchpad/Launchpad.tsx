import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '../../lib/api';
import { useMe } from '../../features/useMe';
import { Panel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { BadgeArt, BUILTIN_BADGES } from '../../components/BadgeArt';
import { IconBook, IconCheck, IconFlame, IconRocket, IconSparkles, IconTrain } from '../../components/Icons';

const COMMUTE_LINES = [
  { line: '7 Train → Queens College / LaGuardia', color: '#9B3FB5', riders: 48 },
  { line: '6 Train → Hunter / Baruch', color: '#138A4A', riders: 92 },
  { line: 'A / C / 1 → City College / BMCC', color: '#1C3FAA', riders: 74 },
  { line: '2 / 5 / Q → Brooklyn College / City Tech', color: '#E8432E', riders: 61 },
  { line: 'Staten Island Ferry → CSI', color: '#FF6319', riders: 29 },
];

export function Launchpad() {
  const { data: me } = useMe();
  const [course, setCourse] = useState('CSC 220');
  const [checkedSteps, setCheckedSteps] = useState<string[]>(['card']);

  const eventsQ = useQuery({ queryKey: qk.userEvents(me?.username ?? 'me'), queryFn: () => api.users.eventsAttended(me!.username), enabled: !!me });
  const spacesQ = useQuery({ queryKey: qk.spaces({ q: course }), queryFn: () => api.spaces.list({ q: course }) });

  const toggleStep = (id: string) =>
    setCheckedSteps((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const stampedCampuses = new Set((eventsQ.data ?? []).map((e) => e.event.campus?.code).filter(Boolean));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 className="sign" style={{ fontSize: 'var(--text-2xl)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconRocket size={26} /> Student Launchpad &amp; Orbital Tools
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Standout CUNY tools: Campus Passport, Study Matcher, Commute Crew, Free Food Radar, and New Student Checklist.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(21rem, 1fr))', gap: 16 }}>
        {/* Campus Passport */}
        <Panel heavy>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="sign">Campus Passport</h2>
            <span className="mono" style={{ fontSize: 12, color: 'var(--signal)' }}>{stampedCampuses.size} / 3 Campuses</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <BadgeArt art={BUILTIN_BADGES['campus-hopper']} size={72} />
            <p style={{ fontSize: 13, color: 'var(--text-2)' }}>
              Check in at events across 3 different CUNY campuses to unlock the <strong>Campus Hopper</strong> boarding pass badge!
            </p>
          </div>
          <div style={{ marginTop: 12 }}>
            <Link to="/events"><Button variant="accent" size="sm">Find Events to Stamp</Button></Link>
          </div>
        </Panel>

        {/* New Student Launchpad Checklist */}
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconSparkles size={18} /> First-Semester Checklist
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { id: 'card', label: 'Customize your Orbital Pass & Theme' },
              { id: 'groups', label: 'Join 3 stations (clubs, forums, or study squads)' },
              { id: 'event', label: 'Check in to 1 campus event & earn a badge' },
              { id: 'buddy', label: 'Connect with a transfer or upperclassman buddy' },
            ].map((st) => {
              const done = checkedSteps.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleStep(st.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2)', border: 'var(--border)', textAlign: 'left', color: done ? 'var(--text-muted)' : 'var(--text)', textDecoration: done ? 'line-through' : 'none' }}
                >
                  <span style={{ width: 20, height: 20, borderRadius: 6, background: done ? 'var(--success)' : 'transparent', border: '1px solid var(--line-strong)', display: 'grid', placeItems: 'center', color: '#000' }}>
                    {done && <IconCheck size={13} />}
                  </span>
                  <span style={{ fontSize: 13 }}>{st.label}</span>
                </button>
              );
            })}
          </div>
        </Panel>

        {/* Study Matcher */}
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconBook size={18} /> Study Matcher
          </h2>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input value={course} onChange={(e) => setCourse(e.target.value)} placeholder="Course code (e.g. CSC 220)" style={{ flex: 1, padding: '8px 10px', borderRadius: 10, background: 'var(--bg)', border: 'var(--border)', color: 'var(--text)' }} />
            <Link to="/spaces/new"><Button variant="secondary" size="sm">Create Squad</Button></Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {(spacesQ.data ?? []).slice(0, 3).map((s) => (
              <Link key={s.id} to={`/s/${s.slug}`} style={{ padding: 8, borderRadius: 8, background: 'var(--surface-2)', border: 'var(--border)', fontSize: 13 }}>
                <strong>{s.name}</strong> · <span style={{ color: 'var(--text-muted)' }}>{s.memberCount} members</span>
              </Link>
            ))}
          </div>
        </Panel>

        {/* Commute Crew */}
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconTrain size={18} /> Commute Crew (Opt-in Lines)
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>Meet classmates riding the same line. Addresses &amp; live GPS are never shared.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {COMMUTE_LINES.map((c) => (
              <div key={c.line} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', borderRadius: 8, background: 'var(--surface-2)', borderLeft: `4px solid ${c.color}` }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{c.line}</span>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.riders} riders</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconFlame size={22} color="#f5c518" />
            <div>
              <div className="sign">Free Food Radar &amp; Club Fair Mode</div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Find events tagged #free-food or scan a club QR to follow + check in + earn a badge in one tap.</p>
            </div>
          </div>
          <Link to="/events"><Button variant="accent">Open Free Food Radar</Button></Link>
        </div>
      </Panel>
    </div>
  );
}
