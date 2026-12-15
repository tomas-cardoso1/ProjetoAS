export type MachineState = 'online' | 'alerta' | 'offline';

// Cores da SRS (CT-04.1): verde = Online, amarelo = Alerta, cinzento = Offline.
export const STATE_COLORS: Record<MachineState, string> = {
  online: '#2e9d44',
  alerta: '#f2c200',
  offline: '#8a8f98',
};

export const STATE_LABELS: Record<MachineState, string> = {
  online: 'Online',
  alerta: 'Com alerta',
  offline: 'Offline',
};
