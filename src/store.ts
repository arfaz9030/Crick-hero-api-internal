import type { Match, OtpVerification, Player, Team, User } from './types.js';

// In-memory store replacing H2 + Spring Data JPA repositories
class InMemoryStore {
  public readonly users = new Map<number, User>();
  public readonly otpVerifications: OtpVerification[] = [];
  public readonly matches = new Map<string, Match>();
  public readonly teams = new Map<number, Team>();
  public readonly players = new Map<number, Player>();

  private userIdSeq = 0;
  private otpIdSeq = 0;
  private matchCounter = 1000;
  private teamIdSeq = 0;
  private playerIdSeq = 0;

  nextUserId(): number {
    this.userIdSeq += 1;
    return this.userIdSeq;
  }

  nextOtpId(): number {
    this.otpIdSeq += 1;
    return this.otpIdSeq;
  }

  nextMatchId(): string {
    this.matchCounter += 1;
    return `M${this.matchCounter}`;
  }

  nextTeamId(): number {
    this.teamIdSeq += 1;
    return this.teamIdSeq;
  }

  nextPlayerId(): number {
    this.playerIdSeq += 1;
    return this.playerIdSeq;
  }

  findUserByMobileNumber(mobileNumber: string): User | undefined {
    for (const user of this.users.values()) {
      if (user.mobileNumber === mobileNumber) {
        return user;
      }
    }
    return undefined;
  }

  findLatestOtpByMobileNumber(mobileNumber: string): OtpVerification | undefined {
    let latest: OtpVerification | undefined;
    for (const record of this.otpVerifications) {
      if (record.mobileNumber === mobileNumber) {
        if (!latest || record.createdAt >= latest.createdAt) {
          latest = record;
        }
      }
    }
    return latest;
  }

  existsPlayerByTeamIdAndJerseyNumber(teamId: number, jerseyNumber: number): boolean {
    const team = this.teams.get(teamId);
    if (!team) {
      return false;
    }
    return team.players.some((player) => player.jerseyNumber === jerseyNumber);
  }
}

export const store = new InMemoryStore();
