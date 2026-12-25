/* ==========================================================================
   AGEVERSE — LocalStorage Persistence Layer
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'ageverse_data_v1';

  const DEFAULT_STATE = {
    profile: {
      name: 'Explorer',
      dob: '',
      birthTime: '00:00',
      leapRule: 'feb28'
    },
    settings: {
      theme: 'dark',
      animations: true,
      autoNotify: true
    },
    reminders: [],
    notifiedMap: {}
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function generateId() {
    return 'rem_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  /**
   * Read and sanitize persisted state from LocalStorage.
   */
  function load() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
        notifiedMap: parsed.notifiedMap && typeof parsed.notifiedMap === 'object' ? parsed.notifiedMap : {}
      };
    } catch (err) {
      console.warn('AGEVERSE: Could not read LocalStorage, using defaults.', err);
      return cloneDefaults();
    }
  }

  /**
   * Save entire state object to LocalStorage safely.
   */
  function save(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.warn('AGEVERSE: Could not write to LocalStorage.', err);
      return false;
    }
  }

  /**
   * Wipe all AGEVERSE data from LocalStorage and return clean defaults.
   */
  function clear() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.warn('AGEVERSE: Could not clear LocalStorage.', err);
    }
    return cloneDefaults();
  }

  global.Ageverse = global.Ageverse || {};
  global.Ageverse.storage = {
    STORAGE_KEY,
    DEFAULT_STATE,
    load,
    save,
    clear,
    generateId
  };
})(window);
