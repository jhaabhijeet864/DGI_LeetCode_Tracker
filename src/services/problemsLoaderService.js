/**
 * ⚡ Problems Loader & IndexedDB Cache Service
 * Loads the normalized compact dataset (`problems-compact.json`, ~85% smaller than `problems.json`),
 * hydrates it into the standard `problemsMap` structure in memory, and caches the compact payload
 * in IndexedDB so subsequent page loads require zero large network transfers.
 */

const IDB_NAME = 'dgi_leetcode_tracker_db';
const IDB_STORE = 'datasets';
const IDB_KEY = 'problems_compact_v2';
const CODE_TO_DIFF = ['EASY', 'MEDIUM', 'HARD'];

let inMemoryProblemsMap = null;
let inFlightPromise = null;

/**
 * Pure function to hydrate normalized compact payload into full `problemsMap`
 * Shape of compactPayload:
 *   v: '2.0',
 *   t: string[] (topic names),
 *   p: { [problemId]: [title, diffCode, acceptanceRate, customLink, topicIndices[]] },
 *   c: { [companyId]: { [period]: [[problemId, frequency], ...] } }
 */
export function expandCompactProblems(compactPayload) {
  if (!compactPayload || !compactPayload.p || !compactPayload.c) {
    return null;
  }

  const topicsList = Array.isArray(compactPayload.t) ? compactPayload.t : [];
  const problemsDict = compactPayload.p;
  const companiesDict = compactPayload.c;

  // Pre-build shared base metadata objects per unique problem ID to minimize memory allocation
  const baseProblemMeta = {};
  for (const [id, tuple] of Object.entries(problemsDict)) {
    const [title, diffCode, acceptanceRate, customLink, topicIndices] = tuple;
    baseProblemMeta[id] = {
      id,
      title,
      difficulty: CODE_TO_DIFF[diffCode] || 'MEDIUM',
      acceptanceRate: Number(acceptanceRate) || 0,
      link: customLink || `https://leetcode.com/problems/${id}`,
      topics: Array.isArray(topicIndices) ? topicIndices.map(idx => topicsList[idx]).filter(Boolean) : []
    };
  }

  const expandedMap = {};
  const periods = ['30d', '3m', '6m', 'more_6m', 'all'];

  for (const [companyId, compPeriods] of Object.entries(companiesDict)) {
    const hydratedPeriods = {
      '30d': [],
      '3m': [],
      '6m': [],
      'more_6m': [],
      'all': []
    };

    for (const periodKey of periods) {
      const tupleList = compPeriods[periodKey];
      if (Array.isArray(tupleList) && tupleList.length > 0) {
        hydratedPeriods[periodKey] = tupleList.map(([probId, freq]) => {
          const base = baseProblemMeta[probId];
          if (!base) {
            return {
              id: probId,
              title: probId,
              difficulty: 'MEDIUM',
              frequency: Number(freq) || 0,
              acceptanceRate: 50,
              link: `https://leetcode.com/problems/${probId}`,
              topics: []
            };
          }
          return {
            id: base.id,
            title: base.title,
            difficulty: base.difficulty,
            frequency: Number(freq) || 0,
            acceptanceRate: base.acceptanceRate,
            link: base.link,
            topics: base.topics
          };
        });
      }
    }

    expandedMap[companyId] = hydratedPeriods;
  }

  return expandedMap;
}

function readFromIndexedDB() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = (e) => {
        try {
          const db = e.target.result;
          const tx = db.transaction(IDB_STORE, 'readonly');
          const store = tx.objectStore(IDB_STORE);
          const getReq = store.get(IDB_KEY);
          getReq.onsuccess = () => resolve(getReq.result || null);
          getReq.onerror = () => resolve(null);
        } catch (err) {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
}

function writeToIndexedDB(compactData) {
  if (typeof indexedDB === 'undefined' || !compactData) return;
  try {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = (e) => {
      try {
        const db = e.target.result;
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.put(compactData, IDB_KEY);
      } catch (err) {}
    };
  } catch (e) {}
}

export async function loadProblemsDataset() {
  if (inMemoryProblemsMap) {
    return inMemoryProblemsMap;
  }
  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = (async () => {
    // 1. Check IndexedDB cache first for instant startup
    const cachedCompact = await readFromIndexedDB();
    if (cachedCompact && cachedCompact.v === '2.0') {
      const expanded = expandCompactProblems(cachedCompact);
      if (expanded) {
        inMemoryProblemsMap = expanded;

        // Background cache revalidation: verify build revision without blocking initial render
        fetch('./data/problems-compact.json')
          .then(res => res.ok ? res.json() : null)
          .then(freshCompact => {
            if (freshCompact && freshCompact.rev && freshCompact.rev !== cachedCompact.rev) {
              writeToIndexedDB(freshCompact);
              const freshExpanded = expandCompactProblems(freshCompact);
              if (freshExpanded) {
                inMemoryProblemsMap = freshExpanded;
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('dgi_problems_dataset_reloaded'));
                }
              }
            }
          })
          .catch(() => {});

        return expanded;
      }
    }

    // 2. Fetch normalized compact dataset (~85% smaller than raw problems.json)
    try {
      const res = await fetch('./data/problems-compact.json');
      if (res.ok) {
        const compactJson = await res.json();
        const expanded = expandCompactProblems(compactJson);
        if (expanded) {
          inMemoryProblemsMap = expanded;
          writeToIndexedDB(compactJson);
          return expanded;
        }
      }
    } catch (e) {
      // Fallback to legacy problems.json below
    }

    // 3. Fallback to legacy problems.json
    const fallbackRes = await fetch('./data/problems.json');
    if (!fallbackRes.ok) {
      throw new Error(`HTTP ${fallbackRes.status} loading problems dataset`);
    }
    const fullData = await fallbackRes.json();
    inMemoryProblemsMap = fullData;
    return fullData;
  })();

  try {
    return await inFlightPromise;
  } finally {
    inFlightPromise = null;
  }
}
