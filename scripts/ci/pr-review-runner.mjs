/**
 * DGI Automated PR Verification & Review Agent Runner
 *
 * Tier 1: Static Diff & Secret Scanning (.env, Service Keys, Conflict Markers)
 * Tier 2: Test Suite & Build Metrics Dynamic Parsing
 * Tier 3: Resilient Gemini AI Code Review (gemini-2.0-flash with gemini-1.5-flash fallback)
 * Tier 4: Impactful Gating Engine (Severity & Verdict Scoring)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// --- Configuration & Constants ---
const CANDIDATE_MODELS = [
  'gemini-flash-latest',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash'
];
const API_TIMEOUT_MS = 45000;

/**
 * Tier 1: Static Pre-AI Security & Integrity Scanner
 */
export function scanForLeakedSecretsAndConflicts(diffText) {
  const issues = [];

  if (!diffText || typeof diffText !== 'string') {
    return issues;
  }

  const lines = diffText.split('\n');
  let currentFile = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Track active file from git diff headers
    if (line.startsWith('diff --git') || line.startsWith('+++ b/')) {
      const fileMatch = line.match(/^\+\+\+\s+b\/(.*)$/);
      if (fileMatch) {
        currentFile = fileMatch[1].trim();

        // Check for accidental committed active .env files before continuing (excluding .env.example / docs / .test)
        if (
          /(?:^|\/)\.env(?:\.local|\.production)?$/i.test(currentFile) &&
          !/\.example|\.test/i.test(currentFile)
        ) {
          issues.push({
            type: 'ENV_FILE_COMMITTED',
            severity: 'CRITICAL',
            file: currentFile,
            message: 'Direct commit of active .env file detected.',
            snippet: line.trim()
          });
        }
      }
      continue;
    }

    // Check for git merge conflict markers on added lines across ALL files (never excluded)
    if (/^\+\s*(<{7}|={7}|>{7})(?:\s+HEAD|\s+[\w.-]+)?$/.test(line)) {
      issues.push({
        type: 'MERGE_CONFLICT',
        severity: 'CRITICAL',
        file: currentFile,
        message: 'Unresolved git merge conflict marker detected in diff.',
        snippet: line.trim()
      });
      continue;
    }

    // Skip explicit test/mock directory boundaries, test suffixes, and documentation from mock key false positives
    // (Prevents excluding production files such as StudentInspectorPageView.jsx)
    const isTestOrDocOrMock =
      /(?:^|\/)(?:tests?|__tests__|mocks?|__mocks__|ci)\/|\.(?:test|spec)\.[a-zA-Z0-9]+$|\.md$/i.test(currentFile) ||
      currentFile.startsWith('scripts/ci/') ||
      currentFile.startsWith('scripts/tests/');

    if (isTestOrDocOrMock) {
      continue;
    }

    // Check for accidental committed .env files (excluding .env.example / docs)
    if (/^\+\+\+\s+b\/(?:\.env|\.env\.local|\.env\.production)(?!\.example|\.test)/i.test(line)) {
      issues.push({
        type: 'ENV_FILE_COMMITTED',
        severity: 'CRITICAL',
        file: currentFile,
        message: 'Direct commit of active .env file detected.',
        snippet: line.trim()
      });
    }

    // Check for private cryptographic keys
    if (/^\+.*-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/i.test(line)) {
      issues.push({
        type: 'PRIVATE_KEY_LEAK',
        severity: 'CRITICAL',
        file: currentFile,
        message: 'Plaintext private cryptographic key detected.',
        snippet: '-----BEGIN PRIVATE KEY----- [REDACTED]'
      });
    }

    // Check for Supabase service role secret or raw service_role JWT in added lines
    if (
      /^\+.*(?:SUPABASE_SERVICE_ROLE_KEY|VITE_SUPABASE_SERVICE_KEY)\s*=\s*['"]?eyJh[a-zA-Z0-9_\-.]+/i.test(line) &&
      !line.includes('your_service_role_key') &&
      !line.includes('placeholder')
    ) {
      issues.push({
        type: 'SUPABASE_SERVICE_KEY_LEAK',
        severity: 'CRITICAL',
        file: currentFile,
        message: 'Supabase Service Role Key (full administrative bypass) detected in source.',
        snippet: line.slice(0, 40) + '... [REDACTED]'
      });
    }
  }

  return issues;
}

/**
 * Tier 2: Dynamic Test & Build Output Parser
 */
export function parseTestMetrics(testLogText) {
  if (!testLogText) {
    return { tests: 0, pass: 0, fail: 0, duration: '' };
  }

  // Strip null bytes (UTF-16 artifacts) and ANSI color escape codes from CI output
  const cleanLog = testLogText.replace(/\0/g, '').replace(/\u001b\[[0-9;]*m/g, '');

  const testsMatch = cleanLog.match(/(?:ℹ\s+)?tests\s+(\d+)/i) || cleanLog.match(/(\d+)\s+tests/i);
  const passMatch = cleanLog.match(/(?:ℹ\s+)?pass\s+(\d+)/i) || cleanLog.match(/(\d+)\s+passing/i);
  const failMatch = cleanLog.match(/(?:ℹ\s+)?fail\s+(\d+)/i) || cleanLog.match(/(\d+)\s+failing/i);
  const durationMatch = cleanLog.match(/(?:ℹ\s+)?duration_ms\s+([\d.]+)/i);

  const tests = testsMatch ? parseInt(testsMatch[1], 10) : 0;
  const pass = passMatch ? parseInt(passMatch[1], 10) : 0;
  const fail = failMatch ? parseInt(failMatch[1], 10) : 0;
  const duration = durationMatch ? `${Math.round(parseFloat(durationMatch[1]))}ms` : '';

  return { tests, pass, fail, duration };
}

/**
 * Tier 3: Resilient Dual-Model Gemini AI Code Review
 */
async function queryGeminiModel(model, apiKey, prompt, retryCount = 1) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 3072
        }
      })
    });

    clearTimeout(timer);

    if (response.status === 503 && retryCount > 0) {
      console.warn(`[CI Review] Model ${model} returned 503 (high demand). Retrying in 1500ms...`);
      await new Promise(r => setTimeout(r, 1500));
      return queryGeminiModel(model, apiKey, prompt, retryCount - 1);
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      return { ok: false, status: response.status, error: errorBody };
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { ok: true, text, model };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, status: 0, error: err.message };
  }
}

export async function executeGeminiReview({ apiKey, prTitle, testPassed, buildPassed, diffText }) {
  if (!apiKey || !apiKey.trim()) {
    return {
      success: false,
      skipped: true,
      reason: 'No GEMINI_API_KEY secret configured in repository settings.'
    };
  }

  if (!diffText || diffText.trim().length === 0) {
    return {
      success: false,
      skipped: true,
      reason: 'Pull request diff is empty or only touched excluded build artifacts.'
    };
  }

  const prompt = [
    'You are the Principal Engineering, Security & Architecture Reviewer for DGI LeetCode Tracker & Institutional Academic Portal (React 18 SPA + Vite 5 + Supabase PostgreSQL with RLS + Vercel Serverless).',
    'Review the following Pull Request git diff with high rigor.',
    '',
    'You MUST structure your response in two parts:',
    'PART 1: High-Signal Markdown Review formatted under standard headings:',
    '- ### 1. Executive Summary (2-3 concise bullets)',
    '- ### 2. Code Quality, Logic & Edge-Case Analysis (identify specific file & line context)',
    '- ### 3. Security, Supabase RLS & Auth Guards (check row-level security, auth triggers, role validation)',
    '- ### 4. Performance, Caching & Data Integrity',
    '',
    'PART 2: Machine-readable verdict JSON block enclosed in triple-backticks with ```json:',
    '```json',
    '{',
    '  "verdict": "APPROVE" | "REQUEST_CHANGES" | "COMMENT",',
    '  "risk_level": "CLEAN" | "LOW" | "MEDIUM" | "HIGH" | "CRITICAL",',
    '  "summary": ["bullet 1", "bullet 2"],',
    '  "findings": [',
    '    {',
    '      "file": "path/to/file",',
    '      "severity": "CRITICAL" | "HIGH" | "MEDIUM" | "LOW",',
    '      "category": "SECURITY" | "BUG" | "DATA_INTEGRITY" | "PERFORMANCE",',
    '      "description": "one sentence problem description",',
    '      "recommendation": "one sentence actionable fix"',
    '    }',
    '  ]',
    '}',
    '```',
    '',
    'VERDICT GUIDELINES:',
    '- REQUEST_CHANGES: Any CRITICAL or HIGH risk (e.g. broken RLS, state overwriting/wiping on login, infinite recursion, unauthenticated staff escalation, exposed secrets).',
    '- COMMENT: Only MEDIUM or LOW suggestions (style, minor edge case, non-breaking optimization).',
    '- APPROVE: Sound, secure, regression-free implementation.',
    '',
    `PR Title: ${prTitle}`,
    `Automated Tests Passed: ${testPassed}`,
    `Production Build Passed: ${buildPassed}`,
    '',
    'Git Diff:',
    '```diff',
    diffText,
    '```'
  ].join('\n');

  // Attempt Candidate Models in cascading sequence
  let lastError = null;

  for (const model of CANDIDATE_MODELS) {
    console.log(`[CI Review] Querying model: ${model}...`);
    const result = await queryGeminiModel(model, apiKey, prompt);

    if (result.ok) {
      return {
        success: true,
        modelUsed: result.model,
        rawText: result.text
      };
    }

    console.warn(`[CI Review] Model ${model} returned HTTP ${result.status}: ${result.error}. Trying next candidate...`);
    lastError = `HTTP ${result.status} ${result.error}`;
  }

  return {
    success: false,
    skipped: false,
    error: `Gemini API call failed across all candidate models (${CANDIDATE_MODELS.join(', ')}): ${lastError}`
  };
}

/**
 * Tier 4: Parser & Decision Engine
 */
export function extractVerdictAndFindings(rawText) {
  let verdict = null;
  let riskLevel = null;
  let findings = [];
  let cleanMarkdown = rawText || '';
  let parseError = null;

  if (!rawText || typeof rawText !== 'string') {
    return {
      verdict: 'COMMENT',
      riskLevel: 'LOW',
      findings: [],
      cleanMarkdown: '',
      parseError: 'Empty AI review output received.'
    };
  }

  // Attempt to extract and validate JSON block if present
  const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/i);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[1]);
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Parsed verdict is not a JSON object');
      }

      if (parsed.verdict && ['APPROVE', 'REQUEST_CHANGES', 'COMMENT'].includes(parsed.verdict.toUpperCase())) {
        verdict = parsed.verdict.toUpperCase();
      }
      if (parsed.risk_level && ['CLEAN', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(parsed.risk_level.toUpperCase())) {
        riskLevel = parsed.risk_level.toUpperCase();
      }
      if (Array.isArray(parsed.findings)) {
        findings = parsed.findings;
      }

      if (!verdict) {
        parseError = 'Structured verdict JSON missing valid "verdict" field.';
      }

      cleanMarkdown = rawText.replace(/```json[\s\S]*?```/i, '').trim();
    } catch (err) {
      parseError = `Malformed structured verdict JSON: ${err.message}`;
    }
  }

  // If no valid JSON verdict was parsed, look for a narrowly defined explicit verdict line
  if (!verdict) {
    const explicitVerdictMatch = rawText.match(/(?:(?:Review\s+)?Verdict|Decision)\s*:\s*(APPROVE|REQUEST_CHANGES|COMMENT)\b/i);
    const explicitRiskMatch = rawText.match(/(?:Risk\s+Level|Severity)\s*:\s*(CLEAN|LOW|MEDIUM|HIGH|CRITICAL)\b/i);

    if (explicitVerdictMatch) {
      verdict = explicitVerdictMatch[1].toUpperCase();
      riskLevel = explicitRiskMatch ? explicitRiskMatch[1].toUpperCase() : (verdict === 'APPROVE' ? 'CLEAN' : 'MEDIUM');
      parseError = null;
    } else if (!parseError) {
      parseError = 'Could not parse explicit verdict or structured JSON block from AI review.';
    }
  }

  // If still unparsed, do not retain default COMMENT/LOW silently; set fallback with explicit error
  if (!verdict) {
    verdict = 'COMMENT';
    riskLevel = 'LOW';
  }

  return { verdict, riskLevel, findings, cleanMarkdown, parseError };
}

/**
 * Main Orchestrator for CLI / GitHub Actions
 */
export async function runPrReviewPipeline({
  prTitle,
  baseRef,
  headSha,
  diffFilePath = 'pr_diff.patch',
  fullDiffFilePath = 'pr_full_diff.patch',
  testLogPath = 'test_output.txt',
  buildLogPath = 'build_output.txt',
  testExitCode = '0',
  buildExitCode = '0',
  changedFiles = '0',
  additions = '0',
  deletions = '0',
  geminiApiKey = process.env.GEMINI_API_KEY
}) {
  const testPassed = testExitCode === '0';
  const buildPassed = buildExitCode === '0';

  const fullDiffText = fs.existsSync(fullDiffFilePath)
    ? fs.readFileSync(fullDiffFilePath, 'utf8')
    : (fs.existsSync(diffFilePath) ? fs.readFileSync(diffFilePath, 'utf8') : '');
  const diffText = fs.existsSync(diffFilePath) ? fs.readFileSync(diffFilePath, 'utf8') : '';
  const testLog = fs.existsSync(testLogPath) ? fs.readFileSync(testLogPath, 'utf8') : '';
  const buildLog = fs.existsSync(buildLogPath) ? fs.readFileSync(buildLogPath, 'utf8') : '';

  // Tier 1: Static Pre-AI Security Scan across complete diff
  const staticIssues = scanForLeakedSecretsAndConflicts(fullDiffText);
  const hasCriticalStaticIssue = staticIssues.some(i => i.severity === 'CRITICAL');

  // Tier 2: Dynamic Test Metrics
  const testMetrics = parseTestMetrics(testLog);
  const testCountLabel = testMetrics.tests > 0
    ? `${testMetrics.pass}/${testMetrics.tests} Unit, Data Pipeline & Cohort Integration Tests (${testMetrics.duration})`
    : 'Automated Test Suite';

  // Tier 3: Gemini Code Review
  const aiResult = await executeGeminiReview({
    apiKey: geminiApiKey,
    prTitle,
    testPassed,
    buildPassed,
    diffText
  });

  // Tier 4: Decision Evaluation
  let aiVerdict = 'COMMENT';
  let aiRiskLevel = 'LOW';
  let aiFindings = [];
  let aiReviewMarkdown = '';

  if (aiResult.success) {
    const extracted = extractVerdictAndFindings(aiResult.rawText);
    aiVerdict = extracted.verdict;
    aiRiskLevel = extracted.riskLevel;
    aiFindings = extracted.findings;
    aiReviewMarkdown = extracted.cleanMarkdown;
  }

  // Determine overall PR Status & Gating
  const shouldFailPr =
    !testPassed ||
    !buildPassed ||
    hasCriticalStaticIssue ||
    aiRiskLevel === 'CRITICAL' ||
    aiVerdict === 'REQUEST_CHANGES';

  // Format Badges & Summary Table
  const marker = '<!-- dgi-pr-review-agent -->';
  const shortSha = (headSha || 'HEAD').slice(0, 7);

  let staticAuditSection = '';
  if (staticIssues.length > 0) {
    staticAuditSection = [
      '',
      '### 🚨 Pre-AI Static Security & Integrity Violations',
      '| Type | Severity | Message | Snippet |',
      '| :--- | :--- | :--- | :--- |',
      ...staticIssues.map(i => `| **${i.type}** | 🔴 \`${i.severity}\` | ${i.message} | \`${i.snippet}\` |`)
    ].join('\n');
  }

  let aiSection = '';
  if (aiResult.success) {
    const verdictBadge =
      aiVerdict === 'APPROVE' ? '🟢 **APPROVED**' :
      aiVerdict === 'REQUEST_CHANGES' ? '🔴 **CHANGES REQUESTED**' : '🟡 **ADVISORY COMMENTS**';

    aiSection = [
      '',
      `### 🧠 Google Gemini AI Code Review (${aiResult.modelUsed})`,
      `**Review Verdict**: ${verdictBadge} (Risk Level: \`${aiRiskLevel}\`)`,
      '',
      aiReviewMarkdown
    ].join('\n');
  } else if (aiResult.skipped) {
    aiSection = [
      '',
      '### 🧠 Google Gemini AI Code Review',
      `> 💡 **Notice**: ${aiResult.reason}`
    ].join('\n');
  } else {
    aiSection = [
      '',
      '### 🧠 Google Gemini AI Code Review',
      `> ⚠️ **Gemini Review Error**: ${aiResult.error}`
    ].join('\n');
  }

  const commentBody = [
    marker,
    '## 🤖 DGI Automated PR Verification & Review Agent',
    '',
    '| Check | Status | Details |',
    '| :--- | :--- | :--- |',
    `| **Commit** | \`${shortSha}\` | Reviewed against \`${baseRef || 'main'}\` |`,
    `| **Security & Secrets Gate** | ${hasCriticalStaticIssue ? '❌ **FAILED**' : '✅ **PASSED**'} | ${staticIssues.length > 0 ? `${staticIssues.length} issues flagged` : 'Zero leaked secrets or conflict markers'} |`,
    `| **Automated Test Suite** (\`npm test\`) | ${testPassed ? '✅ **PASSED**' : '❌ **FAILED**'} | ${testCountLabel} |`,
    `| **Production Vite Build** (\`npm run build\`) | ${buildPassed ? '✅ **PASSED**' : '❌ **FAILED**'} | CSV-to-JSON Compilation & Code-Split Bundle Verification |`,
    `| **Diff Footprint** | 📊 **${changedFiles} files** | \`+${additions}\` / \`-${deletions}\` lines (AI input capped at 250KB) |`,
    staticAuditSection,
    aiSection,
    !testPassed && testLog ? `\n<details><summary>🔍 View Failing Test Output</summary>\n\n\`\`\`text\n${testLog.slice(-2000)}\n\`\`\`\n</details>` : '',
    !buildPassed && buildLog ? `\n<details><summary>🔍 View Failing Build Output</summary>\n\n\`\`\`text\n${buildLog.slice(-1500)}\n\`\`\`\n</details>` : ''
  ].filter(Boolean).join('\n');

  return {
    shouldFailPr,
    aiVerdict,
    aiRiskLevel,
    staticIssues,
    testPassed,
    buildPassed,
    commentBody
  };
}

// Standalone execution support
const currentFilePath = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(currentFilePath)) {
  const result = await runPrReviewPipeline({
    prTitle: process.env.PR_TITLE || 'Local Test PR',
    baseRef: process.env.BASE_REF || 'main',
    headSha: process.env.HEAD_SHA || 'HEAD',
    testExitCode: process.env.TEST_EXIT_CODE || '0',
    buildExitCode: process.env.BUILD_EXIT_CODE || '0',
    changedFiles: process.env.CHANGED_FILES || '0',
    additions: process.env.ADDITIONS || '0',
    deletions: process.env.DELETIONS || '0'
  });

  console.log('[CI Review Runner Result]:', JSON.stringify({
    shouldFailPr: result.shouldFailPr,
    aiVerdict: result.aiVerdict,
    aiRiskLevel: result.aiRiskLevel,
    staticIssuesCount: result.staticIssues.length
  }, null, 2));

  fs.writeFileSync('pr_review_result.json', JSON.stringify(result, null, 2));
}
