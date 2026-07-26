/**
 * ARCHITECTURE.md
 * System Architecture Overview
 */

# System Architecture

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Android App (Frontend)                    │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ UI Layer                                               │  │
│  │ - Dashboard   - Charts   - Trades   - Analytics        │  │
│  └────────────┬───────────────────────────────────────────┘  │
└───────────────┼────────────────────────────────────────────┘
                │ REST/HTTP
┌───────────────┼────────────────────────────────────────────┐
│ Cloud Functions (Node.js)                                   │
│                                                              │
│ ┌──────────────────────────────────────────────────────┐   │
│ │ PART 7: AI Score Engine                             │   │
│ │ - IndicatorResult, ScoreEngine, DecisionEngine      │   │
│ │ - SignalEngine (generates signals)                  │   │
│ └──────────────────────────────────────────────────────┘   │
│                                                              │
│ ┌──────────────────────────────────────────────────────┐   │
│ │ PART 8: Paper Trading Engine                        │   │
│ │ - SignalValidator, RiskManager, TradeSimulator      │   │
│ │ - TrailingStopManager, ProfitLossManager            │   │
│ │ - TradeHistory, NotificationManager                 │   │
│ └──────────────────────────────────────────────────────┘   │
│                                                              │
│ ┌──────────────────────────────────────────────────────┐   │
│ │ PART 9: Admin Panel Backend                         │   │
│ │ - AdminAuthManager, UserManager                     │   │
│ │ - SubscriptionManager, AnalyticsManager             │   │
│ └──────────────────────────────────────────────────────┘   │
└───────────────┬────────────────────────────────────────────┘
                │
        ┌───────┴───────┬──────────────┐
        │               │              │
        ▼               ▼              ▼
┌──────────────┐ ┌─────────────┐ ┌──────────────┐
│  Firestore   │ │ Real-time   │ │ Storage      │
│  Database    │ │ Database    │ │ (Trading     │
│              │ │             │ │  History)    │
│ Collections: │ │             │ │              │
│ - accounts   │ │ Realtime    │ │ Archives:    │
│ - trades     │ │ Updates     │ │ - Trades     │
│ - signals    │ │             │ │ - Reports    │
│ - users      │ │             │ │              │
│ - analytics  │ │             │ │              │
└──────────────┘ └─────────────┘ └──────────────┘
```

---

## Data Flow Diagram

### Trading Signal Generation Flow

```
Market Data (Indicators)
        │
        ▼
┌─────────────────────┐
│ IndicatorResult     │ (Collect indicators)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ ScoreEngine         │ (Calculate AI score 0-100)
│ - Weighted Sum      │
│ - Normalize Values  │
└──────────┬──────────┘
           │
           ├─────────────────────────┐
           │                         │
           ▼                         ▼
      Score        ┌──────────────────────┐
      90-100       │ DecisionEngine       │ (Make decision)
        │          │ - CALL BUY           │
        │          │ - PUT BUY            │
        └─────────▶│ - WAIT               │
                   └────────┬─────────────┘
                            │
                            ▼
                   ┌──────────────────────┐
                   │ Signal               │ (Signal + Confidence)
                   │ { score, decision,   │
                   │   confidence }       │
                   └────────┬─────────────┘
                            │
                            ▼
                   Save to Firestore
                   (signals collection)
                            │
                            ▼
                   ┌──────────────────────┐
                   │ Android App          │ (Display to user)
                   │ AI Score: 92%        │
                   │ Signal: CALL BUY     │
                   │ Confidence: HIGH     │
                   └──────────────────────┘
```

### Paper Trading Flow

```
Signal Received
       │
       ▼
┌─────────────────────────┐
│ SignalValidator         │ (Check criteria)
│ - Score > 85?           │
│ - Confidence >= MEDIUM? │
└──────────┬──────────────┘
           │
       ✓/✗ │
         ┌─┘
         │  ✗ Reject
         ▼
      ┌───────────┐
      │ Discard   │
      └───────────┘
      
         │  ✓ Valid
         ▼
┌─────────────────────────┐
│ RiskManager             │ (Check account status)
│ - Daily loss limit?     │
│ - Max open positions?   │
│ - Available margin?     │
└──────────┬──────────────┘
           │
       ✓/✗ │
         ┌─┘
         │  ✗ Cannot Trade
         ▼
      ┌──────────────────┐
      │ Send Warning     │
      │ Risk Exceeded    │
      └──────────────────┘
      
         │  ✓ Can Trade
         ▼
┌─────────────────────────┐
│ TradeSimulator          │ (Create simulated trade)
│ - Generate Trade ID     │
│ - Set entry/SL/target   │
│ - Status: OPEN          │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ Save to Firestore       │
│ accounts/{userId}/      │
│   trades/{tradeId}      │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ Update P&L Tracking     │ (Track daily stats)
│ - Daily profit/loss     │
│ - Weekly stats          │
│ - Monthly stats         │
└──────────┬──────────────┘
           │
           ▼
┌─────────────────────────┐
│ Create Notification     │ (Alert user)
│ - Trade Opened         │
│ - Status, Entry, SL, TG │
└──────────┬──────────────┘
           │
           ▼
   ┌───────────────────┐
   │ User sees trade   │
   │ in Android app    │
   └───────────────────┘
```

### Trade Monitoring Flow

```
Trade Open (status = "OPEN")
       │
       │ Real-time price updates
       ▼
┌─────────────────────────┐
│ TradeSimulator.update   │ (Update with current price)
│ Track: Current price    │
│        Profit/Loss      │
└──────────┬──────────────┘
           │
    ┌──────┴──────┬────────────┐
    │             │            │
    ▼             ▼            ▼
Target Hit?  SL Hit?  Continue?
    │             │            │
    ✓             ✓            ✓
    │             │            │
    ▼             ▼            ▼
┌─────┐ ┌─────┐  │
│+₹100│ │-₹50 │  └──→ Update...
│ WIN │ │LOSS │     (repeat loop)
└──┬──┘ └──┬──┘
   │       │
   └───┬───┘
       │
       ▼
┌──────────────────────────┐
│ TradeSimulator.close()   │ (Close trade)
│ - Set exitPrice          │
│ - Calculate final P&L    │
│ - Mark: result (WIN/LOSS)│
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│ ProfitLossManager.update │ (Update daily stats)
│ - Add to daily P&L       │
│ - Check daily limit      │
│ - Update account balance │
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│ TradeHistory.add()       │ (Archive trade)
│ Save to tradeHistory     │
│ Calculate metrics        │
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│ Create Notification      │ (Alert user)
│ 🎉 Trade Won +₹100 (0.4%)
│ or                       │
│ ❌ Trade Lost -₹50       │
└──────────┬───────────────┘
           │
           ▼
┌──────────────────────────┐
│ Android App              │
│ Updates Dashboard        │
│ Refreshes Statistics     │
└──────────────────────────┘
```

---

## Database Schema

### Accounts Collection

```
accounts/
├── {userId1}/
│   ├── userId
│   ├── email
│   ├── displayName
│   ├── currentBalance
│   ├── dailyLoss
│   ├── totalTrades
│   ├── profitLossTracking
│   │   ├── daily { profit, loss, trades }
│   │   ├── weekly { ... }
│   │   └── monthly { ... }
│   │
│   ├── trades/ (subcollection)
│   │   ├── TRADE_123456/
│   │   │   ├── tradeId
│   │   │   ├── status
│   │   │   ├── type
│   │   │   ├── entry
│   │   │   ├── stopLoss
│   │   │   ├── target
│   │   │   ├── profit
│   │   │   ├── loss
│   │   │   └── ...
│   │   └── TRADE_234567/
│   │
│   ├── notifications/ (subcollection)
│   │   ├── NOTIF_123/
│   │   │   ├── type
│   │   │   ├── title
│   │   │   ├── body
│   │   │   ├── read
│   │   │   └── ...
│   │   └── ...
│   │
│   └── settings/ (subcollection)
│       └── preferences/
│           ├── minAIScore
│           ├── riskPercent
│           ├── enableNotifications
│           └── ...
│
├── {userId2}/
└── ...
```

### Signals Collection

```
signals/
├── signal_doc_1/
│   ├── aiScore: 92
│   ├── signal: "CALL BUY"
│   ├── confidence: "HIGH"
│   ├── category: "STRONG_CALL"
│   ├── indicators: { ema, rsi, macd, ... }
│   ├── symbol: "NIFTY"
│   ├── timeframe: "15m"
│   └── timestamp
└── ...
```

---

## Security Architecture

```
┌─────────────────────────────────────────────────────┐
│                    User Request                      │
└────────────────────┬────────────────────────────────┘
                     │
                     ▼
            ┌─────────────────┐
            │ Authentication  │ (Firebase Auth)
            │ - Verify Token  │
            │ - Check UID     │
            └────────┬────────┘
                     │
                     ▼
        ┌────────────────────────┐
        │ Authorization Check    │ (Firestore Rules)
        │ - User == UID?         │
        │ - Admin role?          │
        │ - Has permission?      │
        └────────┬───────────────┘
                 │
         ✓/✗     │
      ┌──────────┘
      │
  ✗   ▼
  ├─→ REJECT
  │   403 Forbidden
  │
  ✓   ▼
  └─→ ┌──────────────────────────┐
      │ Data Access Control      │
      │ - Return only user data  │
      │ - Sanitize output        │
      └──────────┬───────────────┘
                 │
                 ▼
        ┌─────────────────────┐
        │ Rate Limiting       │
        │ 100 req/min per user│
        └──────────┬──────────┘
                   │
                   ▼
          ┌─────────────────┐
          │ Return Response │
          └─────────────────┘
```

---

## Admin Panel Architecture

```
┌──────────────────────────────────┐
│    Admin Dashboard (Web/Mobile)   │
└────────────────┬─────────────────┘
                 │
         ┌───────┴─────────┬────────────┐
         │                 │            │
         ▼                 ▼            ▼
    ┌────────┐      ┌─────────┐   ┌──────────┐
    │ Admin  │      │ User    │   │Subscribe │
    │ Login  │      │ Mgmt    │   │ Manager  │
    └────┬───┘      └────┬────┘   └────┬─────┘
         │               │             │
         ▼               ▼             ▼
    ┌────────────────────────────────────────┐
    │    Admin APIs (Protected)              │
    │ - Verify admin token                   │
    │ - Check admin permissions              │
    │ - Rate limit: 500 req/min              │
    └────────────┬─────────────────────────┘
                 │
    ┌────────────┼─────────┬───────────┐
    │            │         │           │
    ▼            ▼         ▼           ▼
┌──────────┐ ┌────────┐ ┌───────┐ ┌─────────┐
│ Firestore│ │ Cloud  │ │Storage│ │Analytics│
│Database  │ │Storage │ │Bucket │ │Engine   │
└──────────┘ └────────┘ └───────┘ └─────────┘
```

---

## Scaling Strategy

### Horizontal Scaling
- Cloud Functions auto-scale
- Firestore handles millions of operations
- Real-time database synchronization

### Vertical Scaling
- Increase function memory (up to 32GB)
- Optimize query indexes
- Implement caching

### Performance Optimization
1. Batch writes for multiple updates
2. Index frequently queried fields
3. Cache common queries
4. Minimize subcollection depth
5. Archive old data

---

## Monitoring & Analytics

```
┌─────────────────────────────────────┐
│  Cloud Functions                     │
│  - Execution time                    │
│  - Memory usage                      │
│  - Error rates                       │
└────────────┬────────────────────────┘
             │
      ┌──────┴──────┐
      │             │
      ▼             ▼
┌───────────┐ ┌─────────────┐
│ Firebase  │ │ Cloud       │
│ Monitoring│ │ Monitoring  │
└──────┬────┘ └────────┬────┘
       │               │
       └───────┬───────┘
               │
               ▼
        ┌──────────────┐
        │ Admin Panel  │
        │ - Dashboards │
        │ - Alerts     │
        │ - Reports    │
        └──────────────┘
```

---

**Architecture Version**: 1.0
**Last Updated**: July 2024
