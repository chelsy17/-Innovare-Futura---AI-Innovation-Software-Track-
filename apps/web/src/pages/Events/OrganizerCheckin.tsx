import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { api, errorMessage, qk } from '../../lib/api';
import { watchEvent } from '../../lib/socket';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Skeleton } from '../../components/Skeleton';

export function OrganizerCheckin() {
  const { id = '' } = useParams();
  const [liveCount, setLiveCount] = useState<number | null>(null);

  const stationQ = useQuery({
    queryKey: qk.checkinStation(id),
    queryFn: () => api.events.checkinStation(id),
    refetchInterval: 25_000,
  });

  useEffect(() => {
    if (!id) return;
    return watchEvent(id, setLiveCount);
  }, [id]);

  if (stationQ.isLoading) return <Skeleton height="18rem" />;
  if (stationQ.isError || !stationQ.data) return <ErrorPanel message={errorMessage(stationQ.error)} />;

  const st = stationQ.data;
  const qrUrl = st.qr ? `${window.location.origin}${st.qr.path}` : null;

  return (
    <div style={{ maxWidth: '34rem', margin: '0 auto', textAlign: 'center' }}>
      <Panel heavy>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: 16 }}>
          <span className="caps">ORGANIZER CHECK-IN STATION · {st.method}</span>
          <h1 className="sign">Live Check-ins: {liveCount ?? st.count}</h1>
          {qrUrl && (
            <div style={{ padding: 16, background: '#fff', borderRadius: 16 }}>
              <QRCodeSVG value={qrUrl} size={240} bgColor="#ffffff" fgColor="#090b12" />
            </div>
          )}
          {st.code && (
            <div className="mono" style={{ fontSize: 44, fontWeight: 800, letterSpacing: '0.2em', color: 'var(--signal)' }}>
              {st.code}
            </div>
          )}
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            {st.isOpen ? 'Check-in window is OPEN. Students automatically earn the event badge.' : 'Check-in window is currently closed.'}
          </p>
        </div>
      </Panel>
    </div>
  );
}
