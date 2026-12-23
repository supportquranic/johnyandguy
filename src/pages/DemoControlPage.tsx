import React, { useMemo, useState } from 'react';
import {
  CheckCircle,
  Coffee,
  ExternalLink,
  FastForward,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Tablet,
  Monitor,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { ThemeToggle } from '../components/ThemeToggle';
import { useQueue } from '../context/QueueContext';
import {
  formatCountdown,
  formatWaitLabel,
  getEmployeeMetrics,
} from '../services/queueEngine';
import type { EmployeeStatus } from '../types/queue';

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export const DemoControlPage: React.FC = () => {
  const {
    state,
    now,
    createToken,
    callNextToken,
    startServingToken,
    completeCurrentService,
    cancelToken,
    skipToken,
    setEmployeeStatus,
    updateConfig,
    resetDemo,
  } = useQueue();

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  const employeeMetricsList = useMemo(
    () => state.employees.map((emp) => getEmployeeMetrics(state, emp, now)),
    [state, now]
  );

  const handleQuickWalkIn = () => {
    const names = ['Bilal', 'Fawad', 'Kamran', 'Danish', 'Ahsan', 'Tariq'];
    const randomName = names[Math.floor(Math.random() * names.length)];
    const availableOrShortest = [...employeeMetricsList]
      .filter((m) => m.employee.status !== 'UNAVAILABLE')
      .sort((a, b) => a.estimatedWaitMinutesForNewCustomer - b.estimatedWaitMinutesForNewCustomer)[0];

    if (!availableOrShortest) return;
    const svc = state.services[Math.floor(Math.random() * state.services.length)];
    createToken({
      customerName: randomName,
      customerPhone: '03001234567',
      serviceIds: [svc.id],
      employeeId: availableOrShortest.employee.id,
    });
  };

  return (
    <div className="tablet-shell" style={{ maxWidth: '1160px' }}>
      {/* Header */}
      <header
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, var(--lilac), var(--peach))',
              border: '1px solid var(--edge)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <SlidersHorizontal size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 700 }}>
              Staff Demo Control Panel
            </h1>
            <p className="mut" style={{ fontSize: '14px' }}>
              Simulate staff actions here — changes sync instantly to the Tablet &amp; LED Display.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Link to="/" target="_blank" rel="noreferrer" className="pill" style={{ fontSize: '14px' }}>
            <Tablet size={15} />
            <span>Tablet Kiosk</span>
            <ExternalLink size={13} />
          </Link>
          <Link to="/display" target="_blank" rel="noreferrer" className="pill" style={{ fontSize: '14px' }}>
            <Monitor size={15} />
            <span>LED Display</span>
            <ExternalLink size={13} />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {/* Global Demo Toolbar */}
      <div
        className="card card-lilac"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          flexWrap: 'wrap',
          marginBottom: '20px',
          padding: '16px 20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="primary" onClick={handleQuickWalkIn} style={{ padding: '10px 18px', fontSize: '14px' }}>
            <UserPlus size={16} />
            <span>Add Quick Walk-In Token</span>
          </button>

          <button
            type="button"
            onClick={() =>
              updateConfig({ allowMultipleServices: !state.config.allowMultipleServices })
            }
            style={{ padding: '10px 16px', fontSize: '14px' }}
          >
            <span>
              Tablet Multi-Select:{' '}
              <strong>{state.config.allowMultipleServices ? 'ON' : 'OFF'}</strong>
            </span>
          </button>
        </div>

        <button
          type="button"
          className="danger"
          onClick={() =>
            setConfirmDialog({
              title: 'Reset Demo Data?',
              message: 'This will restore the default services, employees, and sample queue tokens.',
              confirmLabel: 'Reset Demo',
              onConfirm: () => {
                resetDemo();
                setConfirmDialog(null);
              },
            })
          }
          style={{ padding: '10px 16px', fontSize: '14px' }}
        >
          <RotateCcw size={15} />
          <span>Reset Demo</span>
        </button>
      </div>

      {/* Employee & Chair Queue Controls */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '16px',
        }}
      >
        {employeeMetricsList.map((m) => {
          const {
            employee,
            currentToken,
            waitingTokens,
            remainingCurrentSeconds,
            estimatedWaitMinutesForNewCustomer,
          } = m;

          return (
            <div key={employee.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Employee Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <div className="mut" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>
                    Chair {employee.chairNumber}
                  </div>
                  <div style={{ fontSize: '22px', fontWeight: 700 }}>{employee.name}</div>
                </div>
                <StatusBadge status={employee.status} />
              </div>

              {/* Availability Controls */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {(['AVAILABLE', 'BUSY', 'ON_BREAK', 'UNAVAILABLE'] as EmployeeStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEmployeeStatus(employee.id, st)}
                    className={employee.status === st ? 'primary' : ''}
                    style={{ padding: '7px 12px', fontSize: '12px' }}
                  >
                    {st === 'ON_BREAK' ? 'Break' : st.charAt(0) + st.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              {/* Current Serving Token */}
              <div
                style={{
                  padding: '14px',
                  borderRadius: '18px',
                  background: 'var(--glass-strong)',
                  border: '1px solid var(--edge)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span className="mut" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase' }}>
                    Currently Serving
                  </span>
                  <span className="mut" style={{ fontSize: '12px', fontWeight: 600 }}>
                    New Wait: {formatWaitLabel(estimatedWaitMinutesForNewCustomer)}
                  </span>
                </div>

                {currentToken ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ fontSize: '20px' }}>{currentToken.displayCode}</strong>{' '}
                        <span style={{ fontWeight: 600 }}>{currentToken.customerName}</span>
                        <div className="mut" style={{ fontSize: '13px' }}>
                          {currentToken.serviceNames.join(' + ')}
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                        {formatCountdown(remainingCurrentSeconds)}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="primary"
                        onClick={() => completeCurrentService(employee.id)}
                        style={{ padding: '9px 14px', fontSize: '13px', flex: 1 }}
                      >
                        <CheckCircle size={15} />
                        <span>Complete Service</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => skipToken(currentToken.id)}
                        style={{ padding: '9px 12px', fontSize: '13px' }}
                        title="Skip current token"
                      >
                        <SkipForward size={15} />
                        <span>Skip</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <span className="mut" style={{ fontSize: '14px' }}>No active customer</span>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {employee.status === 'ON_BREAK' ? (
                        <button
                          type="button"
                          className="primary"
                          onClick={() => setEmployeeStatus(employee.id, 'AVAILABLE')}
                          style={{ padding: '8px 14px', fontSize: '13px' }}
                        >
                          <Coffee size={14} />
                          <span>Resume</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="primary"
                          disabled={waitingTokens.length === 0 || employee.status === 'UNAVAILABLE'}
                          onClick={() => callNextToken(employee.id)}
                          style={{ padding: '8px 14px', fontSize: '13px' }}
                        >
                          <FastForward size={14} />
                          <span>Call Next</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Call Next shortcut even when busy */}
              {currentToken && waitingTokens.length > 0 && (
                <button
                  type="button"
                  onClick={() => callNextToken(employee.id)}
                  style={{ padding: '10px 14px', fontSize: '13px' }}
                >
                  <FastForward size={15} />
                  <span>Complete &amp; Call Next ({waitingTokens[0].displayCode})</span>
                </button>
              )}

              {/* Waiting Queue List */}
              <div>
                <div className="mut" style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', marginBottom: '8px' }}>
                  Waiting Queue ({waitingTokens.length})
                </div>
                {waitingTokens.length === 0 ? (
                  <div className="mut" style={{ fontSize: '13px', padding: '8px 0' }}>
                    Queue is empty.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {waitingTokens.map((tok, idx) => (
                      <div
                        key={tok.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          padding: '10px 12px',
                          borderRadius: '16px',
                          background: 'var(--glass)',
                          border: '1px solid var(--edge)',
                          fontSize: '14px',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <strong>
                            #{idx + 1} • {tok.displayCode}
                          </strong>{' '}
                          <span>{tok.customerName}</span>
                          <div className="mut" style={{ fontSize: '12px' }}>
                            {tok.serviceNames.join(' + ')} ({tok.totalDurationMinutes}m)
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => startServingToken(tok.id)}
                            title="Start serving this token"
                            style={{ padding: '7px 10px', fontSize: '12px' }}
                          >
                            <Play size={13} />
                            <span>Serve</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => skipToken(tok.id)}
                            title="Skip token"
                            style={{ padding: '7px 10px', fontSize: '12px' }}
                          >
                            <SkipForward size={13} />
                          </button>
                          <button
                            type="button"
                            className="danger"
                            onClick={() =>
                              setConfirmDialog({
                                title: `Cancel Token ${tok.displayCode}?`,
                                message: `Remove ${tok.customerName} from ${employee.name}'s queue? Waiting times will recalculate immediately.`,
                                confirmLabel: 'Cancel Token',
                                onConfirm: () => {
                                  cancelToken(tok.id);
                                  setConfirmDialog(null);
                                },
                              })
                            }
                            title="Cancel token"
                            style={{ padding: '7px 10px', fontSize: '12px' }}
                          >
                            <XCircle size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div className="modal-bg" role="dialog" aria-modal="true">
          <div className="modal page-in">
            <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
              {confirmDialog.title}
            </h2>
            <p className="mut" style={{ fontSize: '15px', marginBottom: '20px' }}>
              {confirmDialog.message}
            </p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                style={{ flex: 1 }}
              >
                Keep
              </button>
              <button
                type="button"
                className="primary"
                onClick={confirmDialog.onConfirm}
                style={{ flex: 1 }}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
