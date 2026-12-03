import { CricketPlayerFormSnapshotRow } from '../../../types/db.types.js';

export interface PlayerFormResult {
  playerId: number;
  playerName: string;
  matchesLast5: number;
  runsLast5: number;
  ballsLast5: number;
  battingAverage: number;
  battingStrikeRate: number;
  wicketsLast5: number;
  oversLast5: number;
  bowlingEconomy: number;
  recentFormRating: number;
  verifiedPlayingStatus: string;
  dataSource: 'CRICBUZZ_API' | 'CRICBUZZ_ADAPTER' | 'LICENSED_FEED' | 'DEMO_DATASET';
  lastUpdatedAt: Date;
}

export interface ICricketDataProvider {
  readonly providerName: string;
  getPlayerForm(playerId: number, playerName?: string, role?: string): Promise<PlayerFormResult>;
  refreshPlayerForm(playerId: number): Promise<CricketPlayerFormSnapshotRow | null>;
  calculateFormRating(stats: {
    role: string;
    runs: number;
    balls: number;
    wickets: number;
    overs: number;
    economy: number;
    strikeRate: number;
  }): number;
}
