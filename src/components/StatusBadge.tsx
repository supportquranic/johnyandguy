import React from 'react';
import type { EmployeeStatus } from '../types/queue';

const STATUS_META: Record<EmployeeStatus, { label: string; cls: string }> = {
  AVAILABLE: { label: 'AVAILABLE', cls: 'st-available' },
  BUSY: { label: 'BUSY', cls: 'st-busy' },
  ON_BREAK: { label: 'ON BREAK', cls: 'st-break' },
  UNAVAILABLE: { label: 'UNAVAILABLE', cls: 'st-unavailable' },
};

export const StatusBadge: React.FC<{ status: EmployeeStatus; size?: 'sm' | 'lg' }> = ({
  status,
  size = 'sm',
}) => {
  const meta = STATUS_META[status];
  return (
    <span
      className={`status-badge ${meta.cls}`}
      style={
        size === 'lg'
          ? { fontSize: '14px', padding: '6px 14px', letterSpacing: '0.06em' }
          : undefined
      }
    >
      <span className="status-dot" />
      {meta.label}
    </span>
  );
};
