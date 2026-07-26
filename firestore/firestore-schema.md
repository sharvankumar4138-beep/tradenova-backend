/**
 * Firestore Data Structure
 * Complete schema for the trading app
 */

// ===========================
// COLLECTIONS STRUCTURE
// ===========================

// accounts/{userId}
{
  userId: String,
  email: String,
  displayName: String,
  initialBalance: Number,
  currentBalance: Number,
  dailyLoss: Number,
  maxDailyLoss: Number,
  totalTrades: Number,
  maxTrades: Number,
  openPositions: Number,
  maxOpenPositions: Number,
  availableMargin: Number,
  marginRequired: Number,
  createdAt: Timestamp,
  profitLossTracking: {
    daily: { profit: Number, loss: Number, trades: Number },
    weekly: { profit: Number, loss: Number, trades: Number },
    monthly: { profit: Number, loss: Number, trades: Number }
  }
}

// accounts/{userId}/trades/{tradeId}
{
  tradeId: String,
  status: String, // OPEN, CLOSED
  type: String,   // CALL, PUT
  signal: String, // CALL BUY, PUT BUY, WAIT
  aiScore: Number,
  confidence: String, // HIGH, MEDIUM, LOW
  
  // Entry details
  entry: Number,
  entryTime: String,
  
  // Risk management
  stopLoss: Number,
  target: Number,
  quantity: Number,
  leverage: Number,
  
  // Exit details (if closed)
  exitPrice: Number,
  exitTime: String,
  closeReason: String,
  
  // P&L
  profit: Number,
  loss: Number,
  profitLossPercent: Number,
  result: String, // WIN, LOSS, BREAKEVEN
  
  // Metadata
  symbol: String,
  timeframe: String,
  trailingStop: { enabled: Boolean, trailAmount: Number },
  createdAt: Timestamp
}

// accounts/{userId}/notifications/{notificationId}
{
  notificationId: String,
  type: String, // SIGNAL, TRADE_OPENED, TRADE_CLOSED, DAILY_STATS, RISK_WARNING
  title: String,
  body: String,
  color: String,
  priority: String, // CRITICAL, HIGH, MEDIUM, LOW
  read: Boolean,
  readAt: Timestamp,
  createdAt: Timestamp,
  signal: Object, // If type is SIGNAL
  trade: Object,  // If type is TRADE_*
  stats: Object,  // If type is DAILY_STATS
  actions: Array
}

// accounts/{userId}/settings/{settingId}
{
  userId: String,
  minAIScore: Number,       // Minimum AI score for trading
  minConfidence: String,    // Minimum confidence level
  riskPercent: Number,      // Risk per trade %
  maxDailyLoss: Number,     // Daily loss limit
  dailyProfitTarget: Number, // Daily profit target
  enableNotifications: Boolean,
  enableAutoTrade: Boolean,
  enableTrailingStop: Boolean,
  trailingStopPercent: Number,
  favoriteSymbols: Array,
  timezone: String,
  updatedAt: Timestamp
}

// paper_trades/{tradeId} (Global collection for analytics)
{
  tradeId: String,
  userId: String,
  status: String,
  type: String,
  signal: String,
  aiScore: Number,
  confidence: String,
  entry: Number,
  exitPrice: Number,
  stopLoss: Number,
  target: Number,
  profit: Number,
  loss: Number,
  result: String,
  symbol: String,
  timeframe: String,
  entryTime: String,
  exitTime: String,
  createdAt: Timestamp
}

// users/{userId} (User profile)
{
  userId: String,
  email: String,
  displayName: String,
  photoURL: String,
  phoneNumber: String,
  country: String,
  
  subscription: {
    plan: String,           // FREE, BASIC, PRO, ELITE
    status: String,         // ACTIVE, INACTIVE, EXPIRED
    startDate: Timestamp,
    endDate: Timestamp,
    autoRenew: Boolean
  },
  
  account: {
    totalTrades: Number,
    winRate: Number,
    avgWin: Number,
    avgLoss: Number,
    profitFactor: Number
  },
  
  preferences: {
    theme: String,
    language: String,
    notifications: Boolean
  },
  
  kyc: {
    verified: Boolean,
    verifiedAt: Timestamp,
    documents: Array
  },
  
  createdAt: Timestamp,
  updatedAt: Timestamp
}

// admin/settings
{
  minAIScore: Number,
  signalValidationThreshold: Number,
  maintenanceMode: Boolean,
  apiRateLimit: Number,
  maxUsersPerDay: Number,
  totalUsersActive: Number,
  totalSignalsGenerated: Number,
  totalTradesExecuted: Number,
  updatedAt: Timestamp
}

// analytics/daily/{date}
{
  date: String,           // YYYY-MM-DD
  totalUsers: Number,
  activeUsers: Number,
  totalSignals: Number,
  totalTrades: Number,
  winRate: Number,
  totalProfitLoss: Number,
  topSymbols: Array,
  topIndicators: Array,
  averageScore: Number,
  createdAt: Timestamp
}

// audit_logs/{logId}
{
  logId: String,
  userId: String,
  action: String,
  resource: String,
  details: Object,
  ipAddress: String,
  timestamp: Timestamp,
  status: String // SUCCESS, FAILED
}
