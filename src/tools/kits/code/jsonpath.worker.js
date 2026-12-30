import { askJson } from "./jsonpath-run.js";
self.onmessage = ({ data }) => self.postMessage(askJson(data.text, data.path));
