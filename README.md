// Main README with complete documentation

# 🚀 AI Trading App - Backend Documentation

Complete production-ready Firebase backend for the AI Trading Application.

---

## 📋 Project Structure

```
backend/
├── functions/
│   ├── ai/                           # Part 7: AI Score Engine
│   │   ├── IndicatorResult.js
│   │   ├── ScoreEngine.js
│   │   ├── DecisionEngine.js
│   │   └── SignalEngine.js
│   │
│   ├── paperTrading/                 # Part 8: Paper Trading Engine
│   │   ├── SignalValidator.js
│   │   ├── RiskManager.js
│   │   ├── TradeSimulator.js
│   │   ├── TrailingStopManager.js
│   │   ├── ProfitLossManager.js
│   │   ├── TradeHistory.js
│   │   └── NotificationManager.js
│   │
│   ├── admin/                        # Part 9: Admin Panel Backend
│   │   ├── AdminAuthManager.js
│   │   ├── UserManager.js
│   │   ├── SubscriptionManager.js
│   │   ├── AnalyticsManager.js
│   │   └── AdminAPIs.js
│   │
│   ├── index.js                      # Main Cloud Functions entry point
│   └── package.json
│
├── firestore/
│   ├── rules/
│   │   └── firestore.rules           # Security rules
│   └── firestore-schema.md           # Database structure
│
├── android/
│   └── models/
│       └── Models.kt                 # Android data classes
│
└── README.md                         # This file
```

---

## 🎯 PART 7 - AI SCORE ENGINE

### Overview
Converts technical indicators into AI trading signals with confidence levels.

### Modules

#### `IndicatorResult.js`
Holds all indicator values with validation.

```javascript
const indicator = new IndicatorResult();
indicator.ema = 50;
indicator.rsi = 65;
indicator.macd = 10;
// ... set all indicators
```

**Score Range:**
- **90-100**: STRONG CALL (Green) 🟢
- **70-89**: MODERATE CALL 🟢
- **60-69**: WEAK CALL 🟡
- **40-59**: NEUTRAL 🟡
- **30-39**: WEAK PUT 🟠
- **10-29**: MODERATE PUT 🔴
- **0-9**: STRONG PUT 🔴

#### `ScoreEngine.js`
Calculates AI score with weighted indicators.

```javascript
const scoreEngine = new ScoreEngine();
const score = scoreEngine.calculate(indicator);
// Returns: 0-100

const category = scoreEngine.getCategory(score);
// Returns: STRONG_CALL, MODERATE_CALL, etc.

const confidence = scoreEngine.getConfidence(indicator);
// Returns: HIGH, MEDIUM, LOW
```

**Weighted Indicators:**
- Price Action: 1.2x (highest priority)
- Market Structure: 1.2x
- Retest: 1.1x
- Equal weight: EMA, RSI, MACD, VWAP, Support/Resistance
- Lower weight: Volume, ATR, Gap, News

#### `DecisionEngine.js`
Converts score to trading decision.

```javascript
const decisionEngine = new DecisionEngine();
const decision = decisionEngine.decide(score);
// Returns: "CALL BUY", "PUT BUY", "WAIT"
```

#### `SignalEngine.js`
Combines score and decision engines.

```javascript
const { generateSignal, generateSignalWithLevels } = require("./ai/SignalEngine");

// Generate basic signal
const signal = generateSignal(indicator);
// Returns: { aiScore, signal, confidence, category, color, shouldTrade }

// Generate signal with trade levels
const signalWithLevels = generateSignalWithLevels(indicator, priceInfo);
// Returns: { aiScore, signal, tradeLevel: { entry, stopLoss, target } }
```

### API Endpoints

```http
POST /generateAISignal
Body: IndicatorResult object
Response: { aiScore, signal, confidence, category, color, shouldTrade }

POST /generateSignalWithLevels
Body: { indicators: IndicatorResult, priceInfo: { currentPrice, atr } }
Response: { aiScore, signal, tradeLevel }
```

---

## 🎲 PART 8 - PAPER TRADING ENGINE

### Overview
Safe paper trading simulation with risk management, trailing stops, and P&L tracking.

### Modules

#### `SignalValidator.js`
Validates signals meet criteria before trading.

```javascript
const validator = new SignalValidator();
const result = validator.validate(signal, {
  minScore: 85,
  minConfidence: "MEDIUM",
  allowWait: false
});
// Returns: { isValid, errors, warnings }
```

#### `RiskManager.js`
Manages risk limits and position sizing.

```javascript
const riskManager = new RiskManager();

// Check if can trade
const canTrade = riskManager.canTrade(account);
// Returns: { canTrade, reasons, risk, accountHealth }

// Calculate position size
const size = riskManager.calculatePositionSize({
  accountBalance: 100000,
  riskPercent: 1,
  entryPrice: 25250,
  stopLoss: 25150
});
// Returns: { quantity, maxLossAtSL, riskAmount }
```

**Risk Levels:** LOW, MEDIUM, HIGH
**Risk Assessment:** Based on daily loss %, trades used, open positions

#### `TradeSimulator.js`
Simulates trades without real broker execution.

```javascript
const simulator = new TradeSimulator();

// Create simulated trade
const trade = simulator.simulate(signal, tradeParams);
// Returns: { tradeId, status, type, entry, stopLoss, target, ... }

// Update with current price
const updated = simulator.updateTrade(trade, currentPrice);

// Close trade
const closed = simulator.closeTrade(trade, exitPrice, "STOPPED_OUT");
// Returns: Closed trade with profit/loss

// Get statistics
const stats = simulator.getTradeStats(closedTrades);
// Returns: { totalTrades, wins, losses, winRate, profitFactor, ... }
```

**Trade Status:** OPEN, CLOSED
**Trade Type:** CALL, PUT
**Close Reason:** TARGET_HIT, STOPPED_OUT, MANUAL

#### `TrailingStopManager.js`
Manages trailing stop loss for trades.

```javascript
const trailManager = new TrailingStopManager();

// Initialize trailing stop
let trade = trailManager.initializeTrailingStop(trade, 50, false);
// trailAmount: 50 points, isPercent: false

// Update on new price
trade = trailManager.updateTrailingStop(trade, currentPrice);

// Check if hit
const result = trailManager.checkTrailingStop(trade, currentPrice);
// Returns: { stopTriggered, reason, exitPrice }

// Move to break-even
trade = trailManager.moveToBreakEven(trade, 500, currentPrice);
// Moves SL to BE when profit >= 500
```

#### `ProfitLossManager.js`
Tracks daily/weekly/monthly P&L with limits.

```javascript
const plManager = new ProfitLossManager();

// Initialize account
account = plManager.initializeAccount(account);

// Update after trade
account = plManager.updateProfitLoss(account, closedTrade);

// Check daily profit target
const profit = plManager.isDailyProfitTargetReached(account, 10000);
// Returns: { reached, currentProfit, remaining }

// Check daily loss limit
const loss = plManager.isDailyLossExceeded(account, 5000);
// Returns: { exceeded, currentLoss, remaining }

// Get period summary
const summary = plManager.getPeriodSummary(account, "daily");
// Returns: { totalTrades, wins, losses, winRate, netProfit, profitFactor }

// Reset daily at end of day
account = plManager.resetDailyProfitLoss(account);
```

#### `TradeHistory.js`
Manages trade history and performance metrics.

```javascript
const history = new TradeHistory();

// Get metrics
const metrics = history.calculateMetrics(closedTrades);
// Returns: { totalTrades, winRate, profitFactor, expectancy, ... }

// Get winning trades
const winners = history.getWinningTrades(trades);

// Get best streak
const streak = history.getLongestWinStreak(trades);
// Returns: { winStreak, startTrade, endTrade }

// Export to CSV
const csv = history.exportToCSV(trades);
```

**Metrics Include:**
- Win Rate, Profit Factor, Risk-Reward Ratio
- Expectancy (Average Win - Avg Loss%)
- Consecutive Wins/Losses
- Best Trading Hour

#### `NotificationManager.js`
Creates notifications for signals and trades.

```javascript
const notifManager = new NotificationManager();

// Signal notification
const notif = notifManager.createSignalNotification(signal);

// Trade opened
const tradeNotif = notifManager.createTradeOpenedNotification(trade);

// Trade closed
const closeNotif = notifManager.createTradeClosedNotification(closedTrade);

// Daily stats
const statsNotif = notifManager.createDailyStatsNotification(stats);

// Risk warning
const warningNotif = notifManager.createRiskWarningNotification(warning);
```

**Notification Types:**
- SIGNAL, TRADE_OPENED, TRADE_CLOSED, DAILY_STATS, RISK_WARNING, DAILY_LOSS_WARNING

**Priority Levels:** CRITICAL, HIGH, MEDIUM, LOW

### API Endpoints

```http
POST /validateSignal
Body: { signal, options }
Response: { isValid, errors, warnings }

POST /checkRisk
Body: { userId }
Response: { canTrade, reasons, risk, recommendations, accountHealth }

POST /executePaperTrade
Body: { userId, signal, tradeParams }
Response: { success, trade, message }

GET /getDailyStats?userId=xxx
Response: { totalTrades, wins, losses, winRate, netProfit }

GET /getTradeHistory?userId=xxx&days=30
Response: { trades, metrics, count }

GET /getNotifications?userId=xxx&limit=20
Response: { notifications, unreadCount }
```

---

## 👨‍💼 PART 9 - ADMIN PANEL BACKEND

### Overview
Complete admin dashboard for user management, subscriptions, and analytics.

### Modules

#### `AdminAuthManager.js`
Admin authentication and authorization.

```javascript
const authManager = new AdminAuthManager();

// Verify credentials
const session = await authManager.verifyAdmin({ email, password });

// Validate token
const validation = authManager.validateAdminToken(token);

// Check permission
const hasPermission = authManager.hasPermission(token, "manage_users");
```

**Admin Roles & Permissions:**
- **SUPER_ADMIN**: All permissions
- **ADMIN**: manage_users, manage_subscriptions, view_analytics, manage_signals
- **MODERATOR**: manage_users, view_analytics
- **SUPPORT**: view_analytics, manage_support_tickets

#### `UserManager.js`
User account management.

```javascript
const userManager = new UserManager();

// Get all users with pagination
const users = await userManager.getUsers({ page: 1, limit: 50, searchQuery: "" });

// Get user details
const user = await userManager.getUserDetails(userId);

// Update user
const result = await userManager.updateUser(userId, updates);

// Suspend/reactivate user
await userManager.suspendUser(userId, reason);
await userManager.reactivateUser(userId);

// Delete user
await userManager.deleteUser(userId);

// Get user trading stats
const stats = await userManager.getUserTradingStats(userId);

// Export user data (GDPR)
const export = await userManager.exportUserData(userId);
```

#### `SubscriptionManager.js`
Subscription and billing management.

```javascript
const subManager = new SubscriptionManager();

// Get available plans
const plans = SubscriptionManager.getPlans();
// FREE, BASIC, PRO, ELITE

// Get subscription stats
const stats = await subManager.getSubscriptionStats();
// totalActiveSubscriptions, MRR, ARPU, churnRate

// Get revenue analytics
const revenue = await subManager.getRevenueAnalytics({
  startDate, endDate, groupBy: "daily"
});

// Get failed payments
const failed = await subManager.getFailedPayments();

// Process refund
const refund = await subManager.processRefund(paymentId, amount, reason);
```

**Plans:**
- **FREE**: 10 signals/day, 20 trades max, 2 open positions
- **BASIC**: 100 signals/day, 100 trades max, 5 open positions (₹299/month)
- **PRO**: Unlimited signals, unlimited trades, 20 open positions (₹999/month)
- **ELITE**: Everything + dedicated manager (₹2499/month)

#### `AnalyticsManager.js`
Analytics and reporting.

```javascript
const analyticsManager = new AnalyticsManager();

// Dashboard
const dashboard = await analyticsManager.getDashboardAnalytics();

// Trading analytics
const trading = await analyticsManager.getTradingAnalytics({
  startDate, endDate, groupBy: "daily"
});

// Signal analytics
const signals = await analyticsManager.getSignalAnalytics();

// User engagement
const engagement = await analyticsManager.getUserEngagementAnalytics();

// System health
const health = await analyticsManager.getSystemHealthMetrics();

// Generate report
const report = await analyticsManager.generateReport({
  type: "summary", startDate, endDate, format: "pdf"
});
```

### Admin API Endpoints

```http
# Authentication
POST /admin/login
Body: { email, password }

POST /admin/validateToken
Body: { token }

# User Management
GET /admin/users?page=1&limit=50
GET /admin/users/{userId}
PUT /admin/users/{userId}
POST /admin/users/{userId}/suspend
DELETE /admin/users/{userId}

# Subscriptions
GET /admin/subscriptions/plans
GET /admin/subscriptions/stats
GET /admin/subscriptions/revenue?startDate=...&endDate=...

# Analytics
GET /admin/analytics/dashboard
GET /admin/analytics/trading
GET /admin/analytics/signals
GET /admin/analytics/engagement
GET /admin/analytics/system-health
```

---

## 🗄️ Firestore Database Structure

### Collections

#### `accounts/{userId}` - Trading accounts
```
- userId, email, displayName
- currentBalance, dailyLoss, totalTrades
- profitLossTracking { daily, weekly, monthly }
```

#### `accounts/{userId}/trades/{tradeId}` - Individual trades
```
- status (OPEN, CLOSED)
- type (CALL, PUT)
- entry, stopLoss, target, quantity
- profit, loss, profitLossPercent
- entryTime, exitTime, closeReason
```

#### `accounts/{userId}/notifications/{notificationId}` - Notifications
```
- type (SIGNAL, TRADE_OPENED, TRADE_CLOSED, etc.)
- title, body, color, priority
- read (boolean)
- createdAt, readAt
```

#### `paper_trades/{tradeId}` - Global trades (for analytics)
#### `users/{userId}` - User profiles
#### `admin/*` - Admin-only collections

### Security Rules
- Users can only access their own data
- Admins can access everything within their permissions
- All write operations by users are restricted

---

## 🔐 Security

### Firestore Rules
- Authentication required for all collections
- Users can read/write only their own data
- Admins protected by permission system
- Rate limiting on API endpoints

### Best Practices
1. Always validate token in admin endpoints
2. Check user permissions before returning data
3. Sanitize user input
4. Use HTTPS for all API calls
5. Implement API rate limiting
6. Log all admin actions
7. Use environment variables for secrets

---

## 📱 Android Integration

### Models Available
- `AiSignal`, `SignalWithLevels`, `TradeLevel`
- `PaperTrade`, `TrailingStop`
- `TradingAccount`, `ProfitLossTracking`
- `DailyStatistics`, `AppNotification`
- `SignalValidation`, `RiskCheckResult`

### Example Usage (Kotlin)
```kotlin
// Generate signal
val response = apiClient.post<AiSignal>("/generateAISignal", indicatorValues)
val signal = response.data

// Execute paper trade
val tradeResponse = apiClient.post<ApiResponse<PaperTrade>>(
  "/executePaperTrade",
  mapOf("userId" to userId, "signal" to signal, "tradeParams" to tradeParams)
)

// Get daily stats
val stats = apiClient.get<DailyStatistics>("/getDailyStats?userId=$userId")
```

---

## 🚀 Deployment

### Firebase Setup
```bash
npm install -g firebase-tools
firebase login
firebase init functions
npm install
firebase deploy --only functions
```

### Environment Variables
```
FIREBASE_API_KEY=xxx
FIREBASE_PROJECT_ID=xxx
JWT_SECRET=xxx
ADMIN_EMAIL_DOMAIN=xxx
```

---

## 📊 Monitoring

### Key Metrics
- API uptime and response time
- Error rates by endpoint
- Active users and sessions
- Daily signal generation count
- Win rate and P&L trends

### Logging
- All trades logged to Firestore
- All admin actions audited
- API errors logged with timestamps
- User activities tracked

---

## 🎓 Integration Checklist

- [ ] Set up Firebase project
- [ ] Deploy Cloud Functions
- [ ] Configure Firestore rules
- [ ] Create admin users
- [ ] Set up payment gateway (for subscriptions)
- [ ] Configure email notifications
- [ ] Set up analytics tracking
- [ ] Deploy Android app with API integration
- [ ] Test all APIs
- [ ] Set up monitoring and alerts

---

## 📞 Support

For issues or questions, refer to:
- Firestore documentation: https://firebase.google.com/docs/firestore
- Cloud Functions: https://firebase.google.com/docs/functions
- Android integration: Check Models.kt for all data classes

---

**Status**: ✅ Part 7 & 8 Complete | Part 9 Ready to Implement
