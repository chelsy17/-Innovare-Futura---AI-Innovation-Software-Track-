import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import type { StudentCard as StudentCardData } from '../lib/types';
import { accentStyle } from '../lib/design';
import { Avatar } from './Avatar';
import { RouteBullet } from './RouteBullet';
import { BadgeArt } from './BadgeArt';
import { Button } from './Button';
import { BrandLogo, IconFlip, IconLock, IconQr } from './Icons';
import styles from './StudentCard.module.css';

export function StudentCard({ card }: { card: StudentCardData }) {
  const [flipped, setFlipped] = useState(false);
  const qrUrl = `${window.location.origin}${card.qrPath}`;

  if (card.restricted) {
    return (
      <div className={styles.wrap} style={accentStyle(card.theme.accent) as CSSProperties}>
        <div className={`${styles.card} ${styles.restricted}`}>
          <div className={styles.topRow}>
            <span className="caps" style={{ color: '#cbd5e1' }}>ORBITAL PASS · PRIVATE</span>
            <IconLock size={15} color="#cbd5e1" />
          </div>
          <div className={styles.idRow}>
            <Avatar src={card.user.avatarUrl} name={card.user.displayName} accent={card.user.accent} size="md" />
            <div>
              <div className="sign" style={{ color: '#ffffff' }}>{card.user.displayName}</div>
              {card.user.campus && <RouteBullet campus={card.user.campus} size="sm" showName />}
            </div>
          </div>
          <p className={styles.muted}>This rider restricts their full orbital pass.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrap} style={accentStyle(card.theme.accent) as CSSProperties}>
      <div
        className={`${styles.scene} ${flipped ? styles.flipped : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => setFlipped((f) => !f)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFlipped((f) => !f); }
        }}
      >
        <div className={`${styles.face} ${styles.front}`}>
          <div className={styles.glow} />
          <div className={styles.topRow}>
            <span className={styles.passBrand}><BrandLogo size={20} /> PLANET CUNY PASS</span>
            <span className="mono" style={{ fontSize: 11, color: '#cbd5e1', whiteSpace: 'nowrap' }}>{card.serial}</span>
          </div>
          <div className={styles.idRow}>
            <Avatar src={card.user.avatarUrl} name={card.user.displayName} accent={card.user.accent} size="lg" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className={`sign ${styles.name}`}>{card.user.displayName}</div>
              <div className={styles.meta}>
                {card.user.pronouns && <span>{card.user.pronouns}</span>}
                {card.major && <span>{card.major}</span>}
                {card.classYear && <span className="mono">&apos;{String(card.classYear).slice(-2)}</span>}
              </div>
              {card.user.campus && <div style={{ marginTop: 6 }}><RouteBullet campus={card.user.campus} size="sm" showName /></div>}
            </div>
          </div>
          <div className={styles.tags}>
            {card.interests.slice(0, 3).map((t) => <span key={t} className={styles.tag}>#{t}</span>)}
          </div>
        </div>

        <div className={`${styles.face} ${styles.back}`}>
          <div className={styles.backGrid}>
            <div className={styles.qrFrame}>
              <QRCodeSVG value={qrUrl} size={118} level="M" includeMargin bgColor="#ffffff" fgColor="#090b12" />
              <span className="mono" style={{ fontSize: 10, color: '#090b12', fontWeight: 700 }}>{card.serial}</span>
            </div>
            <div className={styles.backInfo}>
              <span className="caps" style={{ color: '#94a3b8' }}>Scan to Connect</span>
              {card.topBadges.length > 0 && (
                <div className={styles.miniBadges}>
                  {card.topBadges.slice(0, 3).map((ub) => (
                    <BadgeArt key={ub.badge.id} art={ub.badge.art} size={40} title={ub.badge.name} />
                  ))}
                </div>
              )}
              {card.topSpaces.length > 0 && (
                <div className={styles.spaceChips}>
                  {card.topSpaces.slice(0, 2).map((s) => (
                    <span key={s.space.id} className={styles.spaceChip}>{s.space.name}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.actionRow}>
        <Link to={`/u/${card.user.username}/card`} className={styles.fullLink}>Full screen QR →</Link>
        <Button variant="secondary" size="sm" onClick={() => setFlipped((f) => !f)}>
          {flipped ? <IconFlip size={14} /> : <IconQr size={14} />}
          {flipped ? 'Flip to front' : 'Show QR to connect'}
        </Button>
      </div>
    </div>
  );
}
