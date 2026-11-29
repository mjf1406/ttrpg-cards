import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { parseClasses } from "./srd/classes.ts";
import { parseFeats } from "./srd/feats.ts";
import { parseMagicItems } from "./srd/items.ts";
import { extractLines, sliceSection, type FlowLine } from "./srd/lines.ts";
import { parseMonsters } from "./srd/monsters.ts";
import { parseSpells } from "./srd/spells.ts";

const PDF = process.argv[2] ?? "C:\\Users\\mfitz\\Downloads\\SRD_CC_v5.2.1.pdf";
const OUT = path.resolve(import.meta.dir, "../public/jsons");
const SRC_JSON = path.resolve(import.meta.dir, "../src/jsons");

const LICENSE = {
  title: "System Reference Document 5.2.1",
  attribution:
    "This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode.",
  license: "CC-BY-4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/legalcode",
  source: "https://www.dndbeyond.com/srd",
};

function writeJson(dir: string, file: string, value: unknown) {
  return writeFile(path.join(dir, file), `${JSON.stringify(value, null, 2)}\n`);
}

function furniture(value: unknown): number {
  const text = JSON.stringify(value);
  return text.split("System Reference Document").length - 1;
}

function brokenHyphens(value: unknown): string[] {
  const text = JSON.stringify(value);
  return [...text.matchAll(/[A-Za-z]- [a-z]/g)].slice(0, 8).map((match) => match[0]);
}

const lines = await extractLines(PDF);
const classes = sliceSection(lines, /^Classes$/, /^Character Origins$/);
const feats = sliceSection(lines, /^Feats$/, /^Equipment$/);
const spells = sliceSection(lines, /^Spell Descriptions$/, /^Rules Glossary$/);
const items = sliceSection(lines, /^Magic Items A[–-]Z$/, /^Monsters$/);
const monsters = sliceSection(lines, /^Monsters A[–-]Z$/, /^Index$/);

const spellResult = parseSpells(spells);
const itemResult = parseMagicItems(items);
const classResult = parseClasses(classes);
const monsterResult = parseMonsters(monsters);
const featResult = parseFeats(feats);

await mkdir(OUT, { recursive: true });
await mkdir(SRC_JSON, { recursive: true });
await writeJson(OUT, "license.json", LICENSE);
await writeJson(OUT, "spells.json", spellResult.spells);
await writeJson(SRC_JSON, "magic-items.json", itemResult.items);
await writeJson(SRC_JSON, "classes.json", classResult.classes);
await writeJson(SRC_JSON, "monsters.json", monsterResult.monsters);
await writeJson(SRC_JSON, "feats.json", featResult.feats);

const subclassCount = classResult.classes.reduce((sum, item) => sum + item.subclasses.length, 0);
const counts = {
  spells: spellResult.spells.length,
  items: itemResult.items.length,
  classes: classResult.classes.length,
  subclasses: subclassCount,
  monsters: monsterResult.monsters.length,
  animals: monsterResult.monsters.filter((monster) => monster.group === "animal").length,
  feats: featResult.feats.length,
};
// This PDF has 330 stat-block headings. Animals are 95 of those headings.
const expected = { spells: 339, items: 258, classes: 12, subclasses: 12, monsters: 330, feats: 17 };
console.log("counts", counts);
console.log("expected", expected);
console.log("sections", {
  classes: classes.length,
  feats: feats.length,
  spells: spells.length,
  items: items.length,
  monsters: monsters.length,
});

const problems = [
  ...spellResult.problems,
  ...itemResult.problems,
  ...classResult.problems,
  ...monsterResult.problems,
  ...featResult.problems,
];
console.log(`problems ${problems.length}`);
for (const problem of problems.slice(0, 80)) console.log(`- ${problem}`);

const catalogs = {
  spells: spellResult.spells,
  items: itemResult.items,
  classes: classResult.classes,
  monsters: monsterResult.monsters,
  feats: featResult.feats,
};
for (const [name, value] of Object.entries(catalogs)) {
  const pages = furniture(value);
  const hyphens = brokenHyphens(value);
  if (pages || hyphens.length) console.log(name, "furniture", pages, "hyphen samples", hyphens);
}

function findName<T extends { name: string }>(rows: T[], name: string): T | undefined {
  return rows.find((row) => row.name === name);
}

const samples = {
  acid: findName(spellResult.spells, "Acid Splash"),
  aid: findName(spellResult.spells, "Aid"),
  alert: findName(featResult.feats, "Alert"),
  rage: classResult.classes
    .find((item) => item.name === "Barbarian")
    ?.features.find((feature) => feature.name === "Rage"),
  berserker: classResult.classes.find((item) => item.name === "Barbarian")?.subclasses[0],
  bag: findName(itemResult.items, "Bag of Holding"),
  armor: findName(itemResult.items, "Armor, +1, +2, or +3"),
  aboleth: findName(monsterResult.monsters, "Aboleth"),
  wolf: findName(monsterResult.monsters, "Wolf"),
};
for (const [key, value] of Object.entries(samples)) {
  console.log(`\nSAMPLE ${key}`);
  console.log(value ? JSON.stringify(value, null, 2).slice(0, 1200) : "MISSING");
}

const emptySpells = spellResult.spells.filter(
  (spell) => !spell.description && spell.entries.length === 0,
);
console.log("\nempty spell bodies", emptySpells.map((spell) => spell.name).slice(0, 20));
console.log(
  "progression lengths",
  classResult.classes.map((item) => `${item.name}:${item.progression.length}`).join(", "),
);
console.log(
  "option counts",
  classResult.classes.map((item) => `${item.name}:${item.options.length}`).join(", "),
);
console.log(
  "last monsters",
  monsterResult.monsters
    .slice(-5)
    .map((monster) => monster.name)
    .join(", "),
);

const headings = (rows: FlowLine[]) =>
  rows
    .filter((row) => row.role === "chapter" || row.role === "title")
    .map((row) => `p${row.page} ${row.text}`);
console.log("class bounds", headings(classes).slice(0, 4), headings(classes).slice(-3));
console.log("monster bounds", headings(monsters).slice(0, 3), headings(monsters).slice(-4));
