// The side room for big input: finds the tool by its name and does its work here.
import * as convert from "./convert.js";
import * as fake from "./fake.js";
import * as geo from "./geo.js";
import * as jobs from "./jobs.js";
import * as jsonShape from "./json-shape.js";
import * as jsonText from "./json-text.js";
import * as logs from "./logs.js";
import * as schema from "./schema.js";
import * as encoding from "./encoding.js";
import * as tableFiles from "./table-files.js";
import * as tableTools from "./table-tools.js";
import * as toml from "./toml.js";
import * as xml from "./xml.js";
import * as yaml from "./yaml.js";

const TOOLS = { ...convert, ...encoding, ...fake, ...geo, ...logs, ...jobs, ...tableFiles, ...jsonShape, ...jsonText, ...schema, ...tableTools, ...toml, ...xml, ...yaml };

self.onmessage = async ({ data: { id, args } }) => {
  try { self.postMessage({ answer: await TOOLS[id].run.work(...args) }); }
  catch (e) { self.postMessage({ error: e.message || String(e), shown: e.name === "Problem", at: e.at }); }
};
