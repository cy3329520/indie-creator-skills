import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  matchSkill,
  parseFrontmatter,
  runTriggerTests,
  tokenize,
  validateSkills,
} from "../tools/skillcheck.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const skillsDir = join(root, "skills");

test("the bundled skills pass validation", () => {
  const { skills, problems } = validateSkills(skillsDir);
  assert.deepEqual(problems, []);
  assert.equal(skills.length, 6);
});

test("trigger tests select the right skill for every sample request", () => {
  const { skills } = validateSkills(skillsDir);
  const triggers = JSON.parse(readFileSync(join(root, "tools/triggers.json"), "utf8"));
  const { results, passed, total } = runTriggerTests(skills, triggers);
  const failures = results.filter((r) => !r.pass);
  assert.deepEqual(failures, [], `trigger failures: ${JSON.stringify(failures)}`);
  assert.equal(passed, total);
  // Every skill has at least 3 positive cases.
  for (const skill of skills) {
    const count = triggers.positives.filter((p) => p.expect === skill.name).length;
    assert.ok(count >= 3, `${skill.name} has only ${count} positive trigger cases`);
  }
});

test("parseFrontmatter reads quoted values and body", () => {
  const parsed = parseFrontmatter('---\nname: demo\ndescription: "Use when testing things thoroughly"\n---\n# Body\n');
  assert.equal(parsed.fields.name, "demo");
  assert.equal(parsed.fields.description, "Use when testing things thoroughly");
  assert.match(parsed.body, /# Body/);
  assert.equal(parseFrontmatter("# no frontmatter"), null);
});

test("tokenize keeps English keywords and CJK bigrams, drops stopwords", () => {
  const tokens = tokenize("Use when checking 字幕体检 for the video");
  assert.ok(tokens.has("checking"));
  assert.ok(tokens.has("字幕"));
  assert.ok(tokens.has("体检"));
  assert.ok(!tokens.has("when"));
  assert.ok(!tokens.has("the"));
});

function writeSkill(base, dirName, content) {
  const dir = join(base, dirName);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "SKILL.md"), content);
}

const VALID_BODY = [
  "## When to use", "x", "## Steps", "x", "## Criteria and thresholds", "x",
  "## Common pitfalls", "x", "## Acceptance criteria", "x",
].join("\n");

test("a deliberately broken skill fixture fails validation", () => {
  const base = mkdtempSync(join(tmpdir(), "skillcheck-"));
  // name/directory mismatch, short description without trigger, missing
  // sections, and a broken relative link.
  writeSkill(base, "broken-skill", [
    "---",
    "name: other-name",
    "description: too short",
    "---",
    "# Broken",
    "## When to use",
    "See [missing](references/nope.md).",
  ].join("\n"));
  const { problems } = validateSkills(base);
  assert.ok(problems.some((p) => p.includes("does not match directory")), problems.join("; "));
  assert.ok(problems.some((p) => p.includes("description length")), problems.join("; "));
  assert.ok(problems.some((p) => p.includes("Use when")), problems.join("; "));
  assert.ok(problems.some((p) => p.includes("Acceptance criteria")), problems.join("; "));
  assert.ok(problems.some((p) => p.includes("broken relative link")), problems.join("; "));
});

test("a minimal valid fixture passes, missing SKILL.md fails", () => {
  const base = mkdtempSync(join(tmpdir(), "skillcheck-"));
  writeSkill(base, "demo-skill", [
    "---",
    "name: demo-skill",
    'description: "Use when demonstrating the validator on a minimal fixture skill inside the automated test suite."',
    "---",
    VALID_BODY,
  ].join("\n"));
  mkdirSync(join(base, "empty-skill"));
  const { skills, problems } = validateSkills(base);
  assert.equal(skills.length, 1);
  assert.deepEqual(problems, ["empty-skill: SKILL.md missing"]);
});

test("matchSkill returns no match below threshold", () => {
  const { skills } = validateSkills(skillsDir);
  assert.equal(matchSkill(skills, "write a poem about the moon").match, null);
});

test("CLI exits 0 on the bundled skills and 2 on bad usage", () => {
  const out = execFileSync("node", [join(root, "tools/skillcheck.mjs")], { encoding: "utf8" });
  assert.match(out, /skillcheck: ok/);
  assert.throws(
    () => execFileSync("node", [join(root, "tools/skillcheck.mjs"), "--bogus"], { encoding: "utf8" }),
    (err) => err.status === 2,
  );
});
