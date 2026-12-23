import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, CheckCircle2, Clock, SlidersHorizontal, Tablet, UserCheck, Volume2, VolumeX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InstallPwaButton } from '../components/InstallPwaButton';
import { StatusBadge } from '../components/StatusBadge';
import { ThemeToggle } from '../components/ThemeToggle';
import { useQueue } from '../context/QueueContext';
import {
  formatCountdown,
  formatWaitLabel,
  getEmployeeMetrics,
  getRecentlyCompletedTokens,
  getUpcomingTokens,
} from '../services/queueEngine';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.38);
    });
  } catch {
    // ignore audio restrictions
  }
}

export const LedDisplayPage: React.FC = () => {
  const { state, now } = useQueue();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const lastChimedEventId = useRef<string | null>(null);

  useEffect(() => {
    if (
      soundEnabled &&
      state.lastEvent &&
      state.lastEvent.type === 'SERVICE_STARTED' &&
      state.lastEvent.id !== lastChimedEventId.current
    ) {
      lastChimedEventId.current = state.lastEvent.id;
      playGentleChime();
    }
  }, [soundEnabled, state.lastEvent]);

  const activeCallout = useMemo(() => {
    if (
      !state.lastEvent ||
      state.lastEvent.type !== 'SERVICE_STARTED' ||
      now - state.lastEvent.timestamp > 5000
    ) {
      return null;
    }
    const emp = state.employees.find((e) => e.id === state.lastEvent?.employeeId);
    const tok = state.tokens.find(
      (t) => t.displayCode === state.lastEvent?.tokenCode && t.employeeId === state.lastEvent?.employeeId
    );
    return {
      tokenCode: state.lastEvent.tokenCode ?? '',
      customerName: tok?.customerName ?? '',
      employeeName: emp?.name ?? '',
      chairNumber: emp?.chairNumber ?? '',
    };
  }, [state.lastEvent, state.employees, state.tokens, now]);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(now);
  }, [now]);

  const formattedTime = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(now);
  }, [now]);

  const employeeMetricsList = useMemo(
    () => state.employees.map((emp) => getEmployeeMetrics(state, emp, now)),
    [state, now]
  );

  const upcomingTokens = useMemo(() => getUpcomingTokens(state, now), [state, now]);
  const completedTokens = useMemo(() => getRecentlyCompletedTokens(state, 6), [state]);

  const isRecentEventForEmployee = (employeeId: string) => {
    if (!state.lastEvent) return false;
    return (
      state.lastEvent.employeeId === employeeId &&
      now - state.lastEvent.timestamp < 5000
    );
  };

  return (
    <div className="led-shell">
      {/* TOP SECTION */}
      <header
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '20px',
          padding: '18px 28px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h1 style={{ fontSize: '30px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
              {state.config.businessName}
            </h1>
            <span
              className="status-badge"
              style={{ fontSize: '11px', padding: '4px 10px', color: 'var(--mut)' }}
            >
              <span className="status-dot" style={{ background: 'var(--green)' }} />
              LIVE
            </span>
          </div>
          <p className="mut" style={{ fontSize: '16px', fontWeight: 500 }}>
            Welcome! Please watch the display for your token number &amp; assigned chair.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '30px', fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
              {formattedTime}
            </div>
            <div className="mut" style={{ fontSize: '14px', fontWeight: 600 }}>
              {formattedDate}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playGentleChime();
            }}
            aria-label={soundEnabled ? 'Mute chime' : 'Enable chime'}
            style={{ padding: '9px 14px', fontSize: '14px' }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            <span>{soundEnabled ? 'Chime On' : 'Muted'}</span>
          </button>
          <InstallPwaButton />
          <ThemeToggle />
        </div>
      </header>

      {activeCallout && (
        <div
          className="card card-peach page-in"
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            padding: '14px 24px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '20px', fontWeight: 700 }}>
            <Bell size={20} />
            <span>
              Now Calling {activeCallout.tokenCode}
              {activeCallout.customerName ? ` — ${activeCallout.customerName}` : ''}
            </span>
          </div>
          <div style={{ fontSize: '18px', fontWeight: 700 }}>
            Chair {activeCallout.chairNumber} ({activeCallout.employeeName})
          </div>
        </div>
      )}

      {/* TOP HERO SECTION: UP NEXT */}
      <section className="card card-lilac" style={{ padding: '22px 28px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <UserCheck size={24} />
            <h2 style={{ fontSize: '24px', fontWeight: 700, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Up Next
            </h2>
          </div>
          <span className="mut" style={{ fontSize: '15px', fontWeight: 600 }}>
            {upcomingTokens.length} waiting in queue
          </span>
        </div>

        {upcomingTokens.length === 0 ? (
          <div className="mut" style={{ fontSize: '18px', padding: '14px 0', textAlign: 'center' }}>
            No customers currently waiting. Walk right up to the kiosk!
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '12px',
            }}
          >
            {upcomingTokens.slice(0, 8).map((item) => {
              const emp = state.employees.find((e) => e.id === item.token.employeeId);
              return (
                <div
                  key={item.token.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '14px 18px',
                    borderRadius: '18px',
                    background: 'var(--glass-strong)',
                    border: '1px solid var(--edge)',
                    fontSize: '20px',
                    fontWeight: 600,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <span
                      style={{
                        padding: '5px 12px',
                        borderRadius: '99px',
                        background: 'var(--dark)',
                        color: 'var(--on)',
                        fontSize: '18px',
                        fontWeight: 700,
                      }}
                    >
                      {item.token.displayCode}
                    </span>
                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.token.customerName}
                    </span>
                  </div>
                  <div className="mut" style={{ fontSize: '16px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                    {emp?.name} • Chair {item.token.chairNumber} • ~{item.estimatedWaitMinutes}m
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* MAIN SECTION - CHAIR & EMPLOYEE STATUS */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '18px',
        }}
      >
        {employeeMetricsList.map((m) => {
          const {
            employee,
            currentToken,
            nextToken,
            remainingCurrentSeconds,
            estimatedWaitMinutesForNewCustomer,
          } = m;
          const highlight = isRecentEventForEmployee(employee.id);

          return (
            <div
              key={employee.id}
              className={`card ${currentToken ? 'card-peach' : ''} ${highlight ? 'highlight-pulse' : ''}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
                padding: '24px',
              }}
            >
              {/* Chair & Employee Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                <div>
                  <div
                    className="mut"
                    style={{
                      fontSize: '14px',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                    }}
                  >
                    CHAIR {employee.chairNumber}
                  </div>
                  <div style={{ fontSize: '30px', fontWeight: 700, lineHeight: 1.15, textTransform: 'uppercase' }}>
                    {employee.name}
                  </div>
                </div>
                <StatusBadge status={employee.status} size="lg" />
              </div>

              {/* Now Serving Box */}
              <div
                style={{
                  background: 'var(--glass-strong)',
                  border: '1px solid var(--edge)',
                  borderRadius: '22px',
                  padding: '18px',
                }}
              >
                <div
                  className="mut"
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: '6px',
                  }}
                >
                  {currentToken ? 'NOW SERVING' : 'CHAIR STATUS'}
                </div>

                {currentToken ? (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: '10px',
                        marginBottom: '6px',
                      }}
                    >
                      <span style={{ fontSize: '44px', fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em' }}>
                        {currentToken.displayCode}
                      </span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '18px',
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                          color: remainingCurrentSeconds === 0 ? 'var(--amber)' : 'var(--ink)',
                        }}
                      >
                        <Clock size={18} />
                        {remainingCurrentSeconds === 0
                          ? 'Finishing'
                          : `${formatCountdown(remainingCurrentSeconds)} left`}
                      </span>
                    </div>
                    <div style={{ fontSize: '18px', fontWeight: 600 }}>
                      {currentToken.customerName}
                      <span className="mut" style={{ fontWeight: 500 }}>
                        {' '}
                        • {currentToken.serviceNames.join(' + ')}
                      </span>
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: '24px', fontWeight: 700, padding: '10px 0' }}>
                    {employee.status === 'AVAILABLE'
                      ? 'Ready for Next Customer'
                      : employee.status === 'ON_BREAK'
                      ? 'On Short Break'
                      : 'Currently Unavailable'}
                  </div>
                )}
              </div>

              {/* Next Customer & Estimated Availability */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '16px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderRadius: '16px',
                    background: 'var(--glass)',
                    border: '1px solid var(--edge)',
                  }}
                >
                  <span className="mut" style={{ fontWeight: 700, fontSize: '13px', textTransform: 'uppercase' }}>
                    Next Customer
                  </span>
                  <strong style={{ fontSize: '17px' }}>
                    {nextToken ? `${nextToken.displayCode} • ${nextToken.customerName}` : 'No one waiting'}
                  </strong>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 6px 0',
                  }}
                >
                  <span className="mut" style={{ fontSize: '14px', fontWeight: 600 }}>
                    Estimated Availability
                  </span>
                  <strong
                    style={{
                      fontSize: '16px',
                      color:
                        estimatedWaitMinutesForNewCustomer === 0
                          ? 'var(--green)'
                          : estimatedWaitMinutesForNewCustomer < 0
                          ? 'var(--red)'
                          : 'var(--ink)',
                    }}
                  >
                    {formatWaitLabel(estimatedWaitMinutesForNewCustomer)}
                  </strong>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* BOTTOM SECTION: CURRENTLY BUSY & RECENTLY COMPLETED */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gap: '18px',
          flex: 1,
        }}
      >
        {/* CURRENTLY BUSY */}
        <div className="card" style={{ padding: '22px 26px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Clock size={22} />
              <h2 style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                Currently Busy
              </h2>
            </div>
            <span className="mut" style={{ fontSize: '14px', fontWeight: 600 }}>
              {employeeMetricsList.filter((m) => m.currentToken !== null).length} active chairs
            </span>
          </div>

          {employeeMetricsList.filter((m) => m.currentToken !== null).length === 0 ? (
            <div className="mut" style={{ fontSize: '16px', padding: '18px 0', textAlign: 'center' }}>
              All chairs are currently free.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '10px',
              }}
            >
              {employeeMetricsList
                .filter((m) => m.currentToken !== null)
                .map(({ employee, currentToken, remainingCurrentSeconds }) => (
                  <div
                    key={employee.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      padding: '12px 16px',
                      borderRadius: '18px',
                      background: 'var(--glass-strong)',
                      border: '1px solid var(--edge)',
                      fontSize: '16px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700 }}>
                        {currentToken!.displayCode} — {currentToken!.customerName}
                      </div>
                      <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>
                        Chair {employee.chairNumber} • {employee.name}
                      </div>
                    </div>
                    <strong style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {remainingCurrentSeconds === 0
                        ? 'Finishing'
                        : `${formatCountdown(remainingCurrentSeconds)} left`}
                    </strong>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* RECENTLY COMPLETED */}
        <div className="card" style={{ padding: '22px 26px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <CheckCircle2 size={22} style={{ color: 'var(--green)' }} />
            <h2 style={{ fontSize: '20px', fontWeight: 700, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
              Recently Completed
            </h2>
          </div>

          {completedTokens.length === 0 ? (
            <div className="mut" style={{ fontSize: '15px', padding: '16px 0' }}>
              Completed tokens will appear here.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {completedTokens.map((tok) => {
                const emp = state.employees.find((e) => e.id === tok.employeeId);
                return (
                  <div
                    key={tok.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 14px',
                      borderRadius: '16px',
                      background: 'var(--glass)',
                      border: '1px solid var(--edge)',
                      fontSize: '15px',
                    }}
                  >
                    <strong>
                      {tok.displayCode} — {tok.customerName}
                    </strong>
                    <span className="mut" style={{ fontWeight: 600 }}>
                      {emp?.name} • Chair {tok.chairNumber}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <footer
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '14px',
          fontSize: '13px',
        }}
      >
        <Link
          to="/"
          className="mut"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', textDecoration: 'none', fontWeight: 600 }}
        >
          <Tablet size={14} />
          Tablet Kiosk
        </Link>
        <Link
          to="/demo"
          className="mut"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', textDecoration: 'none', fontWeight: 600 }}
        >
          <SlidersHorizontal size={14} />
          Staff Demo
        </Link>
      </footer>
    </div>
  );
};
