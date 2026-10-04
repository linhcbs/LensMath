import type { Request } from 'express';
import { UserRole } from '@lensmath/db';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  username?: string;
  iat?: number;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  sub?: string;
  email?: string;
  role?: UserRole;
  username?: string;
  displayName?: string;
}

export interface AuthenticatedRequest extends Partial<Request> {
  user: AuthenticatedUser;
}

export interface OptionalAuthenticatedRequest extends Partial<Request> {
  user?: Partial<AuthenticatedUser>;
}

export interface GoogleUser {
  email: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  picture?: string;
  accessToken?: string;
}

export interface GoogleAuthRequest extends Partial<Request> {
  user: GoogleUser;
}
