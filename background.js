let activeTab = null;
let startTime = null;
let siteData = {};

chrome.tabs.onActivated.addListener(activeInfo => {
  trackTime();
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    activeTab = new URL(tab.url).hostname;
    startTime = Date.now();
  });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (tab.active && changeInfo.status === "complete") {
    trackTime();
    activeTab = new URL(tab.url).hostname;
    startTime = Date.now();
  }
});

function trackTime() {
  if (activeTab && startTime) {
    let duration = (Date.now() - startTime) / 1000;
    siteData[activeTab] = (siteData[activeTab] || 0) + duration;
    chrome.storage.local.set({ siteData });
  }
}
