import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPO_PATH = path.resolve(__dirname, '../resources/company-problems');
const SRC_OUTPUT_DIR = path.resolve(__dirname, '../src/data');
const PUBLIC_OUTPUT_DIR = path.resolve(__dirname, '../public/data');

// Domain Map for High-Quality Company Logos
const DOMAIN_MAP = {
  'Google': 'google.com',
  'Meta': 'meta.com',
  'Amazon': 'amazon.com',
  'Apple': 'apple.com',
  'Netflix': 'netflix.com',
  'Microsoft': 'microsoft.com',
  'Adobe': 'adobe.com',
  'Salesforce': 'salesforce.com',
  'Oracle': 'oracle.com',
  'IBM': 'ibm.com',
  'Nvidia': 'nvidia.com',
  'Intel': 'intel.com',
  'Cisco': 'cisco.com',
  'Uber': 'uber.com',
  'Airbnb': 'airbnb.com',
  'Lyft': 'lyft.com',
  'Snap': 'snapchat.com',
  'Pinterest': 'pinterest.com',
  'LinkedIn': 'linkedin.com',
  'Spotify': 'spotify.com',
  'PayPal': 'paypal.com',
  'Stripe': 'stripe.com',
  'Block': 'block.xyz',
  'DoorDash': 'doordash.com',
  'Snowflake': 'snowflake.com',
  'Databricks': 'databricks.com',
  'Palantir Technologies': 'palantir.com',
  'Atlassian': 'atlassian.com',
  'Twilio': 'twilio.com',
  'Zoom': 'zoom.us',
  'Citadel': 'citadel.com',
  'Jane Street': 'janestreet.com',
  'Two Sigma': 'twosigma.com',
  'Optiver': 'optiver.com',
  'DE Shaw': 'deshaw.com',
  'Point72': 'point72.com',
  'Millennium': 'mlp.com',
  'Akuna Capital': 'akunacapital.com',
  'Robinhood': 'robinhood.com',
  'Coinbase': 'coinbase.com',
  'Affirm': 'affirm.com',
  'Brex': 'brex.com',
  'Razorpay': 'razorpay.com',
  'CRED': 'cred.club',
  'PhonePe': 'phonepe.com',
  'Paytm': 'paytm.com',
  'Swiggy': 'swiggy.com',
  'Zomato': 'zomato.com',
  'Zepto': 'zeptonow.com',
  'blinkit': 'blinkit.com',
  'Flipkart': 'flipkart.com',
  'Meesho': 'meesho.com',
  'OpenAI': 'openai.com',
  'Scale AI': 'scale.com',
  'Epic Systems': 'epic.com',
  'Electronic Arts': 'ea.com',
  'Roblox': 'roblox.com',
  'Unity': 'unity.com',
  'tcs': 'tcs.com',
  'Infosys': 'infosys.com',
  'Wipro': 'wipro.com',
  'HCL': 'hcltech.com',
  'Cognizant': 'cognizant.com',
  'Goldman Sachs': 'goldmansachs.com',
  'Morgan Stanley': 'morganstanley.com',
  'J.P. Morgan': 'jpmorgan.com',
  'Barclays': 'barclays.com',
  'Deutsche Bank': 'db.com',
  'eBay': 'ebay.com',
  'Expedia': 'expediagroup.com',
  'Dropbox': 'dropbox.com',
  'Cloudflare': 'cloudflare.com',
  'VMware': 'vmware.com',
  'ServiceNow': 'servicenow.com',
  'Workday': 'workday.com',
  'Intuit': 'intuit.com',
  'SAP': 'sap.com',
  'Twitter': 'x.com',
  'X': 'x.com',
  'MakeMyTrip': 'makemytrip.com',
  'ClearTrip': 'cleartrip.com',
  'InMobi': 'inmobi.com',
  'Nykaa': 'nykaa.com',
  'Urban Company': 'urbancompany.com',
  'Ola Cabs': 'olacabs.com',
  'Dunzo': 'dunzo.com',
  'Delhivery': 'delhivery.com',
  'Dream11': 'dream11.com',
  'FreshWorks': 'freshworks.com',
  'Zoho': 'zoho.com'
};

const CATEGORY_RULES = {
  'FAANG / MAANG': ['Meta', 'Apple', 'Amazon', 'Netflix', 'Google'],
  'Big Tech': [
    'Microsoft', 'Adobe', 'Salesforce', 'Oracle', 'IBM', 'Nvidia', 'Intel', 'Cisco',
    'VMware', 'ServiceNow', 'Workday', 'Intuit', 'SAP', 'Twitter', 'X', 'Uber',
    'Airbnb', 'Lyft', 'Snap', 'Pinterest', 'LinkedIn', 'Spotify', 'PayPal', 'Stripe',
    'Block', 'DoorDash', 'Snowflake', 'Databricks', 'Palantir Technologies', 'Atlassian',
    'Twilio', 'Zoom', 'eBay', 'Expedia', 'GoDaddy', 'Dropbox', 'Hubspot', 'Cloudflare'
  ],
  'Quant & High-Frequency': [
    'Citadel', 'Jane Street', 'Hudson River Trading', 'Two Sigma', 'Jump Trading',
    'Optiver', 'Tower Research Capital', 'Akuna Capital', 'DE Shaw', 'Point72',
    'Millennium', 'WorldQuant', 'DRW', 'IMC', 'SIG', 'Virtu Financial', 'Squarepoint Capital',
    'CTC', 'GSA Capital', 'Peak6', 'Trexquant'
  ],
  'Fintech & Payments': [
    'Stripe', 'PayPal', 'Block', 'Robinhood', 'Coinbase', 'Affirm', 'Brex',
    'Razorpay', 'CRED', 'PhonePe', 'Paytm', 'Cashfree', 'Wise', 'Revolut', 'Chime',
    'Mastercard', 'Visa', 'American Express', 'Capital One', 'Goldman Sachs', 'Morgan Stanley',
    'J.P. Morgan', 'Barclays', 'Deutsche Bank', 'BNY Mellon'
  ],
  'E-Commerce & Food Tech': [
    'Amazon', 'Flipkart', 'eBay', 'Instacart', 'DoorDash', 'Swiggy', 'Zomato',
    'Zepto', 'blinkit', 'Meesho', 'Coupang', 'Shopify', 'Wayfair', 'Chewy', 'Deliveroo',
    'Gojek', 'Grab', 'Grubhub', 'MakeMyTrip', 'Cleartrip'
  ],
  'Indian Tech & Global Services': [
    'Flipkart', 'Swiggy', 'Zomato', 'CRED', 'PhonePe', 'Paytm', 'Razorpay', 'Ola Cabs',
    'Meesho', 'Groww', 'Urban Company', 'InMobi', 'Nykaa', 'Zepto', 'blinkit', 'Dream11',
    'Gameskraft', 'MakeMyTrip', 'FreshWorks', 'Zoho', 'tcs', 'Infosys', 'Wipro', 'HCL',
    'Tech Mahindra', 'Cognizant', 'Jio', 'Airtel', 'Paytm', 'Delhivery', 'Dunzo', 'Arcesium'
  ],
  'AI & Gaming': [
    'OpenAI', 'Scale AI', 'Nvidia', 'Epic Systems', 'Electronic Arts', 'Activision',
    'Blizzard', 'Riot Games', 'Roblox', 'Unity', 'Zynga', 'Machine Zone'
  ]
};

const FILE_MAP = {
  '1. Thirty Days.csv': '30d',
  '2. Three Months.csv': '3m',
  '3. Six Months.csv': '6m',
  '4. More Than Six Months.csv': 'more_6m',
  '5. All.csv': 'all'
};

const DIFF_TO_CODE = { EASY: 0, MEDIUM: 1, HARD: 2 };

function getCategory(companyName) {
  const categories = [];
  for (const [cat, names] of Object.entries(CATEGORY_RULES)) {
    if (names.some(n => n.toLowerCase() === companyName.toLowerCase())) {
      categories.push(cat);
    }
  }
  return categories.length > 0 ? categories : ['Other Companies'];
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getLogoUrl(companyName) {
  const domain = DOMAIN_MAP[companyName] || `${slugify(companyName)}.com`;
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function run() {
  console.log('🚀 Starting Data Build Pipeline...');

  if (!fs.existsSync(REPO_PATH)) {
    console.error(`❌ Repository directory not found at: ${REPO_PATH}`);
    process.exit(1);
  }

  const items = fs.readdirSync(REPO_PATH);
  const companyDirs = items.filter(item => {
    const full = path.join(REPO_PATH, item);
    return fs.statSync(full).isDirectory() && item !== '.git';
  });

  console.log(`Found ${companyDirs.length} company folders.`);

  const companiesList = [];
  const companyProblemsMap = {};
  const globalTopicCount = {};
  let totalProblemsProcessed = 0;

  companyDirs.forEach(companyName => {
    const companyId = slugify(companyName);
    const companyDir = path.join(REPO_PATH, companyName);
    const files = fs.readdirSync(companyDir);

    const companyData = {
      id: companyId,
      name: companyName,
      logoUrl: getLogoUrl(companyName),
      categories: getCategory(companyName),
      totalProblems: 0,
      difficulty: { EASY: 0, MEDIUM: 0, HARD: 0 },
      periods: { '30d': 0, '3m': 0, '6m': 0, 'more_6m': 0, 'all': 0 },
      topTopics: []
    };

    const problemsByPeriod = {
      '30d': [],
      '3m': [],
      '6m': [],
      'more_6m': [],
      'all': []
    };

    const companyTopicMap = {};
    const allUniqueTitlesInCompany = new Set();

    files.forEach(file => {
      const periodKey = FILE_MAP[file];
      if (!periodKey) return;

      const filePath = path.join(companyDir, file);
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

      if (lines.length <= 1) return;

      for (let i = 1; i < lines.length; i++) {
        const parts = parseCSVLine(lines[i]);
        if (parts.length >= 5) {
          const [rawDifficulty, title, rawFreq, rawAcc, link, rawTopics] = parts;
          if (!title) continue;

          const difficulty = (rawDifficulty || 'MEDIUM').toUpperCase();
          const frequency = parseFloat(rawFreq) || 0;
          const acceptanceRate = parseFloat(rawAcc) || 0;
          const topics = rawTopics
            ? rawTopics.replace(/^"|"$/g, '').split(',').map(t => t.trim()).filter(Boolean)
            : [];

          topics.forEach(t => {
            companyTopicMap[t] = (companyTopicMap[t] || 0) + 1;
            globalTopicCount[t] = (globalTopicCount[t] || 0) + 1;
          });

          allUniqueTitlesInCompany.add(title);

          problemsByPeriod[periodKey].push({
            id: slugify(title),
            title,
            difficulty,
            frequency,
            acceptanceRate,
            link,
            topics
          });

          totalProblemsProcessed++;
        }
      }
    });

    const allProblems = problemsByPeriod['all'].length > 0
      ? problemsByPeriod['all']
      : problemsByPeriod['more_6m'];

    companyData.totalProblems = allProblems.length > 0 ? allProblems.length : allUniqueTitlesInCompany.size;

    companyData.periods['30d'] = problemsByPeriod['30d'].length;
    companyData.periods['3m'] = problemsByPeriod['3m'].length;
    companyData.periods['6m'] = problemsByPeriod['6m'].length;
    companyData.periods['more_6m'] = problemsByPeriod['more_6m'].length;
    companyData.periods['all'] = problemsByPeriod['all'].length;

    allProblems.forEach(p => {
      if (companyData.difficulty[p.difficulty] !== undefined) {
        companyData.difficulty[p.difficulty]++;
      }
    });

    companyData.topTopics = Object.entries(companyTopicMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(entry => entry[0]);

    companiesList.push(companyData);
    companyProblemsMap[companyId] = problemsByPeriod;
  });

  companiesList.sort((a, b) => {
    const isA_FAANG = a.categories.includes('FAANG / MAANG');
    const isB_FAANG = b.categories.includes('FAANG / MAANG');
    if (isA_FAANG && !isB_FAANG) return -1;
    if (!isA_FAANG && isB_FAANG) return 1;
    return b.totalProblems - a.totalProblems;
  });

  const sortedGlobalTopics = Object.entries(globalTopicCount)
    .sort((a, b) => b[1] - a[1])
    .map(entry => ({ topic: entry[0], count: entry[1] }));

  // Build normalized compact payload (problems-compact.json) to shrink 8.37MB -> ~1.1MB
  const topicIndexMap = new Map();
  const topicList = sortedGlobalTopics.map((item, idx) => {
    topicIndexMap.set(item.topic, idx);
    return item.topic;
  });

  const uniqueProblemsDict = {};
  const compactCompanyMap = {};

  for (const [compId, periodsObj] of Object.entries(companyProblemsMap)) {
    compactCompanyMap[compId] = {};
    for (const [periodKey, arr] of Object.entries(periodsObj)) {
      if (!arr || arr.length === 0) continue;
      compactCompanyMap[compId][periodKey] = arr.map(p => {
        const tIndices = (p.topics || [])
          .map(t => topicIndexMap.get(t))
          .filter(idx => idx !== undefined);

        if (!uniqueProblemsDict[p.id]) {
          const defaultLink = `https://leetcode.com/problems/${p.id}`;
          const cleanLink = (p.link || '').replace(/\/$/, '');
          const customLink = cleanLink === defaultLink ? '' : p.link;
          uniqueProblemsDict[p.id] = [
            p.title,
            DIFF_TO_CODE[p.difficulty] ?? 1,
            Math.round((p.acceptanceRate || 0) * 100) / 100,
            customLink,
            Array.from(new Set(tIndices))
          ];
        } else if (tIndices.length > 0) {
          // Merge any additional topics encountered across other companies or time periods
          const existingSet = new Set(uniqueProblemsDict[p.id][4] || []);
          for (const idx of tIndices) {
            existingSet.add(idx);
          }
          uniqueProblemsDict[p.id][4] = Array.from(existingSet);
        }
        return [p.id, Math.round((p.frequency || 0) * 10) / 10];
      });
    }
  }

  const compactPayload = {
    v: '2.0',
    rev: 'v2-' + Date.now().toString(36),
    t: topicList,
    p: uniqueProblemsDict,
    c: compactCompanyMap
  };

  // Create directories
  if (!fs.existsSync(SRC_OUTPUT_DIR)) {
    fs.mkdirSync(SRC_OUTPUT_DIR, { recursive: true });
  }
  if (!fs.existsSync(PUBLIC_OUTPUT_DIR)) {
    fs.mkdirSync(PUBLIC_OUTPUT_DIR, { recursive: true });
  }

  // Save metadata to src/data
  fs.writeFileSync(
    path.join(SRC_OUTPUT_DIR, 'companies.json'),
    JSON.stringify(companiesList, null, 2)
  );

  fs.writeFileSync(
    path.join(SRC_OUTPUT_DIR, 'topics.json'),
    JSON.stringify(sortedGlobalTopics, null, 2)
  );

  // Save full dataset (for legacy tests/fallback) and normalized compact dataset
  const fullPath = path.join(PUBLIC_OUTPUT_DIR, 'problems.json');
  const compactPath = path.join(PUBLIC_OUTPUT_DIR, 'problems-compact.json');

  fs.writeFileSync(fullPath, JSON.stringify(companyProblemsMap));
  fs.writeFileSync(compactPath, JSON.stringify(compactPayload));

  const fullSizeMB = (fs.statSync(fullPath).size / (1024 * 1024)).toFixed(2);
  const compactSizeMB = (fs.statSync(compactPath).size / (1024 * 1024)).toFixed(2);

  console.log(`✅ Build Complete!`);
  console.log(`  - Total Companies: ${companiesList.length}`);
  console.log(`  - Total Problem Entries: ${totalProblemsProcessed}`);
  console.log(`  - Unique Normalized Problems: ${Object.keys(uniqueProblemsDict).length}`);
  console.log(`  - Total Unique Global Topics: ${sortedGlobalTopics.length}`);
  console.log(`  - Full Dataset: ${fullSizeMB} MB | Normalized Compact Dataset: ${compactSizeMB} MB`);
}

run();
