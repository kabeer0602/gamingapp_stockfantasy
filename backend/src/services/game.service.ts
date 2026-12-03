import { GameRepository } from '../repositories/game.repository.js';
import { SettingsRepository } from '../repositories/settings.repository.js';
import { ApiError } from '../utils/api-error.js';

export interface GameDefinition {
  id: string;
  name: string;
  shortDesc: string;
  type: 'SPIN' | 'SCRATCH' | 'CHEST' | 'TAP';
  icon: string;
  themeColor: string;
  isUnlocked: boolean;
  isPlayedToday: boolean;
  todayReward: number | null;
  todayPoints: number | null;
  cashEquivalent: number | null;
  level: number;
}

export class GameService {
  /**
   * Helper to get current Indian Standard Time (IST) date string YYYY-MM-DD
   */
  static getTodayDateStr(): string {
    const now = new Date();
    // UTC + 5:30 for IST
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(now.getTime() + istOffsetMs);
    return istDate.toISOString().split('T')[0];
  }

  /**
   * Calculate milliseconds until next midnight 12:00 AM IST
   */
  static getMsUntilNextMidnight(): number {
    const now = new Date();
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(now.getTime() + istOffsetMs);

    const nextMidnight = new Date(istDate);
    nextMidnight.setUTCHours(24, 0, 0, 0); // next 00:00:00

    const diff = nextMidnight.getTime() - istDate.getTime();
    return Math.max(0, diff);
  }

  /**
   * Weighted Point Roll Generator (1 to 100 points)
   * 1 and 100 are extremely rare outcomes:
   * - 100 Points (Jackpot): ~1.5% chance
   * - 1 Point (Ultra-Low): ~1.5% chance
   * - 2 to 15 Points: ~8% chance
   * - 16 to 45 Points: ~35% chance
   * - 46 to 75 Points: ~40% chance
   * - 76 to 99 Points: ~14% chance
   */
  static rollGamePoints(starRating?: number): {
    points: number;
    tier: 'LOW' | 'NORMAL' | 'SUPER' | 'JACKPOT';
    tierName: string;
  } {
    const roll = Math.random() * 100; // 0.0 to 100.0

    // Ultra-rare Mega Jackpot 100 Points (~1.5% chance: 98.5 to 100.0)
    if (roll >= 98.5) {
      return {
        points: 100,
        tier: 'JACKPOT',
        tierName: 'Mega Jackpot 💥 (100 Pts)',
      };
    }

    // Ultra-rare Bottom 1 Point (~1.5% chance: 0.0 to 1.5)
    // (If user scored 3 stars in candy crush, guarantee minimum 35 points)
    if (roll < 1.5 && (!starRating || starRating < 3)) {
      return {
        points: 1,
        tier: 'LOW',
        tierName: 'Lowest Roll (1 Pt)',
      };
    }

    // Rare Low Range: 2 to 15 points (~8% chance: 1.5 to 9.5)
    if (roll < 9.5 && (!starRating || starRating < 3)) {
      const pts = Math.min(15, Math.max(2, Math.floor(2 + Math.random() * 14)));
      return {
        points: pts,
        tier: 'LOW',
        tierName: 'Base Points',
      };
    }

    // Common Mid-Low Range: 16 to 45 points (~35% chance: 9.5 to 44.5)
    if (roll < 44.5) {
      let pts = Math.floor(16 + Math.random() * 30);
      if (starRating === 3) pts = Math.max(45, pts);
      return {
        points: pts,
        tier: 'NORMAL',
        tierName: 'Great Win ⭐',
      };
    }

    // Common Sweet Spot: 46 to 75 points (~40% chance: 44.5 to 84.5)
    if (roll < 84.5) {
      const pts = Math.floor(46 + Math.random() * 30);
      return {
        points: pts,
        tier: 'NORMAL',
        tierName: 'Lucky Win 🌟',
      };
    }

    // Super Win Tier: 76 to 99 points (~14% chance: 84.5 to 98.5)
    const pts = Math.floor(76 + Math.random() * 24); // 76 to 99
    return {
      points: pts,
      tier: 'SUPER',
      tierName: 'Super Win 🔥',
    };
  }

  /**
   * Get user game hub state including all 4 daily games, user points balance, and active plan details
   */
  static async getGameHub(userId: number) {
    const todayStr = this.getTodayDateStr();
    const msUntilReset = this.getMsUntilNextMidnight();

    // 1. Fetch system settings
    const [systemEnabledStr, rewardPctStr] = await Promise.all([
      SettingsRepository.getByKey('game_system_enabled'),
      SettingsRepository.getByKey('game_daily_reward_pct'),
    ]);
    const systemEnabled = systemEnabledStr !== 'false';
    const rewardPct = parseFloat(rewardPctStr || '3.0');

    // 2. Fetch user's active investment status, points, today's plays & distinct play days in parallel
    const [investment, todayPlays, pastDaysCount, userPoints] = await Promise.all([
      GameRepository.getUserActiveInvestment(userId),
      GameRepository.getTodayUserPlays(userId, todayStr),
      GameRepository.getUserDistinctPlayDays(userId),
      GameRepository.getUserRewardPoints(userId),
    ]);
    const hasActivePlan = investment.totalActiveAmount > 0;

    // Daily pool target calculation
    let dailyPoolTarget = 0;
    if (hasActivePlan) {
      dailyPoolTarget = Number(((investment.totalActiveAmount * rewardPct) / 100).toFixed(2));
    }

    const perGameBaseReward = hasActivePlan ? Number((dailyPoolTarget / 4).toFixed(2)) : 0;

    // 3. User play history & level computation
    const playedMap = new Map<string, any>();
    let totalPointsEarnedToday = 0;

    for (const p of todayPlays) {
      playedMap.set(p.game_id, p);
      const pts = Number(p.points_awarded || Math.round(Number(p.reward_amount || 0) * 100));
      totalPointsEarnedToday += pts;
    }

    const currentLevel = Math.max(1, pastDaysCount + (todayPlays.length > 0 ? 0 : 1));

    // 4. Define the 4 standard daily games
    const rawGames = [
      {
        id: 'spin_wheel',
        name: 'Lucky Spin Wheel',
        shortDesc: 'Spin the fortune chakra to win 1–100 Points',
        type: 'SPIN' as const,
        icon: 'Disc',
        themeColor: 'from-amber-500 to-orange-500',
      },
      {
        id: 'scratch_card',
        name: 'Golden Scratch Card',
        shortDesc: 'Scratch golden card to reveal 1–100 Points',
        type: 'SCRATCH' as const,
        icon: 'Sparkles',
        themeColor: 'from-yellow-400 to-amber-600',
      },
      {
        id: 'treasure_box',
        name: 'Mystery Treasure Chest',
        shortDesc: 'Pick 1 of 3 lucky chests for lucky points',
        type: 'CHEST' as const,
        icon: 'Gift',
        themeColor: 'from-purple-500 to-indigo-600',
      },
      {
        id: 'coin_tap',
        name: 'Tap the Gold Coin',
        shortDesc: 'Tap 5 times to unlock fast points rush',
        type: 'TAP' as const,
        icon: 'Coins',
        themeColor: 'from-emerald-500 to-teal-600',
      },
    ];

    const games: GameDefinition[] = rawGames.map((g) => {
      const playRecord = playedMap.get(g.id);
      const isPlayed = Boolean(playRecord);
      const pts = isPlayed
        ? Number(playRecord.points_awarded || Math.round(Number(playRecord.reward_amount || 0) * 100))
        : null;

      return {
        ...g,
        isUnlocked: systemEnabled && hasActivePlan,
        isPlayedToday: isPlayed,
        todayReward: pts, // In Points
        todayPoints: pts,
        cashEquivalent: pts !== null ? Number((pts / 100).toFixed(2)) : null,
        level: isPlayed ? Number(playRecord.level_number) : currentLevel,
      };
    });

    const probMode = (await SettingsRepository.getByKey('game_probability_mode')) || 'BALANCED';
    const lowPct = parseFloat((await SettingsRepository.getByKey('game_prob_low_pct')) || '60');
    const midPct = parseFloat((await SettingsRepository.getByKey('game_prob_mid_pct')) || '28');
    const jackpotPct = parseFloat((await SettingsRepository.getByKey('game_prob_jackpot_pct')) || '12');

    return {
      systemEnabled,
      hasActivePlan,
      primaryPlanName: investment.primaryPlanName,
      totalActiveInvestment: investment.totalActiveAmount,
      dailyPoolTarget,
      perGameBaseReward,
      rewardPct,
      currentLevel,
      todayDate: todayStr,
      msUntilReset,
      // Points Balance & System Stats
      userRewardPoints: userPoints.rewardPoints,
      totalPointsEarned: userPoints.totalPointsEarned,
      pointsConversionRate: 100, // 100 Points = ₹1.00
      totalPointsEarnedToday,
      totalEarnedToday: Number((totalPointsEarnedToday / 100).toFixed(2)),
      completedGamesCount: todayPlays.length,
      totalGamesCount: 4,
      probability: {
        mode: probMode,
        lowPct,
        midPct,
        jackpotPct,
      },
      games,
    };
  }

  /**
   * Process a daily game play attempt (Awards 1 - 100 Points with rare bounds)
   */
  static async playGame(userId: number, gameId: string, metadata?: any) {
    const todayStr = this.getTodayDateStr();

    // 1. Verify system is enabled
    const systemEnabled = (await SettingsRepository.getByKey('game_system_enabled')) !== 'false';
    if (!systemEnabled) {
      throw ApiError.badRequest('The daily game reward system is currently paused by administrator.');
    }

    // 2. Validate gameId
    const validGames: Record<string, string> = {
      spin_wheel: 'Lucky Spin Wheel',
      scratch_card: 'Golden Scratch Card',
      treasure_box: 'Mystery Treasure Chest',
      coin_tap: 'Tap the Gold Coin',
    };

    const gameName = validGames[gameId];
    if (!gameName) {
      throw ApiError.badRequest('Invalid game selection.');
    }

    // 3. Check if already played today (One-play-per-day rule)
    const todayPlays = await GameRepository.getTodayUserPlays(userId, todayStr);
    const existing = todayPlays.find((p) => p.game_id === gameId);
    if (existing) {
      throw ApiError.badRequest(
        `You have already completed "${gameName}" today! Next level unlocks at 12:00 AM midnight.`
      );
    }

    // 4. Verify user's active investment plan
    const investment = await GameRepository.getUserActiveInvestment(userId);
    if (!investment || investment.totalActiveAmount <= 0) {
      throw ApiError.badRequest(
        'Daily Games are locked! You must have an active investment plan to play and earn reward points. Please activate a plan first.'
      );
    }

    // 5. Generate weighted Points between 1 and 100 (1 and 100 are rare!)
    const pointRoll = this.rollGamePoints();
    const pointsAwarded = pointRoll.points;
    const cashEquivalent = Number((pointsAwarded / 100).toFixed(2));

    // Calculate level
    const pastDaysCount = await GameRepository.getUserDistinctPlayDays(userId);
    const levelNumber = pastDaysCount + 1;

    // 6. Execute atomic reward points credit to user_balances
    const result = await GameRepository.recordGameAndCreditReward({
      userId,
      gameId,
      gameName,
      levelNumber,
      playDate: todayStr,
      pointsAwarded,
      rewardAmount: cashEquivalent,
      activeInvestment: investment.totalActiveAmount,
      multiplier: 1.0,
      metadata: {
        ...metadata,
        tier: pointRoll.tier,
        tierName: pointRoll.tierName,
        pointsAwarded,
        cashEquivalent,
        primaryPlan: investment.primaryPlanName,
      },
    });

    return {
      success: true,
      gameId,
      gameName,
      levelNumber,
      pointsAwarded,
      cashEquivalent,
      newRewardPoints: result.newRewardPoints,
      tier: pointRoll.tier,
      tierName: pointRoll.tierName,
      message:
        pointRoll.tier === 'JACKPOT'
          ? `🔥 MEGA JACKPOT! Level ${levelNumber} Complete! +${pointsAwarded} Points (₹${cashEquivalent.toFixed(2)}) earned!`
          : `Level ${levelNumber} Complete! +${pointsAwarded} Points (₹${cashEquivalent.toFixed(2)}) added to your Reward Points!`,
    };
  }

  /**
   * Helper to compute dynamic target score and move allowance for level
   */
  static getLevelTarget(level: number) {
    const baseTarget = 1000;
    const targetScore = Math.floor(baseTarget * Math.pow(level, 1.35));
    const maxMoves = Math.min(32, 15 + Math.floor(level / 2));
    return { targetScore, maxMoves };
  }

  /**
   * Get Candy Crush Saga state and level targets for user
   */
  static async getCandyCrushDetails(userId: number) {
    const [investment, progress, userPoints] = await Promise.all([
      GameRepository.getUserActiveInvestment(userId),
      GameRepository.getCandyCrushProgress(userId),
      GameRepository.getUserRewardPoints(userId),
    ]);

    const hasActivePlan = investment.totalActiveAmount > 0;
    const currentLvl = progress.currentLevel;
    const { targetScore, maxMoves } = this.getLevelTarget(currentLvl);

    return {
      hasActivePlan,
      primaryPlanName: investment.primaryPlanName,
      totalActiveInvestment: investment.totalActiveAmount,
      userRewardPoints: userPoints.rewardPoints,
      totalPointsEarned: userPoints.totalPointsEarned,
      pointsConversionRate: 100, // 100 Pts = ₹1.00
      progress: {
        currentLevel: progress.currentLevel,
        highestLevelUnlocked: progress.highestLevelUnlocked,
        totalStars: progress.totalStars,
        highScore: progress.highScore,
        totalRewardsEarned: progress.totalRewardsEarned,
        totalPointsEarned: progress.totalPointsEarned || Math.round(Number(progress.totalRewardsEarned || 0) * 100),
        levelHistory: progress.levelHistory,
      },
      currentLevelConfig: {
        level: currentLvl,
        targetScore,
        maxMoves,
        estimatedPoints: '30 – 100 Pts',
        cashEquivalentEstimate: '₹0.30 – ₹1.00',
      },
    };
  }

  /**
   * Complete Candy Crush Saga level, verify win, and award 1 - 100 Reward Points
   */
  static async submitCandyCrushVictory(
    userId: number,
    payload: {
      level: number;
      score: number;
      stars: number;
      movesRemaining: number;
    }
  ) {
    const { level, score, stars, movesRemaining } = payload;

    if (!level || level < 1) {
      throw ApiError.badRequest('Invalid level number.');
    }
    if (!stars || stars < 1 || stars > 3) {
      throw ApiError.badRequest('Valid star rating (1-3) required.');
    }

    const progress = await GameRepository.getCandyCrushProgress(userId);
    if (level > progress.highestLevelUnlocked) {
      throw ApiError.badRequest(`Level ${level} is currently locked! Complete Level ${progress.highestLevelUnlocked} first.`);
    }

    const { targetScore } = this.getLevelTarget(level);
    if (score < targetScore) {
      throw ApiError.badRequest(`Score of ${score} did not reach Level ${level} target of ${targetScore}.`);
    }

    const investment = await GameRepository.getUserActiveInvestment(userId);

    // Generate weighted points (1 - 100 Points; 1 and 100 are rare; 3 stars boosts floor)
    const pointRoll = this.rollGamePoints(stars);
    const pointsAwarded = pointRoll.points;
    const cashEquivalent = Number((pointsAwarded / 100).toFixed(2));

    const result = await GameRepository.completeCandyCrushLevel({
      userId,
      level,
      score,
      stars,
      pointsAwarded,
      rewardAmount: cashEquivalent,
      activeInvestment: investment.totalActiveAmount,
      metadata: {
        score,
        stars,
        movesRemaining,
        pointsAwarded,
        tier: pointRoll.tier,
        primaryPlan: investment.primaryPlanName,
      },
    });

    return {
      success: true,
      levelCleared: level,
      nextLevel: result.newLevel,
      score,
      stars,
      pointsAwarded,
      cashEquivalent,
      newRewardPoints: result.newRewardPoints,
      totalStars: result.totalStars,
      message: `🍬 Sweet Victory! Level ${level} Cleared with ${stars} Stars! +${pointsAwarded} Points (₹${cashEquivalent.toFixed(2)}) added to your Reward Points!`,
    };
  }

  /**
   * Convert user reward points to wallet cash (100 Points = 1 INR)
   */
  static async convertPointsToCash(userId: number, points: number) {
    if (!points || points < 100) {
      throw ApiError.badRequest('Minimum 100 points required to convert to cash (100 Points = ₹1.00).');
    }
    const result = await GameRepository.convertPointsToCash({
      userId,
      pointsToConvert: points,
    });
    return {
      success: true,
      pointsConverted: result.pointsConverted,
      cashCredited: result.cashCredited,
      newRewardPoints: result.newRewardPoints,
      newAvailableBalance: result.newAvailableBalance,
      message: `🎉 Success! Converted ${result.pointsConverted} points to ₹${result.cashCredited.toFixed(2)} in your main wallet!`,
    };
  }
}
