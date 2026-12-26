export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export interface User {
  id: number;
  mobileNumber: string;
  verified: boolean;
  createdAt: string;
  verifiedAt: string | null;
  fullName: string | null;
  location: string | null;
  gender: Gender | null;
  dateOfBirth: string | null;
}

export interface OtpVerification {
  id: number;
  mobileNumber: string;
  otpCode: string;
  createdAt: number;
  expiresAt: number;
  expiresAtIso: string;
  verified: boolean;
  verifiedAt: string | null;
}

export interface Match {
  matchId: string;
  team1Name: string;
  team2Name: string;
  runs: number;
  overs: number;
  wickets: number;
  status: 'LIVE' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
}

export interface Player {
  id: number;
  name: string;
  mobileNumber: string | null;
  role: string;
  battingStyle: string | null;
  bowlingStyle: string | null;
  jerseyNumber: number;
  teamId: number;
}

export interface Team {
  id: number;
  teamName: string;
  captainName: string;
  logoUrl: string | null;
  players: Player[];
}

export interface PlayerResponse {
  id: number;
  name: string;
  mobileNumber: string | null;
  role: string;
  battingStyle: string | null;
  bowlingStyle: string | null;
  jerseyNumber: number;
}

export interface TeamResponse {
  id: number;
  name: string;
  captainName: string;
  logoUrl: string | null;
  players: PlayerResponse[];
}

export interface ProfileResponse {
  userId: number;
  fullName: string | null;
  location: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  age: number;
  verified: boolean;
  message: string | null;
}

export interface OtpResponse {
  userId: number;
  message: string;
  mobileNumber: string;
  verified: boolean;
  expiresAt: string;
  otp?: string;
}

export interface AuthResponse {
  userId: number;
  mobileNumber: string;
  message: string;
  token: string;
  refreshToken: string | null;
}

export interface APIResponse {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  validationErrors: Record<string, string> | null;
}
