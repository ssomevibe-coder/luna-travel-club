import { records, forumOnlyEntries } from './catalog.js';

export const forumEntries = [
  ...records.filter(entry => entry.forumTopic),
  ...forumOnlyEntries.map(entry => ({ ...entry, forumOnly: true })),
];

export const forumThreads = forumEntries
  .map(({ id, keyword, forumTopic }) => ({ id, keyword, ...forumTopic }));

export function searchForumThreads(query) {
  const term = query.trim();
  return forumThreads.filter(thread => thread.searchable !== false && thread.keyword === term);
}

const discoveryPrefix = 'luna-search-discovery-v1:';
const sessionDiscoveries = new Set();

// The search form records the discovery. Reading a route or restoring browser
// history never grants access on its own.
export function discoverBySearch(query) {
  const keyword = query.trim();
  const entry = records.find(record => record.keyword === keyword);
  if (!entry?.requiresDiscovery) return;
  sessionDiscoveries.add(entry.id);
  try {
    localStorage.setItem(discoveryPrefix + entry.id, '1');
  } catch { /* Keep the discovery in memory for the current visit. */ }
}

export function isDiscovered(entry) {
  if (!entry.requiresDiscovery || sessionDiscoveries.has(entry.id)) return true;
  try {
    return localStorage.getItem(discoveryPrefix + entry.id) === '1';
  } catch {
    return false;
  }
}

export function searchEntries(query) {
  const term = query.trim();
  return records.filter(entry => entry.keyword === term && isDiscovered(entry));
}

