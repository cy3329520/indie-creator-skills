#!/usr/bin/env node
// skillcheck — zero-dependency validator + trigger tester for Agent Skills packs.
//
// Usage:
//   node tools/skillcheck.mjs [skills-dir] [--triggers path] [--no-triggers]
//
// Validates every <skills-dir>/<skill>/SKILL.md:
//   - YAML frontmatter present with required fields (name, description)
//   - name is kebab-case and matches the directory name
//   - description is 80–600 chars and states a trigger ("Use when ...")
//   - required body sections exist
//   - relative markdown links resolve to real files
// Then runs trigger tests (tools/triggers.json): sample user requests are
// matched against skill names+descriptions by keyword scoring; each positive
// case must select its expected skill, each negative case must select none.
//
// Exit codes: 0 = all checks pass, 1 = validation/trigger failures, 2 = usage error.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const REQUIRED_SECTIONS = [
  "When to use",
  "Steps",
  "Criteria and thresholds",
  "Common pitfalls",
  "Acceptance criteria",
];

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "for", "in", "on", "with",
  "my", "i", "me", "is", "it", "this", "that", "when", "use", "using",
  "how", "what", "can", "you", "help", "please", "before", "after",
  "across", "into", "from", "are", "be", "do", "does", "should",
]);

export function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    fields[kv[1]] = value;
  }
  return { fields, body: text.slice(match[0].length) };
}

export function tokenize(text) {
  const tokens = new Set();
  const lower = String(text).toLowerCase();
  for (const word of lower.split(/[^a-z0-9]+/)) {
    if (word.length >= 3 && !STOPWORDS.has(word)) tokens.add(word);
  }
  // CJK: index character bigrams so Chinese trigger phrases can match.
  for (const run of lower.match(/[一-鿿]+/g) ?? []) {
    for (let i = 0; i + 1 < run.length; i++) tokens.add(run.slice(i, i + 2));
    if (run.length === 1) tokens.add(run);
  }
  return tokens;
}

export function scoreSkill(skill, promptTokens) {
  const nameTokens = tokenize(skill.name.replace(/-/g, " "));
  const descTokens = tokenize(skill.description);
  let score = 0;
  for (const token of promptTokens) {
    if (nameTokens.has(token)) score += 3;
    else if (descTokens.has(token)) score += /[一-鿿]/.test(token) ? 2 : 1;
  }
  return score;
}

export const MATCH_THRESHOLD = 4;

export function matchSkill(skills, prompt) {
  const promptTokens = tokenize(prompt);
  const ranked = skills
    .map((skill) => ({ name: skill.name, score: scoreSkill(skill, promptTokens) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  const best = ranked[0];
  return {
    match: best && best.score >= MATCH_THRESHOLD ? best.name : null,
    ranked,
  };
}

export function validateSkills(skillsDir) {
  const problems = [];
  const skills = [];
  if (!existsSync(skillsDir) || !statSync(skillsDir).isDirectory()) {
    return { skills, problems: [`skills directory not found: ${skillsDir}`] };
  }
  const dirs = readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  if (dirs.length === 0) problems.push(`no skill directories in ${skillsDir}`);

  for (const dirName of dirs) {
    const skillDir = join(skillsDir, dirName);
    const skillFile = join(skillDir, "SKILL.md");
    if (!existsSync(skillFile)) {
      problems.push(`${dirName}: SKILL.md missing`);
      continue;
    }
    const text = readFileSync(skillFile, "utf8");
    const parsed = parseFrontmatter(text);
    if (!parsed) {
      problems.push(`${dirName}: frontmatter missing or malformed`);
      continue;
    }
    const { name, description } = parsed.fields;
    if (!name) problems.push(`${dirName}: frontmatter field "name" is required`);
    if (!description) problems.push(`${dirName}: frontmatter field "description" is required`);
    if (name && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      problems.push(`${dirName}: name "${name}" is not kebab-case`);
    }
    if (name && name !== dirName) {
      problems.push(`${dirName}: name "${name}" does not match directory name`);
    }
    if (description) {
      if (description.length < 80 || description.length > 600) {
        problems.push(
          `${dirName}: description length ${description.length} outside 80–600 chars`,
        );
      }
      if (!/\buse when\b/i.test(description)) {
        problems.push(`${dirName}: description must state a trigger ("Use when ...")`);
      }
    }
    for (const section of REQUIRED_SECTIONS) {
      if (!new RegExp(`^##\\s+${section}\\s*$`, "m").test(parsed.body)) {
        problems.push(`${dirName}: required section "## ${section}" missing`);
      }
    }
    for (const link of parsed.body.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = link[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = resolve(skillDir, target.split("#")[0]);
      if (!existsSync(path)) {
        problems.push(`${dirName}: broken relative link "${target}"`);
      }
    }
    if (name && description) {
      skills.push({ name, description, dir: skillDir });
    }
  }
  return { skills, problems };
}

export function runTriggerTests(skills, triggers) {
  const results = [];
  for (const testCase of triggers.positives ?? []) {
    const { match, ranked } = matchSkill(skills, testCase.prompt);
    results.push({
      kind: "positive",
      prompt: testCase.prompt,
      expect: testCase.expect,
      got: match,
      topScore: ranked[0]?.score ?? 0,
      pass: match === testCase.expect,
    });
  }
  for (const testCase of triggers.negatives ?? []) {
    const { match, ranked } = matchSkill(skills, testCase.prompt);
    results.push({
      kind: "negative",
      prompt: testCase.prompt,
      expect: null,
      got: match,
      topScore: ranked[0]?.score ?? 0,
      pass: match === null,
    });
  }
  const passed = results.filter((r) => r.pass).length;
  return { results, passed, total: results.length };
}

function main(argv) {
  const here = dirname(fileURLToPath(import.meta.url));
  let skillsDir = join(here, "..", "skills");
  let triggersPath = join(here, "triggers.json");
  let runTriggers = true;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log(
        "usage: node tools/skillcheck.mjs [skills-dir] [--triggers path] [--no-triggers]",
      );
      return 0;
    } else if (arg === "--no-triggers") {
      runTriggers = false;
    } else if (arg === "--triggers") {
      if (!argv[i + 1]) {
        console.error("--triggers requires a path");
        return 2;
      }
      triggersPath = argv[++i];
    } else if (arg.startsWith("--")) {
      console.error(`unknown option: ${arg}`);
      return 2;
    } else {
      skillsDir = arg;
    }
  }

  const { skills, problems } = validateSkills(skillsDir);
  console.log(`skills found: ${skills.length} (${skills.map((s) => s.name).join(", ")})`);
  for (const problem of problems) console.log(`FAIL: ${problem}`);
  if (problems.length === 0) console.log("validation: ok");

  let triggerFailures = 0;
  if (runTriggers) {
    if (!existsSync(triggersPath)) {
      console.error(`triggers file not found: ${triggersPath}`);
      return 2;
    }
    const triggers = JSON.parse(readFileSync(triggersPath, "utf8"));
    const { results, passed, total } = runTriggerTests(skills, triggers);
    for (const r of results) {
      const label = r.kind === "positive" ? `expect ${r.expect}` : "expect no match";
      console.log(
        `${r.pass ? "ok  " : "FAIL"} [${r.kind}] ${label}, got ${r.got ?? "none"} (top score ${r.topScore}) — ${r.prompt}`,
      );
      if (!r.pass) triggerFailures += 1;
    }
    console.log(`trigger tests: ${passed}/${total} passed`);
  }

  const failed = problems.length + triggerFailures;
  console.log(failed ? `skillcheck: FAILED (${failed} problem(s))` : "skillcheck: ok");
  return failed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
