import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Monitor,
  SlidersHorizontal,
  User,
  Users,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { InstallPwaButton } from '../components/InstallPwaButton';
import { ServiceIcon } from '../components/ServiceIcon';
import { StatusBadge } from '../components/StatusBadge';
import { ThemeToggle } from '../components/ThemeToggle';
import { useQueue } from '../context/QueueContext';
import {
  formatWaitLabel,
  getEmployeeMetrics,
  getTokenWaitEstimate,
} from '../services/queueEngine';
import type { Token } from '../types/queue';

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS = ['Service', 'Details', 'Specialist', 'Token'];

export const TabletKioskPage: React.FC = () => {
  const { state, now, createToken } = useQueue();
  const [step, setStep] = useState<Step>(1);

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [generatedTokenId, setGeneratedTokenId] = useState<string | null>(null);

  const enabledServices = useMemo(
    () => state.services.filter((s) => s.enabled),
    [state.services]
  );

  const selectedServices = useMemo(
    () => enabledServices.filter((s) => selectedServiceIds.includes(s.id)),
    [enabledServices, selectedServiceIds]
  );

  const totalPrice = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.price, 0),
    [selectedServices]
  );

  const totalDuration = useMemo(
    () => selectedServices.reduce((sum, s) => sum + s.durationMinutes, 0),
    [selectedServices]
  );

  const employeeMetricsList = useMemo(
    () => state.employees.map((emp) => getEmployeeMetrics(state, emp, now)),
    [state, now]
  );

  const fastestMetrics = useMemo(() => {
    const eligible = employeeMetricsList.filter(
      (m) => m.employee.status !== 'UNAVAILABLE'
    );
    if (eligible.length === 0) return null;
    return [...eligible].sort(
      (a, b) =>
        a.estimatedWaitSecondsForNewCustomer - b.estimatedWaitSecondsForNewCustomer ||
        a.queueLength - b.queueLength
    )[0];
  }, [employeeMetricsList]);

  // Live token from shared state so confirmation screen updates automatically if queue moves
  const liveGeneratedToken: Token | null = useMemo(() => {
    if (!generatedTokenId) return null;
    return state.tokens.find((t) => t.id === generatedTokenId) ?? null;
  }, [generatedTokenId, state.tokens]);

  const liveTokenEstimate = useMemo(() => {
    if (!liveGeneratedToken) return null;
    return getTokenWaitEstimate(state, liveGeneratedToken, now);
  }, [liveGeneratedToken, state, now]);

  const toggleService = (id: string) => {
    if (state.config.allowMultipleServices) {
      setSelectedServiceIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else {
      setSelectedServiceIds([id]);
    }
  };

  const handleDetailsNext = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; phone?: string } = {};
    const trimmedName = customerName.trim();
    const digits = customerPhone.replace(/\D/g, '');

    if (trimmedName.length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (digits.length < 7 || digits.length > 15) {
      nextErrors.phone = 'Please enter a valid mobile number (7–15 digits).';
    }

    if (nextErrors.name || nextErrors.phone) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setStep(3);
  };

  const handleGenerateToken = () => {
    if (!selectedEmployeeId || selectedServiceIds.length === 0) return;
    const resolvedEmployeeId =
      selectedEmployeeId === 'ANY_FREE'
        ? fastestMetrics?.employee.id
        : selectedEmployeeId;
    if (!resolvedEmployeeId) return;
    const token = createToken({
      customerName,
      customerPhone,
      serviceIds: selectedServiceIds,
      employeeId: resolvedEmployeeId,
    });
    setGeneratedTokenId(token.id);
    setStep(4);
  };

  const handleResetFlow = () => {
    setSelectedServiceIds([]);
    setCustomerName('');
    setCustomerPhone('');
    setSelectedEmployeeId(null);
    setErrors({});
    setGeneratedTokenId(null);
    setStep(1);
  };

  return (
    <div className="tablet-shell">
      {/* Header */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '20px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h1 style={{ fontSize: '26px', fontWeight: 700, lineHeight: 1.15, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            {state.config.businessName}
          </h1>
          <p className="mut" style={{ fontSize: '14px', fontWeight: 500 }}>
            {state.config.businessTagline}
          </p>
        </div>

        {/* Step Indicator */}
        <div
          className="card"
          style={{
            padding: '6px 10px',
            borderRadius: '99px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          {STEP_LABELS.map((label, idx) => {
            const stepNum = (idx + 1) as Step;
            const isActive = step === stepNum;
            const isDone = step > stepNum;
            return (
              <div
                key={label}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '99px',
                  fontSize: '13px',
                  fontWeight: 600,
                  background: isActive ? 'var(--dark)' : 'transparent',
                  color: isActive ? 'var(--on)' : isDone ? 'var(--ink)' : 'var(--mut)',
                }}
              >
                <span>{isDone ? '✓' : stepNum}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <InstallPwaButton />
          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* SCREEN 1: SERVICE SELECTION */}
        {step === 1 && (
          <section className="page-in" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: 'clamp(26px, 3.6vw, 36px)', fontWeight: 700, marginBottom: '6px' }}>
                Welcome! Select Your Service
              </h2>
              <p className="mut" style={{ fontSize: '17px' }}>
                {state.config.allowMultipleServices
                  ? 'Tap one or more services to begin your visit.'
                  : 'Tap a service below to begin your visit.'}
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              {enabledServices.map((svc) => {
                const isSelected = selectedServiceIds.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleService(svc.id)}
                    className={`card ${isSelected ? 'card-selected' : ''}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      padding: '22px',
                      minHeight: '176px',
                      justifyContent: 'space-between',
                      position: 'relative',
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        width: '100%',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          width: '50px',
                          height: '50px',
                          borderRadius: '18px',
                          background: isSelected
                            ? 'var(--dark)'
                            : 'linear-gradient(135deg, var(--peach), var(--lilac))',
                          color: isSelected ? 'var(--on)' : 'var(--ink)',
                          display: 'grid',
                          placeItems: 'center',
                          border: '1px solid var(--edge)',
                        }}
                      >
                        <ServiceIcon name={svc.icon} size={24} />
                      </div>

                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '99px',
                          border: '1px solid var(--edge)',
                          background: isSelected ? 'var(--dark)' : 'var(--glass)',
                          color: isSelected ? 'var(--on)' : 'transparent',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Check size={16} strokeWidth={3} />
                      </div>
                    </div>

                    <div style={{ marginTop: '14px', width: '100%' }}>
                      <div style={{ fontSize: '21px', fontWeight: 700, marginBottom: '4px' }}>
                        {svc.name}
                      </div>
                      <div className="mut" style={{ fontSize: '14px', fontWeight: 500, marginBottom: '14px' }}>
                        {svc.description}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          paddingTop: '12px',
                          borderTop: '1px solid var(--edge)',
                        }}
                      >
                        <span style={{ fontSize: '16px', fontWeight: 700 }}>
                          {svc.price > 0 ? `${state.config.currency} ${svc.price}` : 'At Consultation'}
                        </span>
                        <span
                          className="mut"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '14px',
                            fontWeight: 600,
                          }}
                        >
                          <Clock size={15} />
                          {svc.durationMinutes} Minutes
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Summary Bar */}
            <div
              className="card card-peach"
              style={{
                marginTop: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
                padding: '18px 24px',
              }}
            >
              <div>
                <div className="mut" style={{ fontSize: '13px', fontWeight: 600, textTransform: 'uppercase' }}>
                  {selectedServices.length === 0
                    ? 'No service selected'
                    : `${selectedServices.length} service${selectedServices.length > 1 ? 's' : ''} selected • ~${totalDuration} Mins`}
                </div>
                <div style={{ fontSize: '24px', fontWeight: 700 }}>
                  {selectedServices.length === 0
                    ? 'Select a service to continue'
                    : totalPrice > 0
                    ? `Total: ${state.config.currency} ${totalPrice}`
                    : 'Price confirmed at consultation'}
                </div>
              </div>

              <button
                type="button"
                className="primary"
                disabled={selectedServices.length === 0}
                onClick={() => setStep(2)}
                style={{ padding: '16px 32px', fontSize: '18px', minWidth: '200px' }}
              >
                <span>Continue</span>
                <ArrowRight size={20} />
              </button>
            </div>
          </section>
        )}

        {/* SCREEN 2: CUSTOMER INFORMATION */}
        {step === 2 && (
          <section className="page-in" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <form
              onSubmit={handleDetailsNext}
              className="card"
              style={{ maxWidth: '640px', width: '100%', margin: '0 auto', padding: '32px' }}
            >
              <div style={{ marginBottom: '24px' }}>
                <h2 style={{ fontSize: '30px', fontWeight: 700, marginBottom: '6px' }}>
                  Your Details
                </h2>
                <p className="mut" style={{ fontSize: '16px' }}>
                  Enter your name and mobile number so we can call your token.
                </p>
              </div>

              <div style={{ display: 'grid', gap: '20px', marginBottom: '28px' }}>
                <div>
                  <label className="field-label" htmlFor="cust-name">
                    Full Name *
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    className={`glass-input ${errors.name ? 'input-error' : ''}`}
                    placeholder="e.g. Talha Ahmed"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    autoFocus
                  />
                  {errors.name && (
                    <p className="late" style={{ fontSize: '13px', fontWeight: 600, marginTop: '6px' }}>
                      {errors.name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="field-label" htmlFor="cust-phone">
                    Mobile Number *
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    inputMode="tel"
                    className={`glass-input ${errors.phone ? 'input-error' : ''}`}
                    placeholder="e.g. 0300 1234567"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                  />
                  {errors.phone && (
                    <p className="late" style={{ fontSize: '13px', fontWeight: 600, marginTop: '6px' }}>
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between' }}>
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setStep(1)}
                  style={{ padding: '15px 24px', fontSize: '17px' }}
                >
                  <ArrowLeft size={18} />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="primary"
                  style={{ padding: '15px 32px', fontSize: '17px', flex: 1, maxWidth: '280px' }}
                >
                  <span>Continue</span>
                  <ArrowRight size={18} />
                </button>
              </div>
            </form>
          </section>
        )}

        {/* SCREEN 3: SELECT PREFERRED EMPLOYEE */}
        {step === 3 && (
          <section className="page-in" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ marginBottom: '20px' }}>
              <h2 style={{ fontSize: 'clamp(26px, 3.6vw, 34px)', fontWeight: 700, marginBottom: '6px' }}>
                Select Your Preferred Specialist
              </h2>
              <p className="mut" style={{ fontSize: '16px' }}>
                You can choose any specialist—even if they are currently busy, we will reserve your spot in their queue.
              </p>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              {/* Whoever is Free (Fastest) Option */}
              <button
                type="button"
                disabled={!fastestMetrics}
                onClick={() => setSelectedEmployeeId('ANY_FREE')}
                className={`card ${selectedEmployeeId === 'ANY_FREE' ? 'card-selected' : ''}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  textAlign: 'left',
                  padding: '20px',
                  gap: '14px',
                  width: '100%',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '20px',
                        background: 'var(--dark)',
                        color: 'var(--on)',
                        border: '1px solid var(--edge)',
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Zap size={22} />
                    </div>
                    <div>
                      <div style={{ fontSize: '20px', fontWeight: 700 }}>Whoever is Free</div>
                      <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>
                        Next Available Chair
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <span className="status-badge">FAST</span>
                  <span className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>
                    Auto-assign
                  </span>
                </div>

                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: '18px',
                    background: 'var(--glass)',
                    border: '1px solid var(--edge)',
                    display: 'grid',
                    gap: '6px',
                    fontSize: '14px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="mut">Assigned To</span>
                    <strong>
                      {fastestMetrics
                        ? `${fastestMetrics.employee.name} (Chair ${fastestMetrics.employee.chairNumber})`
                        : '—'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="mut">Est. Wait</span>
                    <strong>
                      {!fastestMetrics
                        ? 'Unavailable'
                        : fastestMetrics.estimatedWaitMinutesForNewCustomer === 0
                        ? 'Available Now'
                        : `In ${formatWaitLabel(fastestMetrics.estimatedWaitMinutesForNewCustomer)}`}
                    </strong>
                  </div>
                </div>
              </button>

              {employeeMetricsList.map((m) => {
                const { employee, currentToken, queueLength, estimatedWaitMinutesForNewCustomer } = m;
                const isUnavailable = employee.status === 'UNAVAILABLE';
                const isSelected = selectedEmployeeId === employee.id;

                return (
                  <button
                    key={employee.id}
                    type="button"
                    disabled={isUnavailable}
                    onClick={() => setSelectedEmployeeId(employee.id)}
                    className={`card ${isSelected ? 'card-selected' : ''}`}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'stretch',
                      textAlign: 'left',
                      padding: '20px',
                      gap: '14px',
                      width: '100%',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '54px',
                            height: '54px',
                            borderRadius: '20px',
                            background: employee.avatarBg,
                            border: '1px solid var(--edge)',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: '18px',
                            fontWeight: 700,
                            color: '#17181c',
                            flexShrink: 0,
                          }}
                        >
                          {employee.avatarInitials}
                        </div>
                        <div>
                          <div style={{ fontSize: '20px', fontWeight: 700 }}>{employee.name}</div>
                          <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>
                            Chair {employee.chairNumber} • {employee.specialty}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <StatusBadge status={employee.status} />
                      <span
                        className="mut"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '13px', fontWeight: 600 }}
                      >
                        <Users size={14} />
                        {queueLength} waiting
                      </span>
                    </div>

                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '18px',
                        background: 'var(--glass)',
                        border: '1px solid var(--edge)',
                        display: 'grid',
                        gap: '6px',
                        fontSize: '14px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span className="mut">Now Serving</span>
                        <strong>{currentToken ? currentToken.displayCode : '—'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span className="mut">Est. Wait</span>
                        <strong
                          style={{
                            color: isUnavailable ? 'var(--red)' : 'var(--ink)',
                          }}
                        >
                          {estimatedWaitMinutesForNewCustomer === 0
                            ? 'Available Now'
                            : isUnavailable
                            ? 'Unavailable'
                            : `In ${formatWaitLabel(estimatedWaitMinutesForNewCustomer)}`}
                        </strong>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className="card"
              style={{
                marginTop: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '16px',
                padding: '16px 24px',
              }}
            >
              <button
                type="button"
                className="ghost"
                onClick={() => setStep(2)}
                style={{ padding: '15px 24px', fontSize: '17px' }}
              >
                <ArrowLeft size={18} />
                <span>Back</span>
              </button>

              <button
                type="button"
                className="primary"
                disabled={!selectedEmployeeId}
                onClick={handleGenerateToken}
                style={{ padding: '16px 32px', fontSize: '18px', minWidth: '220px' }}
              >
                <span>Generate Token</span>
                <Check size={20} />
              </button>
            </div>
          </section>
        )}

        {/* SCREEN 4: TOKEN CONFIRMATION */}
        {step === 4 && liveGeneratedToken && liveTokenEstimate && (
          <section className="page-in" style={{ flex: 1, display: 'grid', placeItems: 'center' }}>
            <div
              className="card card-peach"
              style={{
                maxWidth: '680px',
                width: '100%',
                padding: '32px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '99px',
                  background: 'color-mix(in srgb, var(--green) 20%, var(--glass-strong))',
                  border: '1px solid color-mix(in srgb, var(--green) 50%, var(--edge))',
                  color: 'var(--green)',
                  display: 'grid',
                  placeItems: 'center',
                  margin: '0 auto 14px',
                }}
              >
                <Check size={30} strokeWidth={2.5} />
              </div>

              <h2 style={{ fontSize: '26px', fontWeight: 700, marginBottom: '6px' }}>
                Your token has been successfully generated!
              </h2>
              <p className="mut" style={{ fontSize: '16px', marginBottom: '22px' }}>
                Please wait for your turn. Your status will update automatically.
              </p>

              <div
                className="card"
                style={{
                  background: 'var(--glass-strong)',
                  padding: '24px',
                  marginBottom: '22px',
                }}
              >
                <div className="mut" style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  Your Token Number
                </div>
                <div
                  style={{
                    fontSize: 'clamp(52px, 8vw, 72px)',
                    fontWeight: 700,
                    lineHeight: 1.05,
                    margin: '6px 0 18px',
                    letterSpacing: '-0.02em',
                  }}
                >
                  TOKEN {liveGeneratedToken.displayCode}
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: '12px',
                    textAlign: 'left',
                    paddingTop: '18px',
                    borderTop: '1px solid var(--edge)',
                  }}
                >
                  <div>
                    <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>Customer</div>
                    <div style={{ fontSize: '17px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <User size={15} />
                      {liveGeneratedToken.customerName}
                    </div>
                  </div>
                  <div>
                    <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>Service</div>
                    <div style={{ fontSize: '17px', fontWeight: 700 }}>
                      {liveGeneratedToken.serviceNames.join(' + ')}
                    </div>
                  </div>
                  <div>
                    <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>Professional</div>
                    <div style={{ fontSize: '17px', fontWeight: 700 }}>
                      {state.employees.find((e) => e.id === liveGeneratedToken.employeeId)?.name ?? 'Specialist'} (Chair {liveGeneratedToken.chairNumber})
                    </div>
                  </div>
                  <div>
                    <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>Queue Position</div>
                    <div style={{ fontSize: '17px', fontWeight: 700 }}>
                      {liveGeneratedToken.status === 'SERVING'
                        ? 'Now Serving!'
                        : liveGeneratedToken.status === 'COMPLETED'
                        ? 'Completed'
                        : `#${liveTokenEstimate.queuePosition} in queue`}
                    </div>
                  </div>
                  <div>
                    <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>Estimated Wait</div>
                    <div style={{ fontSize: '17px', fontWeight: 700, color: liveTokenEstimate.estimatedWaitMinutes === 0 ? 'var(--green)' : 'var(--ink)' }}>
                      {liveGeneratedToken.status === 'SERVING'
                        ? 'Your turn now'
                        : formatWaitLabel(liveTokenEstimate.estimatedWaitMinutes)}
                    </div>
                  </div>
                  <div>
                    <div className="mut" style={{ fontSize: '13px', fontWeight: 600 }}>Price</div>
                    <div style={{ fontSize: '17px', fontWeight: 700 }}>
                      {liveGeneratedToken.totalPrice > 0
                        ? `${state.config.currency} ${liveGeneratedToken.totalPrice}`
                        : 'At Consultation'}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="primary"
                onClick={handleResetFlow}
                style={{ padding: '16px 36px', fontSize: '18px', minWidth: '260px' }}
              >
                Back to Welcome
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Discreet Demo Links Footer */}
      <footer
        style={{
          marginTop: '20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          fontSize: '13px',
          flexWrap: 'wrap',
        }}
      >
        <span className="mut">
          Prototype Demo • All waiting times are estimates &amp; sync live across tabs.
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link
            to="/display"
            className="mut"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', textDecoration: 'none', fontWeight: 600 }}
          >
            <Monitor size={14} />
            LED Display
          </Link>
          <Link
            to="/demo"
            className="mut"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', textDecoration: 'none', fontWeight: 600 }}
          >
            <SlidersHorizontal size={14} />
            Staff Demo
          </Link>
        </div>
      </footer>
    </div>
  );
};
