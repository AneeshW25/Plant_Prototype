#!/usr/bin/env node
// parse-plant-docx.js
import path from "node:path";
import mammoth from "mammoth";
import * as cheerio from "cheerio";

const KNOWN_ORGANS = new Set([
    "habit", "stem", "leaf", "inflorescence", "flower",
    "calyx", "corolla", "androecium", "gynoecium",
]);
const IMAGE_CATEGORIES = ["habit", "stem", "leaf", "flower", "fruit"];

function cleanText(s) {
    return (s || "").replace(/\s+/g, " ").trim();
}

function slugify(scientificName) {
    const beforeAuthor = cleanText(scientificName).split("(")[0].trim();
    const binomial = beforeAuthor.split(/\s+/).slice(0, 2).join(" ");
    return binomial
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}

export async function parsePlantDocx(filePath) {
    const { value: html } = await mammoth.convertToHtml({ path: filePath });
    const $ = cheerio.load(html);

    const paragraphs = [];
    const synonymListItems = [];
    $("body")
        .children()
        .each((_, el) => {
            const tag = el.tagName?.toLowerCase();
            if (tag === "p") {
                const text = cleanText($(el).text());
                if (text) paragraphs.push(text);
            } else if (tag === "ul" || tag === "ol") {
                $(el)
                    .find("li")
                    .each((__, li) => {
                        const text = cleanText($(li).text());
                        if (text) synonymListItems.push(text);
                    });
                paragraphs.push("__SYNONYM_LIST__");
            }
        });

    const scientificName = paragraphs[0] || path.basename(filePath, ".docx");
    const get = (label) => {
        const line = paragraphs.find((p) => p.toLowerCase().startsWith(label.toLowerCase()));
        return line ? cleanText(line.slice(line.indexOf(":") + 1)) : null;
    };
    const sanskritName = get("Sanskrit name:");
    const commonName = get("Common Names:");
    const etymologyLines = paragraphs
        .filter((p) => p.toLowerCase().startsWith("etymology:") || p.toLowerCase().includes("species name"))
        .join(" ");
    const family = (paragraphs.find((p) => /^Family-/i.test(p)) || "").replace(/^Family-\s*/i, "") || null;
    const genus = (paragraphs.find((p) => /^Genus\s*-/i.test(p)) || "").replace(/^Genus\s*-\s*/i, "") || null;

    const synonymsStart = paragraphs.findIndex((p) => /^Synonyms$/i.test(p));
    const descriptionStart = paragraphs.findIndex((p) => /^Description:?$/i.test(p));
    const inlineSynonymLines =
        synonymsStart !== -1
            ? paragraphs
                .slice(synonymsStart + 1, descriptionStart !== -1 ? descriptionStart : paragraphs.length)
                .filter((p) => p !== "__SYNONYM_LIST__")
            : [];
    const synonymLines = synonymListItems.length ? synonymListItems : inlineSynonymLines;

    const synonyms = synonymLines.map((line) => {
        const match = line.match(/^(.*?)\s+in\s+(.*)$/);
        return match
            ? { name: cleanText(match[1]), citation: cleanText(match[2]) }
            : { name: line, citation: null };
    });

    const traitsByOrgan = new Map();
    let floweringSeason = null;
    let fruitingSeason = null;

    $("table").each((_, table) => {
        const rows = [];
        $(table)
            .find("tr")
            .each((__, tr) => {
                const cells = [];
                $(tr)
                    .find("td,th")
                    .each((___, td) => cells.push(cleanText($(td).text())));
                rows.push(cells);
            });

        const isTraitsTable = rows.some((r) => r.length === 3 && KNOWN_ORGANS.has(r[0].toLowerCase()));
        if (!isTraitsTable) return;

        let currentOrgan = null;
        for (const row of rows) {
            let organ, field, value;
            if (row.length >= 3) {
                [organ, field, value] = row;
                organ = cleanText(organ);
                currentOrgan = organ;
            } else if (row.length === 2 && currentOrgan) {
                [field, value] = row;
                organ = currentOrgan;
            } else {
                continue;
            }

            if (/flowering and fruiting seasons/i.test(organ)) {
                const seasonText = value || field;
                if (seasonText) {
                    const parts = seasonText.split(/[-–]/);
                    floweringSeason = floweringSeason || cleanText(parts[0] || "");
                    fruitingSeason = fruitingSeason || cleanText(parts[1] || parts[0] || "");
                }
                continue;
            }

            if (!KNOWN_ORGANS.has(organ.toLowerCase())) continue;
            if (!field && !value) continue;

            if (!traitsByOrgan.has(organ)) traitsByOrgan.set(organ, {});
            if (field) traitsByOrgan.get(organ)[field] = value || "";
            else if (value) traitsByOrgan.get(organ).Description = value;
        }
    });

    const traits = Object.fromEntries(traitsByOrgan);
    const description =
        traits.Habit?.Description ||
        Object.values(traits.Habit || {})[0] ||
        "";

    const slug = slugify(scientificName);

    return {
        id: slug,
        slug,
        name: scientificName,
        sanskritName: sanskritName || " - ",
        commonName: commonName || "",
        etymology: etymologyLines || "",
        classification: { family, genus, species: scientificName },
        synonyms,
        floweringSeason,
        fruitingSeason,
        description,
        traits,
        images: Object.fromEntries(IMAGE_CATEGORIES.map((c) => [c, []])),
    };
}

async function main() {
    const filePath = process.argv[2];
    if (!filePath) {
        console.error("Usage: node parse-plant-docx.js <path-to-species.docx>");
        process.exit(1);
    }
    const result = await parsePlantDocx(filePath);
    console.log(JSON.stringify(result, null, 2));
}

main();

