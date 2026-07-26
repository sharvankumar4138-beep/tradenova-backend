/**
 * MarketTiming.js
 * NSE Market Hours & Holiday Management
 *
 * NSE Schedule:
 * Pre-open: 09:00 - 09:15
 * Live trading: 09:15 - 15:30
 * Post-market: 15:30 - 16:00
 */

const admin = require("firebase-admin");

class MarketTiming {
  static holidayCache = {};
  static holidayCachePromise = null;

  /**
   * Initialize holiday cache from Firestore collection: market_holidays
   */
  static async initializeHolidayCache() {
    if (this.holidayCachePromise) {
      return this.holidayCachePromise;
    }

    this.holidayCachePromise = (async () => {
      try {
        if (!admin.apps.length) {
          admin.initializeApp();
        }

        const db = admin.firestore();
        const snapshot = await db.collection("market_holidays").where("marketClosed", "==", true).get();

        const holidays = {};
        snapshot.forEach((doc) => {
          const data = doc.data() || {};
          holidays[doc.id] = {
            name: data.name || "Market Holiday",
            marketClosed: data.marketClosed !== false,
            source: "firestore"
          };
        });

        this.holidayCache = holidays;
        return holidays;
      } catch (error) {
        console.error("[MarketTiming] Failed to load holidays from Firestore:", error.message);
        this.holidayCache = {};
        return this.holidayCache;
      } finally {
        this.holidayCachePromise = null;
      }
    })();

    return this.holidayCachePromise;
  }

  /**
   * Get holiday info for a specific date from Firestore cache
   * @param {Date} date
   * @returns {Object|null}
   */
  static async getHolidayInfoForDate(date = new Date()) {
    await this.initializeHolidayCache();
    const dateKey = this.toDateKey(date);
    return this.holidayCache[dateKey] || null;
  }

  /**
   * Synchronous holiday lookup using loaded cache only
   * @param {Date} date
   * @returns {Object|null}
   */
  static getHolidayInfoForDateSync(date = new Date()) {
    const dateKey = this.toDateKey(date);
    return this.holidayCache[dateKey] || null;
  }

  /**
   * Normalize date to YYYY-MM-DD
   * @param {Date|string} date
   * @returns {string}
   */
  static toDateKey(date) {
    const resolvedDate = date instanceof Date ? date : new Date(date);
    return resolvedDate.toISOString().split("T")[0];
  }

  /**
   * Check if market is currently open
   * @param {Date} date - Optional date
   * @param {Object|null} holidayInfo - Optional holiday info
   * @returns {Object} Market status
   */
  static isMarketOpen(date = new Date(), holidayInfo = null) {
    const now = date instanceof Date ? date : new Date(date);
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const day = now.getDay();
    const timeInMinutes = hours * 60 + minutes;
    const marketOpenTime = 9 * 60 + 15;
    const marketCloseTime = 15 * 60 + 30;

    const resolvedHoliday = holidayInfo || this.getHolidayInfoForDateSync(now);

    const result = {
      isOpen: false,
      currentTime: now.toISOString(),
      reason: null,
      nextOpenTime: null,
      timeToOpen: null,
      timeToClose: null,
      holidayName: null,
      holidayDate: null
    };

    if (day === 0 || day === 6) {
      result.reason = "WEEKEND";
      result.nextOpenTime = this.getNextMarketOpenTime(now);
      return result;
    }

    if (resolvedHoliday) {
      result.reason = "HOLIDAY";
      result.holidayName = resolvedHoliday.name;
      result.holidayDate = this.toDateKey(now);
      result.nextOpenTime = this.getNextMarketOpenTime(now);
      return result;
    }

    if (timeInMinutes < marketOpenTime) {
      result.reason = "MARKET_NOT_OPENED";
      result.nextOpenTime = new Date(now.getTime());
      result.nextOpenTime.setHours(9, 15, 0, 0);
      result.timeToOpen = marketOpenTime - timeInMinutes;
      return result;
    }

    if (timeInMinutes > marketCloseTime) {
      result.reason = "MARKET_CLOSED";
      result.nextOpenTime = this.getNextMarketOpenTime(now);
      return result;
    }

    result.isOpen = true;
    result.reason = "MARKET_OPEN";
    result.timeToClose = marketCloseTime - timeInMinutes;
    return result;
  }

  /**
   * Check if date is NSE holiday using Firestore cache
   * @param {Date} date
   * @returns {boolean}
   */
  static async isHoliday(date = new Date()) {
    const holidayInfo = await this.getHolidayInfoForDate(date);
    return Boolean(holidayInfo);
  }

  /**
   * Get next market open time
   * @param {Date} date - Starting date
   * @returns {Date} Next market open time
   */
  static getNextMarketOpenTime(date = new Date()) {
    const next = new Date(date);

    if (date.getHours() > 15 || (date.getHours() === 15 && date.getMinutes() > 30)) {
      next.setDate(next.getDate() + 1);
    }

    while (true) {
      const day = next.getDay();
      if (day === 0 || day === 6) {
        next.setDate(next.getDate() + 1);
        continue;
      }

      const holidayInfo = this.getHolidayInfoForDateSync(next);
      if (holidayInfo) {
        next.setDate(next.getDate() + 1);
        continue;
      }

      break;
    }

    next.setHours(9, 15, 0, 0);
    return next;
  }

  /**
   * Get market phase
   * @param {Date} date
   * @param {Object|null} holidayInfo
   * @returns {string} PREOPEN, LIVE, POSTMARKET, CLOSED
   */
  static getMarketPhase(date = new Date(), holidayInfo = null) {
    const now = date instanceof Date ? date : new Date(date);
    const resolvedHoliday = holidayInfo || this.getHolidayInfoForDateSync(now);

    if (resolvedHoliday || now.getDay() === 0 || now.getDay() === 6) {
      return "CLOSED";
    }

    const hours = now.getHours();
    const minutes = now.getMinutes();
    const timeInMinutes = hours * 60 + minutes;

    const preOpenStart = 9 * 60;
    const liveStart = 9 * 60 + 15;
    const liveEnd = 15 * 60 + 30;
    const postMarketEnd = 16 * 60;

    if (timeInMinutes >= preOpenStart && timeInMinutes < liveStart) {
      return "PREOPEN";
    }
    if (timeInMinutes >= liveStart && timeInMinutes < liveEnd) {
      return "LIVE";
    }
    if (timeInMinutes >= liveEnd && timeInMinutes < postMarketEnd) {
      return "POSTMARKET";
    }
    return "CLOSED";
  }

  /**
   * Get market status with detailed info
   * @returns {Object} Detailed market status
   */
  static getMarketStatus() {
    const now = new Date();
    const holidayInfo = this.getHolidayInfoForDateSync(now);
    const marketStatus = this.isMarketOpen(now, holidayInfo);
    const phase = this.getMarketPhase(now, holidayInfo);

    return {
      isOpen: marketStatus.isOpen,
      phase: phase,
      reason: marketStatus.reason,
      currentTime: marketStatus.currentTime,
      dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][now.getDay()],
      isWeekend: now.getDay() === 0 || now.getDay() === 6,
      isHoliday: Boolean(holidayInfo),
      holidayName: marketStatus.holidayName,
      holidayDate: marketStatus.holidayDate,
      timeToOpen: marketStatus.timeToOpen,
      timeToClose: marketStatus.timeToClose,
      nextOpenTime: marketStatus.nextOpenTime,
      marketActions: this.getRecommendedActions(phase)
    };
  }

  /**
   * Async version for Cloud Functions / API routes
   * @param {Date} date
   * @returns {Promise<Object>}
   */
  static async getMarketStatusAsync(date = new Date()) {
    const holidayInfo = await this.getHolidayInfoForDate(date);
    const marketStatus = this.isMarketOpen(date, holidayInfo);
    const phase = this.getMarketPhase(date, holidayInfo);

    return {
      isOpen: marketStatus.isOpen,
      phase: phase,
      reason: marketStatus.reason,
      currentTime: marketStatus.currentTime,
      dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][date.getDay()],
      isWeekend: date.getDay() === 0 || date.getDay() === 6,
      isHoliday: Boolean(holidayInfo),
      holidayName: marketStatus.holidayName,
      holidayDate: marketStatus.holidayDate,
      timeToOpen: marketStatus.timeToOpen,
      timeToClose: marketStatus.timeToClose,
      nextOpenTime: marketStatus.nextOpenTime,
      marketActions: this.getRecommendedActions(phase)
    };
  }

  /**
   * Get recommended backend actions based on market phase
   * @param {string} phase - Market phase
   * @returns {Object} Recommended actions
   */
  static getRecommendedActions(phase) {
    const actions = {
      PREOPEN: {
        fetchLiveData: false,
        calculateIndicators: false,
        generateSignals: false,
        processOrders: false,
        backgroundTasks: true,
        description: "Pre-market: Prepare system, check connections"
      },
      LIVE: {
        fetchLiveData: true,
        calculateIndicators: true,
        generateSignals: true,
        processOrders: true,
        backgroundTasks: false,
        description: "Live market: Full signal generation & trading"
      },
      POSTMARKET: {
        fetchLiveData: false,
        calculateIndicators: false,
        generateSignals: false,
        processOrders: false,
        backgroundTasks: true,
        description: "Post-market: Generate reports, analytics"
      },
      CLOSED: {
        fetchLiveData: false,
        calculateIndicators: false,
        generateSignals: false,
        processOrders: false,
        backgroundTasks: true,
        description: "Market closed: Maintenance, cleanup, background jobs"
      }
    };

    return actions[phase] || actions.CLOSED;
  }

  /**
   * Check if should fetch live data
   * @returns {boolean}
   */
  static shouldFetchLiveData() {
    return this.getMarketPhase() === "LIVE";
  }

  /**
   * Check if should generate signals
   * @returns {boolean}
   */
  static shouldGenerateSignals() {
    return this.getMarketPhase() === "LIVE";
  }

  /**
   * Check if should process orders
   * @returns {boolean}
   */
  static shouldProcessOrders() {
    return this.getMarketPhase() === "LIVE";
  }

  /**
   * Get time until market close (in minutes)
   * @returns {number|null} Minutes remaining, or null if market closed
   */
  static getMinutesUntilClose() {
    const status = this.isMarketOpen();
    if (!status.isOpen) return null;
    return status.timeToClose;
  }

  /**
   * Get time until market opens (in minutes)
   * @returns {number|null} Minutes remaining, or null if market is open
   */
  static getMinutesUntilOpen() {
    const status = this.isMarketOpen();
    if (status.isOpen) return null;
    return status.timeToOpen;
  }

  /**
   * Get all holidays for a year
   * @param {number} year - Year
   * @returns {Array} Holidays in that year
   */
  static getHolidaysByYear(year) {
    const yearStr = year.toString();
    return Object.keys(this.holidayCache).filter((date) => date.startsWith(yearStr));
  }
}

module.exports = MarketTiming;
