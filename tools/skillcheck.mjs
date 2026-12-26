#!/usr/bin/env node
// skillcheck — zero-dependency validator + trigger tester for Agent Skills packs.
//
// Usage:
//   node tools/skillcheck.mjs [skills-dir] [--triggers path] [--no-triggers] [--json]
//
// Validates every <skills-dir>/<skill>/SKILL.md:
//   - YAML frontmatter present with required fields (name, description),
//     and no unknown fields (typo guard; spec fields only)
//   - name is kebab-case, ≤64 chars, and matches the directory name
//   - description is 80–600 chars and states a trigger ("Use when ...")
//   - no two descriptions are near-duplicates (trigger-collision risk)
//   - required body sections exist
//   - relative markdown links resolve to real files
// With --json, prints one machine-readable report object instead of the
// human log (for CI annotations and dashboards); exit codes are unchanged.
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
  // Tolerate a UTF-8 BOM (Windows editors) and trailing spaces/tabs on
  // the --- delimiters; both are valid in practice and previously made
  // a well-formed SKILL.md report "frontmatter missing or malformed".
  const clean = text.replace(/^\uFEFF/, "");
  const match = clean.match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n?/);
  if (!match) return null;
  const fields = {};
  const duplicates = [];
  const lines = match[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    // YAML block scalars (description: > / |, with optional -/+ chomping)
    // are common in real SKILL.md files; the value is the indented lines
    // that follow. Folded (>) joins with spaces, literal (|) with \n.
    const block = value.match(/^([>|])[+-]?$/);
    if (block) {
      const collected = [];
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === "")) {
        i++;
        collected.push(lines[i].trim());
      }
      while (collected.length && collected[collected.length - 1] === "") collected.pop();
      value = collected.join(block[1] === ">" ? " " : "\n").trim();
    } else if (value.startsWith('"') || value.startsWith("'")) {
      // Quoted scalar, optionally followed by a " #..." comment:
      // `name: "demo" # dir` previously kept the quotes and comment in
      // the value (it neither ends with the quote nor takes the plain
      // branch), failing kebab-case on a valid file. Scan for the
      // closing quote honouring YAML escapes (\\" in double quotes,
      // '' in single quotes) so a # inside the quotes stays literal.
      const quote = value[0];
      let out = "";
      let closed = false;
      for (let k = 1; k < value.length; k++) {
        const ch = value[k];
        if (quote === '"' && ch === "\\" && k + 1 < value.length) {
          out += value[++k];
        } else if (ch === quote && quote === "'" && value[k + 1] === "'") {
          out += "'";
          k++;
        } else if (ch === quote) {
          closed = true;
          break;
        } else {
          out += ch;
        }
      }
      if (closed) value = out;
    } else {
      // YAML plain scalars end at a " #..." comment; without stripping it,
      // `name: my-skill # dir name` read the comment into the name and
      // then failed kebab-case / directory-match on a valid file.
      // A "#" not preceded by whitespace (e.g. "C#") stays part of the value.
      value = value.replace(/\s+#.*$/, "").trim();
    }
    if (kv[1] in fields) duplicates.push(kv[1]);
    fields[kv[1]] = value;
  }
  return { fields, duplicates, body: clean.slice(match[0].length) };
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

// Frontmatter fields defined by the Agent Skills spec. Anything else is
// almost always a typo (e.g. "descrption") that silently drops metadata.
export const KNOWN_FIELDS = new Set([
  "name",
  "description",
  "license",
  "compatibility",
  "metadata",
  "allowed-tools",
]);

// Jaccard similarity of two descriptions' token sets. Pairs at or above
// SIMILARITY_LIMIT compete for the same requests, so agents route between
// them unreliably; the bundled pack's highest pair scores ~0.08.
export const SIMILARITY_LIMIT = 0.5;

export function descriptionSimilarity(a, b) {
  const setA = tokenize(a);
  const setB = tokenize(b);
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) if (setB.has(token)) intersection += 1;
  return intersection / (setA.size + setB.size - intersection);
}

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
    for (const field of parsed.duplicates) {
      problems.push(`${dirName}: duplicate frontmatter field "${field}" (later value silently wins in YAML parsers)`);
    }
    if (!name) problems.push(`${dirName}: frontmatter field "name" is required`);
    if (!description) problems.push(`${dirName}: frontmatter field "description" is required`);
    for (const field of Object.keys(parsed.fields)) {
      if (!KNOWN_FIELDS.has(field)) {
        problems.push(
          `${dirName}: unknown frontmatter field "${field}" (spec fields: ${[...KNOWN_FIELDS].join(", ")})`,
        );
      }
    }
    if (name && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
      problems.push(`${dirName}: name "${name}" is not kebab-case`);
    }
    if (name && name.length > 64) {
      problems.push(`${dirName}: name length ${name.length} exceeds the 64-char spec limit`);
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
  for (let i = 0; i < skills.length; i++) {
    for (let j = i + 1; j < skills.length; j++) {
      const similarity = descriptionSimilarity(
        skills[i].description,
        skills[j].description,
      );
      if (similarity >= SIMILARITY_LIMIT) {
        problems.push(
          `${skills[i].name} + ${skills[j].name}: descriptions are near-duplicates ` +
            `(similarity ${similarity.toFixed(2)} ≥ ${SIMILARITY_LIMIT}); ` +
            `agents will route between them unreliably — differentiate the triggers`,
        );
      }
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
  let json = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log(
        "usage: node tools/skillcheck.mjs [skills-dir] [--triggers path] [--no-triggers] [--json]",
      );
      return 0;
    } else if (arg === "--no-triggers") {
      runTriggers = false;
    } else if (arg === "--json") {
      json = true;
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

  let triggerReport = null;
  if (runTriggers) {
    if (!existsSync(triggersPath)) {
      console.error(`triggers file not found: ${triggersPath}`);
      return 2;
    }
    const triggers = JSON.parse(readFileSync(triggersPath, "utf8"));
    triggerReport = runTriggerTests(skills, triggers);
  }
  const triggerFailures = triggerReport
    ? triggerReport.total - triggerReport.passed
    : 0;
  const failed = problems.length + triggerFailures;

  if (json) {
    console.log(
      JSON.stringify(
        {
          ok: failed === 0,
          skills: skills.map((s) => s.name),
          problems,
          triggers: triggerReport
            ? {
                passed: triggerReport.passed,
                total: triggerReport.total,
                results: triggerReport.results,
              }
            : null,
        },
        null,
        2,
      ),
    );
    return failed ? 1 : 0;
  }

  console.log(`skills found: ${skills.length} (${skills.map((s) => s.name).join(", ")})`);
  for (const problem of problems) console.log(`FAIL: ${problem}`);
  if (problems.length === 0) console.log("validation: ok");
  if (triggerReport) {
    for (const r of triggerReport.results) {
      const label = r.kind === "positive" ? `expect ${r.expect}` : "expect no match";
      console.log(
        `${r.pass ? "ok  " : "FAIL"} [${r.kind}] ${label}, got ${r.got ?? "none"} (top score ${r.topScore}) — ${r.prompt}`,
      );
    }
    console.log(`trigger tests: ${triggerReport.passed}/${triggerReport.total} passed`);
  }
  console.log(failed ? `skillcheck: FAILED (${failed} problem(s))` : "skillcheck: ok");
  return failed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
