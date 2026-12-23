import React from 'react';
import { Crown, Droplets, Flame, Scissors, Sparkles, Wind } from 'lucide-react';
import type { ServiceIconName } from '../types/queue';

export const ServiceIcon: React.FC<{ name: ServiceIconName; size?: number }> = ({
  name,
  size = 24,
}) => {
  switch (name) {
    case 'scissors':
      return <Scissors size={size} strokeWidth={2} />;
    case 'sparkles':
      return <Sparkles size={size} strokeWidth={2} />;
    case 'droplets':
      return <Droplets size={size} strokeWidth={2} />;
    case 'crown':
      return <Crown size={size} strokeWidth={2} />;
    case 'flame':
      return <Flame size={size} strokeWidth={2} />;
    case 'wind':
      return <Wind size={size} strokeWidth={2} />;
    default:
      return <Scissors size={size} strokeWidth={2} />;
  }
};
