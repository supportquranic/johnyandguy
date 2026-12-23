import type { AppConfig, Employee, QueueState, Service, Token } from '../types/queue';

export const DEFAULT_CONFIG: AppConfig = {
  businessName: 'JOHNYANDGUY',
  businessTagline: 'Bahria Town, Lahore • Hair, Grooming & Styling',
  currency: 'Rs.',
  allowMultipleServices: true,
  defaultBreakMinutes: 10,
};

// Services sourced from https://johnnyandguy.pk/services
// Note: johnnyandguy.pk confirms prices at consultation (price: 0 displays "At Consultation").
export const DEMO_SERVICES: Service[] = [
  {
    id: 'svc-signature-cut',
    name: 'Signature Haircut',
    category: 'Cuts',
    price: 0,
    durationMinutes: 30,
    icon: 'scissors',
    description: 'Consultation, precision cut, wash and finish, shaped to your face and routine.',
    enabled: true,
  },
  {
    id: 'svc-mens-fade',
    name: "Men's Cut & Fade",
    category: 'Men',
    price: 0,
    durationMinutes: 25,
    icon: 'scissors',
    description: 'Skin fades, tapers and classic cuts, finished properly.',
    enabled: true,
  },
  {
    id: 'svc-beard-lineup',
    name: 'Beard Shape & Line-Up',
    category: 'Men',
    price: 0,
    durationMinutes: 15,
    icon: 'sparkles',
    description: 'Shape, line-up and care for a sharp beard.',
    enabled: true,
  },
  {
    id: 'svc-wash-scalp',
    name: 'Wash & Scalp Care',
    category: 'Treatments',
    price: 0,
    durationMinutes: 15,
    icon: 'droplets',
    description: 'A slow wash and scalp massage at our basins.',
    enabled: true,
  },
  {
    id: 'svc-blowdry',
    name: 'Blow-Dry',
    category: 'Styling',
    price: 0,
    durationMinutes: 25,
    icon: 'wind',
    description: 'Volume and polish that lasts for days.',
    enabled: true,
  },
  {
    id: 'svc-full-colour',
    name: 'Full Colour',
    category: 'Colour',
    price: 0,
    durationMinutes: 60,
    icon: 'crown',
    description: 'Root to tip, with tone matched to your skin and style.',
    enabled: true,
  },
  {
    id: 'svc-keratin',
    name: 'Keratin Smoothing',
    category: 'Treatments',
    price: 0,
    durationMinutes: 90,
    icon: 'flame',
    description: 'Less frizz, more shine, easier mornings.',
    enabled: true,
  },
  {
    id: 'svc-facial',
    name: 'Facials',
    category: 'Skin & Nails',
    price: 0,
    durationMinutes: 40,
    icon: 'sparkles',
    description: 'Cleansing and skin prep that leaves skin fresh and ready.',
    enabled: true,
  },
];

export const DEMO_EMPLOYEES: Employee[] = [
  {
    id: 'emp-john',
    name: 'John',
    specialty: 'Hair Technician',
    chairNumber: '01',
    status: 'AVAILABLE',
    avatarBg: 'linear-gradient(135deg, #c9d0f5, #ffcdb8)',
    avatarInitials: 'JO',
    currentTokenId: null,
    breakEndsAt: null,
  },
  {
    id: 'emp-senior',
    name: 'Senior Stylist',
    specialty: 'Cuts & Colour',
    chairNumber: '02',
    status: 'BUSY',
    avatarBg: 'linear-gradient(135deg, #ffcdb8, #fdf0dc)',
    avatarInitials: 'SS',
    currentTokenId: 'tok-demo-21',
    breakEndsAt: null,
  },
  {
    id: 'emp-top',
    name: 'Top Stylist',
    specialty: 'Men’s Cut & Fade',
    chairNumber: '03',
    status: 'BUSY',
    avatarBg: 'linear-gradient(135deg, #fdf0dc, #c9d0f5)',
    avatarInitials: 'TS',
    currentTokenId: 'tok-demo-22',
    breakEndsAt: null,
  },
  {
    id: 'emp-specialist',
    name: 'Skin & Care',
    specialty: 'Facials & Scalp Care',
    chairNumber: '04',
    status: 'ON_BREAK',
    avatarBg: 'linear-gradient(135deg, #c9d0f5, #e8f0f8)',
    avatarInitials: 'SC',
    currentTokenId: null,
    breakEndsAt: null,
  },
];

export function getTodayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatTokenCode(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

export function createInitialDemoState(now = Date.now()): QueueState {
  const employees: Employee[] = DEMO_EMPLOYEES.map((e) => ({
    ...e,
    breakEndsAt: e.status === 'ON_BREAK' ? now + 8 * 60 * 1000 : null,
  }));

  const tokens: Token[] = [
    {
      id: 'tok-demo-19',
      tokenNumber: 19,
      displayCode: '#019',
      customerName: 'Usman',
      customerPhone: '03001112233',
      serviceIds: ['svc-signature-cut'],
      serviceNames: ['Signature Haircut'],
      totalPrice: 0,
      totalDurationMinutes: 30,
      employeeId: 'emp-john',
      chairNumber: '01',
      status: 'COMPLETED',
      createdAt: now - 55 * 60 * 1000,
      startedAt: now - 45 * 60 * 1000,
      completedAt: now - 25 * 60 * 1000,
    },
    {
      id: 'tok-demo-20',
      tokenNumber: 20,
      displayCode: '#020',
      customerName: 'Saad',
      customerPhone: '03214445566',
      serviceIds: ['svc-beard-lineup'],
      serviceNames: ['Beard Shape & Line-Up'],
      totalPrice: 0,
      totalDurationMinutes: 15,
      employeeId: 'emp-top',
      chairNumber: '03',
      status: 'COMPLETED',
      createdAt: now - 40 * 60 * 1000,
      startedAt: now - 32 * 60 * 1000,
      completedAt: now - 17 * 60 * 1000,
    },
    {
      id: 'tok-demo-21',
      tokenNumber: 21,
      displayCode: '#021',
      customerName: 'Hassan',
      customerPhone: '03337778899',
      serviceIds: ['svc-mens-fade'],
      serviceNames: ["Men's Cut & Fade"],
      totalPrice: 0,
      totalDurationMinutes: 25,
      employeeId: 'emp-senior',
      chairNumber: '02',
      status: 'SERVING',
      createdAt: now - 22 * 60 * 1000,
      startedAt: now - 12 * 60 * 1000,
      completedAt: null,
    },
    {
      id: 'tok-demo-22',
      tokenNumber: 22,
      displayCode: '#022',
      customerName: 'Omer',
      customerPhone: '03459990011',
      serviceIds: ['svc-mens-fade', 'svc-beard-lineup'],
      serviceNames: ["Men's Cut & Fade", 'Beard Shape & Line-Up'],
      totalPrice: 0,
      totalDurationMinutes: 40,
      employeeId: 'emp-top',
      chairNumber: '03',
      status: 'SERVING',
      createdAt: now - 20 * 60 * 1000,
      startedAt: now - 15 * 60 * 1000,
      completedAt: null,
    },
    {
      id: 'tok-demo-23',
      tokenNumber: 23,
      displayCode: '#023',
      customerName: 'Hamza',
      customerPhone: '03125556677',
      serviceIds: ['svc-beard-lineup'],
      serviceNames: ['Beard Shape & Line-Up'],
      totalPrice: 0,
      totalDurationMinutes: 15,
      employeeId: 'emp-senior',
      chairNumber: '02',
      status: 'WAITING',
      createdAt: now - 8 * 60 * 1000,
      startedAt: null,
      completedAt: null,
    },
  ];

  return {
    dateKey: getTodayKey(now),
    lastTokenNumber: 23,
    config: { ...DEFAULT_CONFIG },
    services: DEMO_SERVICES.map((s) => ({ ...s })),
    employees,
    tokens,
    lastEvent: null,
  };
}
