export type KycStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
export type AdminRole = 'SUPER_ADMIN' | 'FINANCE_ADMIN' | 'KYC_REVIEWER' | 'SUPPORT_AGENT' | 'READONLY_ANALYST';
export type DepositStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'FAILED';
export type WithdrawalStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'PROCESSING' | 'PAID' | 'REJECTED' | 'FAILED';

export type BattleMode = '1v1' | '2v2' | '4v4';
export type BattleStatus = 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type BattleTeam = 'TEAM_A' | 'TEAM_B' | 'DRAW';
export type AssetType = 'STOCK' | 'CRYPTO';

export type LedgerEntryType =
  | 'DEPOSIT_CREDIT'
  | 'WITHDRAWAL_HOLD'
  | 'WITHDRAWAL_DEBIT'
  | 'WITHDRAWAL_RESTORE'
  | 'BATTLE_ENTRY_FEE'
  | 'BATTLE_WINNINGS_PAYOUT'
  | 'STRIPE_DEPOSIT'
  | 'STRIPE_WITHDRAWAL'
  | 'REFERRAL_CREDIT'
  | 'ADMIN_ADJUSTMENT'
  | 'GAME_REWARD_CREDIT';

export type LedgerCategory = 'AVAILABLE' | 'RESERVED' | 'PENDING' | 'EARNINGS';

export interface UserRow {
  id: number;
  uuid: string;
  username: string;
  mobile: string;
  email: string | null;
  name: string;
  avatar_url?: string | null;
  password_hash: string;
  pin_hash: string;
  referral_code: string;
  referred_by_id: number | null;
  kyc_status: KycStatus;
  account_status: AccountStatus;
  role: 'USER';
  failed_logins: number;
  is_2fa_enabled: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface UserBalanceRow {
  user_id: number;
  available_balance: number;
  reserved_balance: number;
  pending_deposit_balance: number;
  total_deposited: number;
  total_withdrawn: number;
  realized_earnings: number;
  referral_earnings: number;
  game_earnings: number;
  reward_points: number;
  total_points_earned: number;
  updated_at: Date | string;
}

export interface AdminUserRow {
  id: number;
  uuid: string;
  username: string;
  email: string;
  mobile: string | null;
  name: string;
  password_hash: string;
  role: AdminRole;
  is_active: boolean;
  mfa_enabled: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface BankAccountRow {
  id: number;
  uuid: string;
  user_id: number;
  account_holder_name: string;
  account_number: string;
  masked_account: string;
  ifsc_code: string;
  bank_name: string;
  is_verified: boolean;
  is_primary: boolean;
  is_active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface TradingBattleRow {
  id: number;
  uuid: string;
  room_code: string;
  title: string;
  mode: BattleMode;
  entry_fee: number;
  prize_pool: number;
  market_type: 'ALL' | 'STOCKS' | 'CRYPTO';
  duration_minutes: number;
  status: BattleStatus;
  created_by_user_id: number;
  winner_team: BattleTeam | null;
  winner_user_ids: number[] | string | null;
  win_reason?: 'REGULAR' | 'FORFEIT';
  started_at: Date | string | null;
  ends_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  creator_name?: string;
  participants_count?: number;
}

export interface BattleParticipantRow {
  id: number;
  battle_id: number;
  user_id: number;
  team: 'TEAM_A' | 'TEAM_B';
  slot_number: number;
  initial_capital: number;
  current_capital: number;
  profit_percentage: number;
  profit_amount: number;
  is_winner: boolean;
  winnings_amount: number;
  is_ready: boolean;
  ready_at?: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  user_name?: string;
  user_avatar?: string | null;
}

export interface BattlePortfolioItemRow {
  id: number;
  battle_id: number;
  participant_id: number;
  user_id: number;
  symbol: string;
  name: string;
  asset_type: AssetType;
  side: 'BUY' | 'SELL';
  buy_price: number;
  current_price: number;
  quantity: number;
  allocated_amount: number;
  profit_amount: number;
  profit_percentage: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface UserWatchlistRow {
  id: number;
  user_id: number;
  symbol: string;
  name: string;
  asset_type: AssetType;
  created_at: Date | string;
}

export interface FriendshipRow {
  id: number;
  user_id: number;
  friend_id: number;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'BLOCKED';
  created_at: Date | string;
  updated_at: Date | string;
  friend_name?: string;
  friend_mobile?: string;
  friend_avatar?: string | null;
}

export interface ChatMessageRow {
  id: number;
  uuid: string;
  conversation_type: 'DIRECT' | 'BATTLE_ROOM';
  room_id: string;
  sender_id: number;
  recipient_id: number | null;
  message: string;
  is_read: boolean;
  created_at: Date | string;
  sender_name?: string;
  sender_avatar?: string | null;
}

export interface StripeTransactionRow {
  id: number;
  uuid: string;
  user_id: number;
  stripe_session_id: string;
  payment_intent_id: string | null;
  amount: number;
  currency: string;
  type: 'DEPOSIT' | 'WITHDRAWAL';
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'EXPIRED';
  metadata_json: any;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface DepositRequestRow {
  id: number;
  uuid: string;
  request_number: string;
  user_id: number;
  amount: number;
  payment_method: string;
  upi_transaction_id: string;
  screenshot_path: string | null;
  status: DepositStatus;
  reviewed_by_admin_id: number | null;
  rejection_reason: string | null;
  reviewed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  user_name?: string;
  user_mobile?: string;
  reviewer_name?: string;
}

export interface WithdrawalRequestRow {
  id: number;
  uuid: string;
  request_number: string;
  user_id: number;
  bank_account_id: number;
  requested_amount: number;
  fee_amount: number;
  payable_amount: number;
  payout_reference: string | null;
  status: WithdrawalStatus;
  reviewed_by_admin_id: number | null;
  rejection_reason: string | null;
  reviewed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  user_name?: string;
  user_mobile?: string;
  masked_account?: string;
  bank_name?: string;
  ifsc_code?: string;
  reviewer_name?: string;
}

export interface FinancialLedgerRow {
  id: number;
  uuid: string;
  transaction_number: string;
  user_id: number;
  entry_type: LedgerEntryType;
  category: LedgerCategory;
  amount: number;
  balance_after: number;
  reference_id: number | null;
  reference_type: string | null;
  description: string;
  created_at: Date | string;
  user_name?: string;
}

export interface ReferralRewardRow {
  id: number;
  uuid: string;
  referrer_id: number;
  referee_id: number;
  campaign_id: number | null;
  reward_amount: number;
  status: 'PENDING' | 'CREDITED' | 'CANCELLED';
  credited_at: Date | string | null;
  created_at: Date | string;
  referee_name?: string;
  referee_mobile?: string;
  referee_kyc?: KycStatus;
}

export interface KycVerificationRow {
  id: number;
  uuid: string;
  user_id: number;
  full_name: string;
  dob: string | null;
  address: string | null;
  doc_type: 'PASSPORT' | 'NATIONAL_ID' | 'DRIVING_LICENSE' | 'OTHER';
  doc_number: string;
  front_image_url: string | null;
  back_image_url: string | null;
  status: KycStatus;
  rejection_reason: string | null;
  reviewed_by_admin_id: number | null;
  reviewed_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
  user_mobile?: string;
  reviewer_name?: string;
}

export interface SupportTicketRow {
  id: number;
  uuid: string;
  ticket_number: string;
  user_id: number;
  category: 'GENERAL' | 'DEPOSIT' | 'WITHDRAWAL' | 'TRADING' | 'KYC' | 'SECURITY';
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'AWAITING_USER' | 'RESOLVED' | 'CLOSED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  attachment_url: string | null;
  created_at: Date | string;
  updated_at: Date | string;
  user_name?: string;
  user_mobile?: string;
}

export interface TicketReplyRow {
  id: number;
  ticket_id: number;
  sender_type: 'USER' | 'ADMIN';
  sender_id: number;
  sender_name: string;
  message: string;
  created_at: Date | string;
}

export interface NotificationRow {
  id: number;
  uuid: string;
  user_id: number | null;
  admin_id: number | null;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER';
  is_read: boolean;
  link: string | null;
  created_at: Date | string;
}

export interface ApplicationSettingRow {
  id: number;
  setting_key: string;
  setting_value: string;
  category: string;
  description: string | null;
  is_public: boolean;
  updated_at: Date | string;
}

export interface AdminAuditLogRow {
  id: number;
  admin_id: number | null;
  admin_name: string;
  action: string;
  target_entity: string;
  target_id: string | null;
  details_json: any;
  ip_address: string | null;
  created_at: Date | string;
}

export interface UserGameLogRow {
  id: number;
  uuid: string;
  user_id: number;
  game_id: string;
  game_name: string;
  level_number: number;
  play_date: string;
  reward_amount: number;
  points_awarded: number;
  active_investment: number;
  multiplier: number;
  status: 'COMPLETED' | 'FAILED';
  metadata_json: any;
  created_at: Date | string;
  user_name?: string;
  user_mobile?: string;
}

// ==========================================
// CRICKET AUCTION ARENA TYPES
// ==========================================
export type CricketPlayerRole = 'BATSMAN' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKET_KEEPER';
export type CricketTournamentStatus = 'WAITING' | 'AUCTION' | 'SQUAD_SELECTION' | 'STRATEGY_LOCKED' | 'LIVE_MATCH' | 'COMPLETED' | 'CANCELLED';
export type CricketAuctionLotStatus = 'PENDING' | 'ACTIVE' | 'SOLD' | 'UNSOLD';
export type CricketPitchType = 'BALANCED' | 'BATTING_PARADISE' | 'BOWLING_GREEN' | 'SPIN_FRIENDLY';
export type CricketMatchStatus = 'SCHEDULED' | 'INNINGS_1' | 'INNINGS_BREAK' | 'INNINGS_2' | 'COMPLETED' | 'TIED';
export type CricketExtraType = 'NONE' | 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE';

export interface CricketPlayerRow {
  id: number;
  uuid: string;
  name: string;
  short_name: string;
  country: string;
  role: CricketPlayerRole;
  batting_style: string;
  bowling_style: string;
  base_price_credits: number;
  batting_skill: number;
  bowling_skill: number;
  fielding_skill: number;
  avatar_url: string | null;
  is_active: boolean;
  created_at: Date | string;
  updated_at: Date | string;
  form?: CricketPlayerFormSnapshotRow;
}

export interface CricketPlayerFormSnapshotRow {
  id: number;
  player_id: number;
  matches_last_5: number;
  runs_last_5: number;
  balls_last_5: number;
  batting_average: number;
  batting_strike_rate: number;
  wickets_last_5: number;
  overs_last_5: number;
  bowling_economy: number;
  recent_form_rating: number;
  verified_playing_status: string;
  data_source: string;
  last_updated_at: Date | string;
}

export interface CricketTournamentRow {
  id: number;
  uuid: string;
  room_code: string;
  title: string;
  format: string;
  overs_per_innings: number;
  max_participants: number;
  squad_size_max: number;
  playing_xi_size: number;
  virtual_purse_credits: number;
  bid_timer_seconds: number;
  entry_fee_inr: number;
  is_free_to_play: boolean;
  status: CricketTournamentStatus;
  current_lot_id: number | null;
  created_by_user_id: number;
  winner_participant_id: number | null;
  rules_json: any;
  created_at: Date | string;
  updated_at: Date | string;
  creator_name?: string;
  participant_count?: number;
  is_participant?: boolean;
}

export interface CricketParticipantRow {
  id: number;
  tournament_id: number;
  user_id: number;
  team_name: string;
  purse_remaining: number;
  is_ready: boolean;
  strategy_submitted: boolean;
  final_rank: number | null;
  created_at: Date | string;
  updated_at: Date | string;
  user_name?: string;
  user_avatar?: string | null;
}

export interface CricketAuctionLotRow {
  id: number;
  tournament_id: number;
  player_id: number;
  lot_number: number;
  base_price_credits: number;
  current_bid_credits: number;
  current_bidder_participant_id: number | null;
  bid_count: number;
  status: CricketAuctionLotStatus;
  timer_seconds_remaining: number;
  started_at: Date | string | null;
  ends_at: Date | string | null;
  created_at: Date | string;
  player?: CricketPlayerRow;
  current_bidder_name?: string;
  current_bidder_team?: string;
}

export interface CricketAuctionBidRow {
  id: number;
  lot_id: number;
  tournament_id: number;
  participant_id: number;
  user_id: number;
  bid_amount_credits: number;
  created_at: Date | string;
  bidder_name?: string;
  team_name?: string;
}

export interface CricketSquadRow {
  id: number;
  tournament_id: number;
  participant_id: number;
  player_id: number;
  purchase_price_credits: number;
  acquired_at: Date | string;
  player?: CricketPlayerRow;
}

export interface CricketLineupRow {
  id: number;
  tournament_id: number;
  participant_id: number;
  player_id: number;
  batting_order_pos: number;
  is_captain: boolean;
  is_vice_captain: boolean;
  is_wicketkeeper: boolean;
  role_label: string;
  player?: CricketPlayerRow;
}

export interface CricketBowlingPlanRow {
  id: number;
  tournament_id: number;
  participant_id: number;
  over_number: number;
  bowler_player_id: number;
  bowler?: CricketPlayerRow;
}

export interface CricketMatchRow {
  id: number;
  tournament_id: number;
  match_number: number;
  home_participant_id: number;
  away_participant_id: number;
  toss_winner_id: number | null;
  toss_decision: 'BAT' | 'BOWL' | null;
  pitch_type: CricketPitchType;
  status: CricketMatchStatus;
  current_innings: number;
  current_over: number;
  current_ball: number;
  target_runs: number | null;
  winner_participant_id: number | null;
  win_margin: string | null;
  simulation_version: string;
  simulation_seed: number;
  created_at: Date | string;
  completed_at: Date | string | null;
  home_team_name?: string;
  away_team_name?: string;
}

export interface CricketMatchInningsRow {
  id: number;
  match_id: number;
  innings_number: number;
  batting_participant_id: number;
  bowling_participant_id: number;
  total_runs: number;
  total_wickets: number;
  total_legal_balls: number;
  total_overs: number;
  extras_wides: number;
  extras_noballs: number;
  extras_byes: number;
  extras_legbyes: number;
  is_completed: boolean;
  batting_team_name?: string;
  bowling_team_name?: string;
}

export interface CricketMatchDeliveryRow {
  id: number;
  match_id: number;
  innings_id: number;
  over_number: number;
  ball_in_over: number;
  legal_ball_number: number;
  bowler_player_id: number;
  striker_player_id: number;
  non_striker_player_id: number;
  runs_batter: number;
  runs_extras: number;
  extra_type: CricketExtraType;
  is_wicket: boolean;
  dismissal_type: string | null;
  dismissed_player_id: number | null;
  commentary: string;
  score_after: number;
  wickets_after: number;
  created_at: Date | string;
  bowler_name?: string;
  striker_name?: string;
  non_striker_name?: string;
  dismissed_name?: string;
}

export interface CricketMatchPlayerStatRow {
  id: number;
  match_id: number;
  innings_id: number;
  player_id: number;
  participant_id: number;
  runs_scored: number;
  balls_faced: number;
  fours: number;
  sixes: number;
  strike_rate: number;
  is_out: boolean;
  dismissal_desc: string | null;
  overs_bowled: number;
  maidens: number;
  runs_conceded: number;
  wickets_taken: number;
  economy_rate: number;
  catches: number;
  player_name?: string;
  player_role?: CricketPlayerRole;
}

export interface CricketTournamentStandingRow {
  id: number;
  tournament_id: number;
  participant_id: number;
  matches_played: number;
  matches_won: number;
  matches_lost: number;
  matches_tied: number;
  points: number;
  net_run_rate: number;
  virtual_trophy: string | null;
  rank: number;
  updated_at: Date | string;
  team_name?: string;
  user_name?: string;
}

export interface CricketGameAuditLogRow {
  id: number;
  tournament_id: number | null;
  action: string;
  performed_by_user_id: number | null;
  performed_by_role: string;
  reason: string | null;
  details_json: any;
  created_at: Date | string;
}


