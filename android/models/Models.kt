/**
 * Android Models - Kotlin Data Classes
 * For client-side app integration
 */

// ===========================
// AI SIGNAL MODELS
// ===========================

data class IndicatorValues(
    val ema: Double = 0.0,
    val rsi: Double = 0.0,
    val macd: Double = 0.0,
    val vwap: Double = 0.0,
    val volume: Double = 0.0,
    val priceAction: Double = 0.0,
    val marketStructure: Double = 0.0,
    val supportResistance: Double = 0.0,
    val retest: Double = 0.0,
    val atr: Double = 0.0,
    val gap: Double = 0.0,
    val news: Double = 0.0
)

data class AiSignal(
    val aiScore: Int = 0,
    val signal: String = "", // CALL BUY, PUT BUY, WAIT
    val confidence: String = "", // HIGH, MEDIUM, LOW
    val category: String = "",
    val color: String = "#FFD700",
    val shouldTrade: Boolean = false,
    val timestamp: Long = 0L,
    val symbol: String = "",
    val timeframe: String = "",
    val indicators: IndicatorValues? = null
)

data class SignalWithLevels(
    val aiScore: Int = 0,
    val signal: String = "",
    val confidence: String = "",
    val shouldTrade: Boolean = false,
    val tradeLevel: TradeLevel? = null
)

data class TradeLevel(
    val entry: Double = 0.0,
    val stopLoss: Double = 0.0,
    val target: Double = 0.0
)

// ===========================
// TRADE MODELS
// ===========================

data class PaperTrade(
    val tradeId: String = "",
    val status: String = "", // OPEN, CLOSED
    val type: String = "", // CALL, PUT
    val signal: String = "",
    val aiScore: Int = 0,
    val confidence: String = "",
    
    // Entry
    val entry: Double = 0.0,
    val entryTime: String = "",
    
    // Risk
    val stopLoss: Double = 0.0,
    val target: Double = 0.0,
    val quantity: Int = 1,
    val leverage: Int = 1,
    
    // Exit
    val exitPrice: Double? = null,
    val exitTime: String? = null,
    val closeReason: String? = null,
    
    // P&L
    val profit: Double = 0.0,
    val loss: Double = 0.0,
    val profitLossPercent: Double = 0.0,
    val result: String? = null, // WIN, LOSS, BREAKEVEN
    
    // Metadata
    val symbol: String = "",
    val timeframe: String = "",
    val createdAt: Long = 0L,
    val currentPrice: Double? = null
)

data class TrailingStop(
    val enabled: Boolean = false,
    val trailAmount: Double = 0.0,
    val isPercent: Boolean = false,
    val highestPrice: Double = 0.0,
    val lowestPrice: Double = 0.0,
    val trailingStopPrice: Double = 0.0,
    val lastUpdateTime: Long = 0L
)

// ===========================
// ACCOUNT MODELS
// ===========================

data class TradingAccount(
    val userId: String = "",
    val email: String = "",
    val displayName: String = "",
    val initialBalance: Double = 0.0,
    val currentBalance: Double = 0.0,
    val dailyLoss: Double = 0.0,
    val maxDailyLoss: Double = 0.0,
    val totalTrades: Int = 0,
    val maxTrades: Int = 0,
    val openPositions: Int = 0,
    val maxOpenPositions: Int = 0,
    val availableMargin: Double = 0.0,
    val marginRequired: Double = 0.0,
    val profitLossTracking: ProfitLossTracking? = null
)

data class ProfitLossTracking(
    val daily: PeriodStats? = null,
    val weekly: PeriodStats? = null,
    val monthly: PeriodStats? = null
)

data class PeriodStats(
    val profit: Double = 0.0,
    val loss: Double = 0.0,
    val trades: Int = 0,
    val startTime: Long = 0L,
    val endTime: Long = 0L
)

data class DailyStatistics(
    val date: String = "",
    val totalTrades: Int = 0,
    val wins: Int = 0,
    val losses: Int = 0,
    val breakEven: Int = 0,
    val winRate: String = "0%",
    val totalProfit: Double = 0.0,
    val totalLoss: Double = 0.0,
    val netProfit: Double = 0.0,
    val avgWin: Double = 0.0,
    val avgLoss: Double = 0.0,
    val profitFactor: String = "0"
)

// ===========================
// NOTIFICATION MODELS
// ===========================

data class AppNotification(
    val notificationId: String = "",
    val type: String = "", // SIGNAL, TRADE_OPENED, TRADE_CLOSED, etc.
    val title: String = "",
    val body: String = "",
    val color: String = "#FFD700",
    val priority: String = "", // CRITICAL, HIGH, MEDIUM, LOW
    val read: Boolean = false,
    val readAt: Long? = null,
    val createdAt: Long = 0L,
    val signal: AiSignal? = null,
    val trade: PaperTrade? = null,
    val stats: DailyStatistics? = null,
    val actions: List<NotificationAction>? = null
)

data class NotificationAction(
    val label: String = "",
    val action: String = "",
    val tradeId: String? = null
)

// ===========================
// VALIDATION MODELS
// ===========================

data class SignalValidation(
    val isValid: Boolean = false,
    val errors: List<String> = emptyList(),
    val warnings: List<String> = emptyList(),
    val signal: AiSignal? = null
)

data class RiskCheckResult(
    val canTrade: Boolean = false,
    val reasons: List<String> = emptyList(),
    val risk: String = "LOW", // LOW, MEDIUM, HIGH
    val recommendations: List<String> = emptyList(),
    val accountHealth: AccountHealth? = null
)

data class AccountHealth(
    val drawdownPercent: String = "0%",
    val riskLevel: String = "LOW"
)

// ===========================
// RESPONSE MODELS
// ===========================

data class ApiResponse<T>(
    val success: Boolean = false,
    val data: T? = null,
    val message: String? = null,
    val error: String? = null,
    val timestamp: Long = System.currentTimeMillis()
)

data class TradeHistoryResponse(
    val trades: List<PaperTrade> = emptyList(),
    val metrics: TradeMetrics? = null,
    val count: Int = 0
)

data class TradeMetrics(
    val totalTrades: Int = 0,
    val winningTrades: Int = 0,
    val losingTrades: Int = 0,
    val winRate: String = "0%",
    val totalProfit: Double = 0.0,
    val totalLoss: Double = 0.0,
    val netProfit: Double = 0.0,
    val profitFactor: String = "0",
    val expectancy: Double = 0.0
)

// ===========================
// USER SETTINGS MODELS
// ===========================

data class UserSettings(
    val userId: String = "",
    val minAIScore: Int = 85,
    val minConfidence: String = "MEDIUM",
    val riskPercent: Double = 1.0,
    val maxDailyLoss: Double = 5000.0,
    val dailyProfitTarget: Double = 10000.0,
    val enableNotifications: Boolean = true,
    val enableAutoTrade: Boolean = false,
    val enableTrailingStop: Boolean = true,
    val trailingStopPercent: Double = 2.0,
    val favoriteSymbols: List<String> = emptyList(),
    val timezone: String = "Asia/Kolkata"
)

// ===========================
// USER PROFILE MODELS
// ===========================

data class UserProfile(
    val userId: String = "",
    val email: String = "",
    val displayName: String = "",
    val photoURL: String? = null,
    val subscription: SubscriptionInfo? = null,
    val account: AccountStats? = null,
    val createdAt: Long = 0L
)

data class SubscriptionInfo(
    val plan: String = "FREE", // FREE, BASIC, PRO, ELITE
    val status: String = "INACTIVE",
    val startDate: Long = 0L,
    val endDate: Long = 0L,
    val autoRenew: Boolean = false
)

data class AccountStats(
    val totalTrades: Int = 0,
    val winRate: Double = 0.0,
    val avgWin: Double = 0.0,
    val avgLoss: Double = 0.0,
    val profitFactor: Double = 0.0
)
