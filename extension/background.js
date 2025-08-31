// background service worker (manifest v3)
// Strategy:
// - create an alarm that fires every minute
// - when the alarm fires, find active tab and increment a local accumulator (chrome.storage.local)
// - every 5 minutes send accumulated durations to backend and clear accumulator

const TICK_SECONDS = 60; // alarm every 1 minute
const SYNC_INTERVAL_MINUTES = 5;
const BACKEND_URL = 'http://localhost:3000/api/track';

async function getActiveDomain() {
  try {
    const tabs = await chrome.tabs.query({active: true, lastFocusedWindow: true});
    if (!tabs || !tabs[0] || !tabs[0].url) return null;
    const url = tabs[0].url;
    if (!url.startsWith('http')) return null;
    try {
      const u = new URL(url);
      return u.hostname.replace('www.', '');
    } catch (e) {
      return null;
    }
  } catch (e) {
    return null;
  }
}

function incAccum(domain, seconds) {
  if (!domain) return;
  chrome.storage.local.get(['accum'], (res) => {
    const accum = res.accum || {};
    accum[domain] = (accum[domain] || 0) + seconds;
    chrome.storage.local.set({accum});
  });
}

// send accumulated entries to backend and then clear them
async function syncToBackend() {
  chrome.storage.local.get(['accum', 'clientId'], async (res) => {
    const accum = res.accum || {};
    const clientId = res.clientId || (Math.random().toString(36).slice(2));
    if (!res.clientId) chrome.storage.local.set({clientId});
    const entries = Object.keys(accum).map(domain => ({domain, duration: accum[domain]}));
    if (entries.length === 0) return;
    try {
      await fetch(BACKEND_URL, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({clientId, entries})
      });
      // clear accum after success
      chrome.storage.local.set({accum: {}});
    } catch (e) {
      // keep accum if network error; will retry next time
      console.error('sync failed', e);
    }
  });
}

// create regular alarm ticks
chrome.alarms.create('tick', {periodInMinutes: 1});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'tick') {
    getActiveDomain().then(domain => {
      if (domain) incAccum(domain, TICK_SECONDS);
    });
  }
});

// create sync alarm
chrome.alarms.create('sync', {periodInMinutes: SYNC_INTERVAL_MINUTES});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'sync') syncToBackend();
});

// try syncing on install/startup
chrome.runtime.onStartup.addListener(() => syncToBackend());
chrome.runtime.onInstalled.addListener(() => syncToBackend());
