export type UserRole =
  | 'Jefe de taller'
  | 'Asesor de servicio'
  | 'Mecánico'
  | 'Administrador';

export interface LocalUser {
  id: string;
  fullName: string;
  username: string;
  role: UserRole;
  workshopName?: string;
  initials: string;
  pinHash: string;
  createdAt: string;
}
