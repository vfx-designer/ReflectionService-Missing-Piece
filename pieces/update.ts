// @ts-ignore
import { readFileSync, writeFileSync, mkdirSync } from "fs";

const SRC = "sources";
const OUT = "pieces";
const PREFIX = "@roblox/globaltype/";

const EVENT_RE = /(Changed|Added|Removed|Touched|TouchEnded|Activated|Deactivated|Died|Triggered|Ended|Started|Stopped|Fired|Chatted|Equipped|Unequipped|Seated|Unseated|Destroying|Destroyed|Pressed|Released|Clicked|Enter|Leave|Moved|Began|Finished|Completed|Failed|Loaded|Disconnected|Opened|Closed|Spawned|Focused|Lost|Gained|Hit|Heartbeat|Stepped|Input)$|^(Mouse|Button\d|Child|Descendant|Player|Touch|OnServer|OnClient)/;

type Val = number | string;
type Entry = { Description: string; Params?: string[]; Return?: string };
type Raw = { desc?: string; self: boolean; params: Record<number, string>; returns: Record<number, string> };

const docs: Record<string, { documentation?: string }> = JSON.parse(
  readFileSync(`${SRC}/api-doc.json`, "utf8")
);
const xml = readFileSync(`${SRC}/ReflectionMetadata.xml`, "utf8");

const clean = (s: string) =>
  s.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const get = (block: string, name: string) =>
  block.match(new RegExp(`<string name="${name}">([^<]*)</string>`))?.[1];
const docOf = (key: string) => clean(docs[PREFIX + key]?.documentation ?? "");
const value = (order: string, doc: string): Val | undefined =>
  order && doc ? `${order}_${doc}` : order ? Number(order) : doc || undefined;
const toList = (m: Record<number, string>) =>
  Object.keys(m).map(Number).sort((a, b) => a - b).map((i) => m[i]).filter(Boolean);

// XML: instance classes, class order, property order
const xmlClassOrder: Record<string, string> = {};
const xmlPropOrder: Record<string, Record<string, string>> = {};

for (const cls of xml.split('<Item class="ReflectionMetadataClass">').slice(1)) {
  const className = get(cls, "Name");
  if (!className) continue;
  xmlClassOrder[className] = get(cls, "ExplorerOrder")?.trim() ?? "";

  for (const member of cls.split('<Item class="ReflectionMetadataMember">').slice(1)) {
    const name = get(member, "Name");
    const order = get(member, "PropertyOrder")?.trim();
    if (name && order !== undefined) (xmlPropOrder[className] ??= {})[name] = order;
  }
}

const isUpper = (s: string) => /^[A-Z]/.test(s);
const isInstance = (cls: string) => cls in xmlClassOrder && isUpper(cls);

// api-doc: group by Class.Member. Keys: Class.Member, Class.Member/param/N, Class.Member/return/N
const raw: Record<string, Record<string, Raw>> = {};

for (const key of Object.keys(docs)) {
  if (!key.startsWith(PREFIX)) continue;
  const [head, kind, idxStr] = key.slice(PREFIX.length).split("/");
  const dot = head.indexOf(".");
  if (dot === -1) continue;

  const cls = head.slice(0, dot);
  const mem = head.slice(dot + 1);
  // Skip signal helpers like Touched.Connect (member contains a dot)
  if (!isInstance(cls) || mem.includes(".")) continue;

  const r = ((raw[cls] ??= {})[mem] ??= { self: false, params: {}, returns: {} });
  const text = clean(docs[key]?.documentation ?? "");
  const idx = Number(idxStr);

  if (!kind) r.desc = text;
  else if (kind === "param") {
    if (idx === 0) r.self = true; // param 0 is the object itself
    else r.params[idx] = text;
  } else if (kind === "return") r.returns[idx] = text;
}

const classes: Record<string, Val> = {};
const properties: Record<string, Record<string, Val>> = {};
const events: Record<string, Record<string, Entry>> = {};
const methods: Record<string, Record<string, Entry>> = {};

for (const className of Object.keys(xmlClassOrder)) {
  const v = value(xmlClassOrder[className], docOf(className));
  if (v !== undefined) classes[className] = v;
}

// Properties from XML: order and/or description
for (const [cls, members] of Object.entries(xmlPropOrder)) {
  if (!isUpper(cls)) continue;
  for (const [name, order] of Object.entries(members)) {
    if (!isUpper(name)) continue;
    const v = value(order, docOf(`${cls}.${name}`));
    if (v !== undefined) (properties[cls] ??= {})[name] = v;
  }
}

// Everything else from api-doc
for (const [cls, members] of Object.entries(raw)) {
  if (!isUpper(cls)) continue;
  for (const [mem, r] of Object.entries(members)) {
    if (!isUpper(mem)) continue;
    if (xmlPropOrder[cls]?.[mem] !== undefined) continue;

    const params = toList(r.params);
    const ret = toList(r.returns).join(" | ");
    const desc = r.desc ?? "";

    // Method: has param 0 (the object itself)
    if (r.self) {
      const entry: Entry = { Description: desc };
      if (params.length) entry.Params = params;
      if (ret) entry.Return = ret;
      (methods[cls] ??= {})[mem] = entry;
      continue;
    }

    // Event: name matches event pattern
    if (EVENT_RE.test(mem)) {
      const entry: Entry = { Description: desc };
      if (params.length) entry.Params = params;
      if (ret) entry.Return = ret;
      (events[cls] ??= {})[mem] = entry;
      continue;
    }

    // Anything else (CurrentCamera, etc.) is a property, description only
    if (desc) (properties[cls] ??= {})[mem] = desc;
  }
}

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/classes.json`, JSON.stringify(classes, null, 2));
writeFileSync(`${OUT}/properties.json`, JSON.stringify(properties, null, 2));
writeFileSync(`${OUT}/events.json`, JSON.stringify(events, null, 2));
writeFileSync(`${OUT}/methods.json`, JSON.stringify(methods, null, 2));
console.log(`Done: ${OUT}/`);