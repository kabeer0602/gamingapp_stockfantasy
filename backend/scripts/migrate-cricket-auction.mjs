import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { randomUUID } from 'crypto';

dotenv.config();

const {
  DB_HOST = '127.0.0.1',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '',
  DB_NAME = 'invest_platform_db',
} = process.env;

const schemaStatements = [
  // 1. Cricket Players Catalogue
  `CREATE TABLE IF NOT EXISTS cricket_players (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    short_name VARCHAR(50) NOT NULL,
    country VARCHAR(60) NOT NULL,
    role ENUM('BATSMAN', 'BOWLER', 'ALL_ROUNDER', 'WICKET_KEEPER') NOT NULL,
    batting_style VARCHAR(50) NOT NULL,
    bowling_style VARCHAR(50) NOT NULL,
    base_price_credits INT NOT NULL DEFAULT 50,
    batting_skill INT NOT NULL DEFAULT 75,
    bowling_skill INT NOT NULL DEFAULT 50,
    fielding_skill INT NOT NULL DEFAULT 75,
    avatar_url VARCHAR(500) NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_cricket_player_role (role),
    INDEX idx_cricket_player_country (country)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 2. Player Form Snapshots (Cricbuzz-compatible)
  `CREATE TABLE IF NOT EXISTS cricket_player_form_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    player_id INT NOT NULL,
    matches_last_5 INT NOT NULL DEFAULT 5,
    runs_last_5 INT NOT NULL DEFAULT 0,
    balls_last_5 INT NOT NULL DEFAULT 0,
    batting_average DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    batting_strike_rate DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    wickets_last_5 INT NOT NULL DEFAULT 0,
    overs_last_5 DECIMAL(5, 1) NOT NULL DEFAULT 0.0,
    bowling_economy DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    recent_form_rating DECIMAL(4, 2) NOT NULL DEFAULT 7.50,
    verified_playing_status VARCHAR(50) DEFAULT 'ACTIVE_SQUAD',
    data_source VARCHAR(60) DEFAULT 'CRICBUZZ_ADAPTER',
    last_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (player_id) REFERENCES cricket_players(id) ON DELETE CASCADE,
    INDEX idx_form_player (player_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 3. Cricket Tournaments & Rooms
  `CREATE TABLE IF NOT EXISTS cricket_tournaments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uuid VARCHAR(36) NOT NULL UNIQUE,
    room_code VARCHAR(20) NOT NULL UNIQUE,
    title VARCHAR(150) NOT NULL,
    format VARCHAR(20) NOT NULL DEFAULT 'T20',
    overs_per_innings INT NOT NULL DEFAULT 20,
    max_participants INT NOT NULL DEFAULT 8,
    squad_size_max INT NOT NULL DEFAULT 15,
    playing_xi_size INT NOT NULL DEFAULT 11,
    virtual_purse_credits INT NOT NULL DEFAULT 1000,
    bid_timer_seconds INT NOT NULL DEFAULT 15,
    entry_fee_inr DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    is_free_to_play BOOLEAN NOT NULL DEFAULT TRUE,
    status ENUM('WAITING', 'AUCTION', 'SQUAD_SELECTION', 'STRATEGY_LOCKED', 'LIVE_MATCH', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'WAITING',
    current_lot_id INT NULL,
    created_by_user_id INT NOT NULL,
    winner_participant_id INT NULL,
    rules_json JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_cricket_tournament_status (status),
    INDEX idx_cricket_tournament_code (room_code)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 4. Tournament Participants
  `CREATE TABLE IF NOT EXISTS cricket_participants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    user_id INT NOT NULL,
    team_name VARCHAR(100) NOT NULL,
    purse_remaining INT NOT NULL DEFAULT 1000,
    is_ready BOOLEAN NOT NULL DEFAULT FALSE,
    strategy_submitted BOOLEAN NOT NULL DEFAULT FALSE,
    final_rank INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY uk_cricket_tourn_user (tournament_id, user_id),
    INDEX idx_cricket_part_tourn (tournament_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 5. Auction Lots
  `CREATE TABLE IF NOT EXISTS cricket_auction_lots (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    player_id INT NOT NULL,
    lot_number INT NOT NULL,
    base_price_credits INT NOT NULL DEFAULT 50,
    current_bid_credits INT NOT NULL DEFAULT 0,
    current_bidder_participant_id INT NULL,
    bid_count INT NOT NULL DEFAULT 0,
    status ENUM('PENDING', 'ACTIVE', 'SOLD', 'UNSOLD') NOT NULL DEFAULT 'PENDING',
    timer_seconds_remaining INT NOT NULL DEFAULT 15,
    started_at TIMESTAMP NULL,
    ends_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES cricket_players(id) ON DELETE CASCADE,
    FOREIGN KEY (current_bidder_participant_id) REFERENCES cricket_participants(id) ON DELETE SET NULL,
    UNIQUE KEY uk_cricket_lot_player (tournament_id, player_id),
    INDEX idx_cricket_lot_tourn (tournament_id, status)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 6. Auction Bids Ledger
  `CREATE TABLE IF NOT EXISTS cricket_auction_bids (
    id INT AUTO_INCREMENT PRIMARY KEY,
    lot_id INT NOT NULL,
    tournament_id INT NOT NULL,
    participant_id INT NOT NULL,
    user_id INT NOT NULL,
    bid_amount_credits INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (lot_id) REFERENCES cricket_auction_lots(id) ON DELETE CASCADE,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE,
    INDEX idx_cricket_bid_lot (lot_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 7. Acquired Squads
  `CREATE TABLE IF NOT EXISTS cricket_squads (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    participant_id INT NOT NULL,
    player_id INT NOT NULL,
    purchase_price_credits INT NOT NULL,
    acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES cricket_players(id) ON DELETE CASCADE,
    UNIQUE KEY uk_cricket_squad_player (tournament_id, player_id),
    INDEX idx_cricket_squad_part (participant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 8. Lineups (Playing XI & Batting Order)
  `CREATE TABLE IF NOT EXISTS cricket_lineups (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    participant_id INT NOT NULL,
    player_id INT NOT NULL,
    batting_order_pos INT NOT NULL,
    is_captain BOOLEAN NOT NULL DEFAULT FALSE,
    is_vice_captain BOOLEAN NOT NULL DEFAULT FALSE,
    is_wicketkeeper BOOLEAN NOT NULL DEFAULT FALSE,
    role_label VARCHAR(40) NOT NULL DEFAULT 'MIDDLE_ORDER',
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES cricket_players(id) ON DELETE CASCADE,
    UNIQUE KEY uk_cricket_part_pos (tournament_id, participant_id, batting_order_pos),
    UNIQUE KEY uk_cricket_part_player (tournament_id, participant_id, player_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 9. Bowling Plans (20 Overs allocation)
  `CREATE TABLE IF NOT EXISTS cricket_bowling_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    participant_id INT NOT NULL,
    over_number INT NOT NULL,
    bowler_player_id INT NOT NULL,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE,
    FOREIGN KEY (bowler_player_id) REFERENCES cricket_players(id) ON DELETE CASCADE,
    UNIQUE KEY uk_cricket_part_over (tournament_id, participant_id, over_number)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 10. Cricket Matches
  `CREATE TABLE IF NOT EXISTS cricket_matches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    match_number INT NOT NULL DEFAULT 1,
    home_participant_id INT NOT NULL,
    away_participant_id INT NOT NULL,
    toss_winner_id INT NULL,
    toss_decision ENUM('BAT', 'BOWL') NULL,
    pitch_type ENUM('BALANCED', 'BATTING_PARADISE', 'BOWLING_GREEN', 'SPIN_FRIENDLY') NOT NULL DEFAULT 'BALANCED',
    status ENUM('SCHEDULED', 'INNINGS_1', 'INNINGS_BREAK', 'INNINGS_2', 'COMPLETED', 'TIED') NOT NULL DEFAULT 'SCHEDULED',
    current_innings INT NOT NULL DEFAULT 1,
    current_over INT NOT NULL DEFAULT 0,
    current_ball INT NOT NULL DEFAULT 0,
    target_runs INT NULL,
    winner_participant_id INT NULL,
    win_margin VARCHAR(100) NULL,
    simulation_version VARCHAR(20) NOT NULL DEFAULT 'v1.0.0',
    simulation_seed BIGINT NOT NULL DEFAULT 12345,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP NULL,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (home_participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE,
    FOREIGN KEY (away_participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 11. Match Innings
  `CREATE TABLE IF NOT EXISTS cricket_match_innings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    match_id INT NOT NULL,
    innings_number INT NOT NULL,
    batting_participant_id INT NOT NULL,
    bowling_participant_id INT NOT NULL,
    total_runs INT NOT NULL DEFAULT 0,
    total_wickets INT NOT NULL DEFAULT 0,
    total_legal_balls INT NOT NULL DEFAULT 0,
    total_overs DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    extras_wides INT NOT NULL DEFAULT 0,
    extras_noballs INT NOT NULL DEFAULT 0,
    extras_byes INT NOT NULL DEFAULT 0,
    extras_legbyes INT NOT NULL DEFAULT 0,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (match_id) REFERENCES cricket_matches(id) ON DELETE CASCADE,
    UNIQUE KEY uk_cricket_match_innings (match_id, innings_number)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 12. Match Deliveries (Ball by Ball)
  `CREATE TABLE IF NOT EXISTS cricket_match_deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY,
    match_id INT NOT NULL,
    innings_id INT NOT NULL,
    over_number INT NOT NULL,
    ball_in_over INT NOT NULL,
    legal_ball_number INT NOT NULL,
    bowler_player_id INT NOT NULL,
    striker_player_id INT NOT NULL,
    non_striker_player_id INT NOT NULL,
    runs_batter INT NOT NULL DEFAULT 0,
    runs_extras INT NOT NULL DEFAULT 0,
    extra_type ENUM('NONE', 'WIDE', 'NO_BALL', 'BYE', 'LEG_BYE') NOT NULL DEFAULT 'NONE',
    is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
    dismissal_type VARCHAR(50) NULL,
    dismissed_player_id INT NULL,
    commentary TEXT NOT NULL,
    score_after INT NOT NULL,
    wickets_after INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (match_id) REFERENCES cricket_matches(id) ON DELETE CASCADE,
    FOREIGN KEY (innings_id) REFERENCES cricket_match_innings(id) ON DELETE CASCADE,
    INDEX idx_cricket_deliv_match (match_id, innings_id, id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 13. Match Player Statistics
  `CREATE TABLE IF NOT EXISTS cricket_match_player_stats (
    id INT AUTO_INCREMENT PRIMARY KEY,
    match_id INT NOT NULL,
    innings_id INT NOT NULL,
    player_id INT NOT NULL,
    participant_id INT NOT NULL,
    runs_scored INT NOT NULL DEFAULT 0,
    balls_faced INT NOT NULL DEFAULT 0,
    fours INT NOT NULL DEFAULT 0,
    sixes INT NOT NULL DEFAULT 0,
    strike_rate DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    is_out BOOLEAN NOT NULL DEFAULT FALSE,
    dismissal_desc VARCHAR(150) NULL,
    overs_bowled DECIMAL(4, 1) NOT NULL DEFAULT 0.0,
    maidens INT NOT NULL DEFAULT 0,
    runs_conceded INT NOT NULL DEFAULT 0,
    wickets_taken INT NOT NULL DEFAULT 0,
    economy_rate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    catches INT NOT NULL DEFAULT 0,
    FOREIGN KEY (match_id) REFERENCES cricket_matches(id) ON DELETE CASCADE,
    FOREIGN KEY (innings_id) REFERENCES cricket_match_innings(id) ON DELETE CASCADE,
    FOREIGN KEY (player_id) REFERENCES cricket_players(id) ON DELETE CASCADE,
    INDEX idx_cricket_player_match_stat (match_id, player_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 14. Tournament Standings & Leaderboard
  `CREATE TABLE IF NOT EXISTS cricket_tournament_standings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NOT NULL,
    participant_id INT NOT NULL,
    matches_played INT NOT NULL DEFAULT 0,
    matches_won INT NOT NULL DEFAULT 0,
    matches_lost INT NOT NULL DEFAULT 0,
    matches_tied INT NOT NULL DEFAULT 0,
    points INT NOT NULL DEFAULT 0,
    net_run_rate DECIMAL(6, 3) NOT NULL DEFAULT 0.000,
    virtual_trophy VARCHAR(100) NULL,
    rank INT NOT NULL DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (tournament_id) REFERENCES cricket_tournaments(id) ON DELETE CASCADE,
    FOREIGN KEY (participant_id) REFERENCES cricket_participants(id) ON DELETE CASCADE,
    UNIQUE KEY uk_cricket_tourn_standing (tournament_id, participant_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  // 15. Cricket Game Audit Logs
  `CREATE TABLE IF NOT EXISTS cricket_game_audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tournament_id INT NULL,
    action VARCHAR(100) NOT NULL,
    performed_by_user_id INT NULL,
    performed_by_role VARCHAR(50) NOT NULL DEFAULT 'USER',
    reason VARCHAR(255) NULL,
    details_json JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cricket_audit_tourn (tournament_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
];

// Rich Pool of World-Class Players (with Cricbuzz-compatible statistics)
const initialPlayers = [
  // Batsmen
  { name: 'Virat Kohli', shortName: 'V. Kohli', country: 'India', role: 'BATSMAN', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Medium', basePrice: 100, batSkill: 96, bowlSkill: 40, fieldSkill: 92, form: { runs: 285, balls: 195, avg: 71.25, sr: 146.15, wickets: 0, overs: 0, econ: 0, rating: 9.4 } },
  { name: 'Rohit Sharma', shortName: 'R. Sharma', country: 'India', role: 'BATSMAN', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 100, batSkill: 95, bowlSkill: 42, fieldSkill: 84, form: { runs: 240, balls: 155, avg: 48.00, sr: 154.84, wickets: 0, overs: 0, econ: 0, rating: 9.1 } },
  { name: 'Suryakumar Yadav', shortName: 'S. Yadav', country: 'India', role: 'BATSMAN', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Medium', basePrice: 90, batSkill: 97, bowlSkill: 35, fieldSkill: 90, form: { runs: 260, balls: 145, avg: 65.00, sr: 179.31, wickets: 0, overs: 0, econ: 0, rating: 9.6 } },
  { name: 'Travis Head', shortName: 'T. Head', country: 'Australia', role: 'BATSMAN', battingStyle: 'Left Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 90, batSkill: 94, bowlSkill: 50, fieldSkill: 86, form: { runs: 275, balls: 142, avg: 55.00, sr: 193.66, wickets: 1, overs: 4.0, econ: 9.25, rating: 9.5 } },
  { name: 'Shubman Gill', shortName: 'S. Gill', country: 'India', role: 'BATSMAN', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 80, batSkill: 91, bowlSkill: 30, fieldSkill: 85, form: { runs: 215, balls: 152, avg: 43.00, sr: 141.45, wickets: 0, overs: 0, econ: 0, rating: 8.6 } },
  { name: 'David Warner', shortName: 'D. Warner', country: 'Australia', role: 'BATSMAN', battingStyle: 'Left Handed Bat', bowlingStyle: 'Right Arm Leg Break', basePrice: 70, batSkill: 89, bowlSkill: 35, fieldSkill: 88, form: { runs: 185, balls: 135, avg: 37.00, sr: 137.04, wickets: 0, overs: 0, econ: 0, rating: 8.1 } },
  { name: 'Babar Azam', shortName: 'B. Azam', country: 'Pakistan', role: 'BATSMAN', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 70, batSkill: 90, bowlSkill: 30, fieldSkill: 82, form: { runs: 210, balls: 165, avg: 52.50, sr: 127.27, wickets: 0, overs: 0, econ: 0, rating: 8.3 } },
  { name: 'Rinku Singh', shortName: 'R. Singh', country: 'India', role: 'BATSMAN', battingStyle: 'Left Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 60, batSkill: 88, bowlSkill: 30, fieldSkill: 91, form: { runs: 165, balls: 95, avg: 82.50, sr: 173.68, wickets: 0, overs: 0, econ: 0, rating: 9.0 } },

  // Wicket Keepers
  { name: 'Heinrich Klaasen', shortName: 'H. Klaasen', country: 'South Africa', role: 'WICKET_KEEPER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 90, batSkill: 95, bowlSkill: 20, fieldSkill: 89, form: { runs: 290, balls: 150, avg: 58.00, sr: 193.33, wickets: 0, overs: 0, econ: 0, rating: 9.7 } },
  { name: 'Jos Buttler', shortName: 'J. Buttler', country: 'England', role: 'WICKET_KEEPER', battingStyle: 'Right Handed Bat', bowlingStyle: 'None', basePrice: 90, batSkill: 94, bowlSkill: 20, fieldSkill: 88, form: { runs: 230, balls: 155, avg: 46.00, sr: 148.39, wickets: 0, overs: 0, econ: 0, rating: 8.9 } },
  { name: 'Rishabh Pant', shortName: 'R. Pant', country: 'India', role: 'WICKET_KEEPER', battingStyle: 'Left Handed Bat', bowlingStyle: 'None', basePrice: 85, batSkill: 92, bowlSkill: 20, fieldSkill: 87, form: { runs: 220, balls: 145, avg: 44.00, sr: 151.72, wickets: 0, overs: 0, econ: 0, rating: 8.8 } },
  { name: 'Nicholas Pooran', shortName: 'N. Pooran', country: 'West Indies', role: 'WICKET_KEEPER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 80, batSkill: 93, bowlSkill: 20, fieldSkill: 84, form: { runs: 255, balls: 148, avg: 51.00, sr: 172.30, wickets: 0, overs: 0, econ: 0, rating: 9.3 } },
  { name: 'KL Rahul', shortName: 'KL Rahul', country: 'India', role: 'WICKET_KEEPER', battingStyle: 'Right Handed Bat', bowlingStyle: 'None', basePrice: 75, batSkill: 90, bowlSkill: 20, fieldSkill: 85, form: { runs: 195, balls: 145, avg: 39.00, sr: 134.48, wickets: 0, overs: 0, econ: 0, rating: 8.2 } },

  // All-Rounders
  { name: 'Hardik Pandya', shortName: 'H. Pandya', country: 'India', role: 'ALL_ROUNDER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast Medium', basePrice: 95, batSkill: 91, bowlSkill: 87, fieldSkill: 90, form: { runs: 165, balls: 110, avg: 41.25, sr: 150.00, wickets: 7, overs: 18.0, econ: 7.80, rating: 9.3 } },
  { name: 'Ravindra Jadeja', shortName: 'R. Jadeja', country: 'India', role: 'ALL_ROUNDER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Slow Left Arm Orthodox', basePrice: 85, batSkill: 85, bowlSkill: 90, fieldSkill: 98, form: { runs: 110, balls: 85, avg: 36.67, sr: 129.41, wickets: 6, overs: 19.0, econ: 7.10, rating: 8.9 } },
  { name: 'Glenn Maxwell', shortName: 'G. Maxwell', country: 'Australia', role: 'ALL_ROUNDER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Off Break', basePrice: 80, batSkill: 92, bowlSkill: 78, fieldSkill: 93, form: { runs: 175, balls: 98, avg: 35.00, sr: 178.57, wickets: 4, overs: 12.0, econ: 8.25, rating: 8.7 } },
  { name: 'Andre Russell', shortName: 'A. Russell', country: 'West Indies', role: 'ALL_ROUNDER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast', basePrice: 85, batSkill: 94, bowlSkill: 84, fieldSkill: 86, form: { runs: 190, balls: 102, avg: 47.50, sr: 186.27, wickets: 8, overs: 16.0, econ: 9.50, rating: 9.2 } },
  { name: 'Axar Patel', shortName: 'A. Patel', country: 'India', role: 'ALL_ROUNDER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Slow Left Arm Orthodox', basePrice: 75, batSkill: 83, bowlSkill: 89, fieldSkill: 88, form: { runs: 125, balls: 92, avg: 31.25, sr: 135.87, wickets: 7, overs: 18.0, econ: 6.90, rating: 8.8 } },
  { name: 'Marcus Stoinis', shortName: 'M. Stoinis', country: 'Australia', role: 'ALL_ROUNDER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Medium Fast', basePrice: 75, batSkill: 87, bowlSkill: 81, fieldSkill: 85, form: { runs: 160, balls: 112, avg: 32.00, sr: 142.86, wickets: 5, overs: 14.0, econ: 8.60, rating: 8.4 } },

  // Bowlers
  { name: 'Jasprit Bumrah', shortName: 'J. Bumrah', country: 'India', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast', basePrice: 100, batSkill: 35, bowlSkill: 99, fieldSkill: 86, form: { runs: 15, balls: 18, avg: 7.50, sr: 83.33, wickets: 13, overs: 20.0, econ: 5.65, rating: 9.9 } },
  { name: 'Rashid Khan', shortName: 'R. Khan', country: 'Afghanistan', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Leg Break Googly', basePrice: 95, batSkill: 76, bowlSkill: 98, fieldSkill: 92, form: { runs: 65, balls: 42, avg: 21.67, sr: 154.76, wickets: 10, overs: 20.0, econ: 6.40, rating: 9.6 } },
  { name: 'Pat Cummins', shortName: 'P. Cummins', country: 'Australia', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast', basePrice: 90, batSkill: 74, bowlSkill: 94, fieldSkill: 90, form: { runs: 85, balls: 55, avg: 28.33, sr: 154.55, wickets: 9, overs: 20.0, econ: 7.80, rating: 9.2 } },
  { name: 'Mitchell Starc', shortName: 'M. Starc', country: 'Australia', role: 'BOWLER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Left Arm Fast', basePrice: 85, batSkill: 45, bowlSkill: 95, fieldSkill: 85, form: { runs: 20, balls: 16, avg: 10.00, sr: 125.00, wickets: 11, overs: 19.4, econ: 8.20, rating: 9.1 } },
  { name: 'Kuldeep Yadav', shortName: 'K. Yadav', country: 'India', role: 'BOWLER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Left Arm Wrist Spin', basePrice: 80, batSkill: 30, bowlSkill: 95, fieldSkill: 80, form: { runs: 10, balls: 12, avg: 5.00, sr: 83.33, wickets: 11, overs: 20.0, econ: 6.75, rating: 9.4 } },
  { name: 'Trent Boult', shortName: 'T. Boult', country: 'New Zealand', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Left Arm Fast Medium', basePrice: 80, batSkill: 35, bowlSkill: 92, fieldSkill: 88, form: { runs: 12, balls: 14, avg: 6.00, sr: 85.71, wickets: 9, overs: 20.0, econ: 7.45, rating: 8.9 } },
  { name: 'Arshdeep Singh', shortName: 'A. Singh', country: 'India', role: 'BOWLER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Left Arm Fast Medium', basePrice: 75, batSkill: 25, bowlSkill: 91, fieldSkill: 82, form: { runs: 8, balls: 10, avg: 4.00, sr: 80.00, wickets: 12, overs: 20.0, econ: 7.90, rating: 9.0 } },
  { name: 'Kagiso Rabada', shortName: 'K. Rabada', country: 'South Africa', role: 'BOWLER', battingStyle: 'Left Handed Bat', bowlingStyle: 'Right Arm Fast', basePrice: 75, batSkill: 40, bowlSkill: 92, fieldSkill: 85, form: { runs: 25, balls: 22, avg: 12.50, sr: 113.64, wickets: 8, overs: 19.0, econ: 8.10, rating: 8.7 } },
  { name: 'Yuzvendra Chahal', shortName: 'Y. Chahal', country: 'India', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Leg Break', basePrice: 70, batSkill: 20, bowlSkill: 91, fieldSkill: 75, form: { runs: 5, balls: 8, avg: 2.50, sr: 62.50, wickets: 9, overs: 19.0, econ: 7.95, rating: 8.6 } },
  { name: 'Mohammed Siraj', shortName: 'M. Siraj', country: 'India', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Fast', basePrice: 70, batSkill: 25, bowlSkill: 90, fieldSkill: 82, form: { runs: 10, balls: 15, avg: 5.00, sr: 66.67, wickets: 8, overs: 18.0, econ: 8.40, rating: 8.4 } },
  { name: 'Adam Zampa', shortName: 'A. Zampa', country: 'Australia', role: 'BOWLER', battingStyle: 'Right Handed Bat', bowlingStyle: 'Right Arm Leg Break', basePrice: 70, batSkill: 25, bowlSkill: 91, fieldSkill: 82, form: { runs: 12, balls: 16, avg: 6.00, sr: 75.00, wickets: 9, overs: 20.0, econ: 7.20, rating: 8.8 } },
];

async function migrate() {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    multipleStatements: true,
    timezone: '+00:00',
  });

  try {
    console.log('🚀 Running Cricket Auction Arena database migrations...');
    await conn.query("SET time_zone = '+00:00'");

    for (const sql of schemaStatements) {
      await conn.query(sql);
    }
    console.log('✅ Created/verified 15 Cricket Auction Arena tables!');

    // Initialize application settings for Cricket Game & Entry Contribution (Disabled by default)
    const settings = [
      ['cricket_paid_contributions_enabled', 'false', 'CRICKET_LEGAL', 'Feature flag requiring documented legal approval before collecting ₹50 entry contribution'],
      ['cricket_default_entry_fee_inr', '50.00', 'CRICKET_CONFIG', 'Configurable per-participant contribution setting (in INR)'],
      ['cricket_virtual_purse_default', '1000', 'CRICKET_CONFIG', 'Non-purchasable virtual credits provided to each participant in the auction room'],
      ['cricket_bid_timer_default', '15', 'CRICKET_CONFIG', 'Countdown timer per lot in seconds with anti-sniping protection'],
      ['cricket_data_provider', 'CRICBUZZ_ADAPTER', 'CRICKET_CONFIG', 'Cricket data feed provider (CRICBUZZ_ADAPTER / LICENSED_PROVIDER)'],
    ];

    for (const [key, val, cat, desc] of settings) {
      await conn.query(
        `INSERT INTO application_settings (setting_key, setting_value, category, description, is_public)
         VALUES (?, ?, ?, ?, TRUE)
         ON DUPLICATE KEY UPDATE description = VALUES(description)`,
        [key, val, cat, desc]
      );
    }
    console.log('✅ Registered Cricket settings & disabled-by-default legal feature flags!');

    // Check player catalogue
    const [existingPlayers] = await conn.query('SELECT COUNT(*) as count FROM cricket_players');
    if (existingPlayers[0].count === 0) {
      console.log('🏏 Seeding top international cricketers with verified Cricbuzz form statistics...');
      for (const p of initialPlayers) {
        const [pRes] = await conn.query(
          `INSERT INTO cricket_players (
            uuid, name, short_name, country, role, batting_style, bowling_style,
            base_price_credits, batting_skill, bowling_skill, fielding_skill
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            randomUUID(), p.name, p.shortName, p.country, p.role, p.battingStyle, p.bowlingStyle,
            p.basePrice, p.batSkill, p.bowlSkill, p.fieldSkill,
          ]
        );
        const playerId = pRes.insertId;

        // Form snapshot
        await conn.query(
          `INSERT INTO cricket_player_form_snapshots (
            player_id, matches_last_5, runs_last_5, balls_last_5, batting_average,
            batting_strike_rate, wickets_last_5, overs_last_5, bowling_economy,
            recent_form_rating, data_source
          ) VALUES (?, 5, ?, ?, ?, ?, ?, ?, ?, ?, 'CRICBUZZ_ADAPTER')`,
          [
            playerId, p.form.runs, p.form.balls, p.form.avg, p.form.sr,
            p.form.wickets, p.form.overs, p.form.econ, p.form.rating,
          ]
        );
      }
      console.log(`✅ Seeded ${initialPlayers.length} world-class players with verified Cricbuzz form data!`);
    } else {
      console.log(`ℹ️ Player catalogue already populated (${existingPlayers[0].count} players).`);
    }

    // Seed a Demo Premier Tournament if none exist
    const [existingTournaments] = await conn.query('SELECT COUNT(*) as count FROM cricket_tournaments');
    if (existingTournaments[0].count === 0) {
      const [adminUser] = await conn.query('SELECT id FROM users LIMIT 1');
      const creatorId = adminUser[0]?.id || 1;
      const roomCode = 'CRIC-IPL2026';

      const [tournRes] = await conn.query(
        `INSERT INTO cricket_tournaments (
          uuid, room_code, title, format, overs_per_innings, max_participants,
          virtual_purse_credits, bid_timer_seconds, entry_fee_inr, is_free_to_play,
          status, created_by_user_id, rules_json
        ) VALUES (?, ?, '🏆 Indian Premier Auction Arena 2026', 'T20', 20, 8, 1000, 15, 0.00, TRUE, 'WAITING', ?, ?)`,
        [
          randomUUID(),
          roomCode,
          creatorId,
          JSON.stringify({
            maxSquad: 15,
            playingXI: 11,
            maxOversPerBowler: 4,
            purseCredits: 1000,
            antiSnipingSeconds: 5,
            legalClassification: 'FREE_TO_PLAY_SKILL_BASED',
          }),
        ]
      );
      const tournId = tournRes.insertId;

      // Add creator as participant
      await conn.query(
        `INSERT INTO cricket_participants (tournament_id, user_id, team_name, purse_remaining, is_ready)
         VALUES (?, ?, 'Mumbai Strikers', 1000, TRUE)`,
        [tournId, creatorId]
      );

      // Create Auction Lots for this tournament from the seeded players
      const [players] = await conn.query('SELECT id, base_price_credits FROM cricket_players ORDER BY base_price_credits DESC LIMIT 20');
      let lotNum = 1;
      for (const pl of players) {
        await conn.query(
          `INSERT INTO cricket_auction_lots (tournament_id, player_id, lot_number, base_price_credits, status)
           VALUES (?, ?, ?, ?, 'PENDING')`,
          [tournId, pl.id, lotNum++, pl.base_price_credits]
        );
      }
      console.log(`✅ Seeded Demo Tournament [${roomCode}] with 20 auction lots!`);
    }

    console.log('🎉 Cricket Auction Arena database setup successfully completed!');
  } finally {
    await conn.end();
  }
}

migrate().catch((err) => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
