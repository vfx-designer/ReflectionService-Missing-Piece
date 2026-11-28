// @ts-ignore
import { writeFileSync, mkdirSync } from "fs";

const SRC = "sources";

const FILES = [
  {
    url: "https://raw.githubusercontent.com/MaximumADHD/Roblox-Client-Tracker/refs/heads/roblox/ReflectionMetadata.xml",
    out: `${SRC}/ReflectionMetadata.xml`,
  },
  {
    url: "https://raw.githubusercontent.com/MaximumADHD/Roblox-Client-Tracker/refs/heads/roblox/api-docs/en-us.json",
    out: `${SRC}/api-doc.json`,
  },
];

async function main() {
  mkdirSync(SRC, { recursive: true });

  for (const { url, out } of FILES) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
    writeFileSync(out, await res.text());
    console.log(`Updated ${out}`);
  }
}

main().catch((err) => {
  console.error(err.message);
  // @ts-ignore
  process.exit(1);
});