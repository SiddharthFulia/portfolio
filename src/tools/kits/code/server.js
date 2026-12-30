// Files for the machine a program runs on: images, compose files, SSH, systemd
// and nginx. Versions are the ones that get updates at the end of 2026.
import { problem } from "../../problem.js";
import { lines, quoted, show } from "./common.js";
import { firstCommand, toYaml } from "./shell.js";

const portOf = (s, what = "The port") => { const n = Number(String(s).trim()); if (!Number.isInteger(n) || n < 1 || n > 65535) problem(`${what} is a number from 1 to 65535.`); return n; };
const exec = (cmd, example) => { if (!cmd.trim()) problem(`Write the command that starts it, for example ${example}.`); const { words, rest } = firstCommand(cmd); return rest || /\$/.test(cmd) ? `CMD ${JSON.stringify(["sh", "-c", cmd.trim()])}` : `CMD ${JSON.stringify(words).replace(/","/g, '", "')}`; };

// ── Dockerfile ─────────────────────────────────────────────────
const PM = { npm: ["package.json package-lock.json", "", "npm ci", "npm run build", "npm prune --omit=dev"], pnpm: ["package.json pnpm-lock.yaml", "RUN npm install -g pnpm\n", "pnpm install --frozen-lockfile", "pnpm run build", "pnpm prune --prod"], yarn: ["package.json yarn.lock", "", "yarn install --frozen-lockfile", "yarn build", "yarn install --production --frozen-lockfile"] };
const nodeBuild = (v) => { const [files, tool, install, build] = PM[v.pm]; return `FROM node:24-alpine AS build\nWORKDIR /app\n${tool}COPY ${files} ./\nRUN ${install}\nCOPY . .\n${v.build || v.kind === "static" ? `RUN ${build}\n` : ""}`; };
const IMAGES = {
  node: (v) => `${nodeBuild(v)}RUN ${PM[v.pm][4]}\n\nFROM node:24-alpine\nENV NODE_ENV=production\nWORKDIR /app\nCOPY --from=build --chown=node:node /app ./\nUSER node\nEXPOSE ${v.port}\n${exec(v.start, "node server.js")}\n`,
  static: (v) => `${nodeBuild(v)}\nFROM nginx:stable-alpine\nCOPY --from=build /app/${v.out.trim().replace(/^[./]+|\/+$/g, "") || "dist"} /usr/share/nginx/html\nEXPOSE 80\n`,
  python: (v) => `FROM python:3.14-slim\nENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1\nWORKDIR /app\nCOPY requirements.txt ./\nRUN pip install --no-cache-dir -r requirements.txt\nCOPY . .\nRUN useradd --create-home app\nUSER app\nEXPOSE ${v.port}\n${exec(v.start, "gunicorn -b 0.0.0.0:8000 app:app")}\n`,
  go: (v) => `FROM golang:1.26-alpine AS build\nWORKDIR /src\nCOPY go.mod go.sum ./\nRUN go mod download\nCOPY . .\nRUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /app .\n\nFROM gcr.io/distroless/static-debian12:nonroot\nCOPY --from=build /app /app\nEXPOSE ${v.port}\nENTRYPOINT ["/app"]\n`,
  java: (v) => `FROM maven:3.9-eclipse-temurin-21 AS build\nWORKDIR /src\nCOPY pom.xml ./\nRUN mvn -B dependency:go-offline\nCOPY src ./src\nRUN mvn -B package -DskipTests\n\nFROM eclipse-temurin:21-jre\nWORKDIR /app\nCOPY --from=build /src/target/*.jar app.jar\nUSER 1000\nEXPOSE ${v.port}\nENTRYPOINT ["java", "-jar", "app.jar"]\n`,
  rust: (v) => `FROM rust:1-slim-bookworm AS build\nWORKDIR /src\nCOPY . .\nRUN cargo build --release --locked\n\nFROM debian:bookworm-slim\nRUN useradd --create-home app\nCOPY --from=build /src/target/release/${v.bin.trim() || "app"} /usr/local/bin/app\nUSER app\nEXPOSE ${v.port}\nENTRYPOINT ["app"]\n`,
};
const LEAVE = { node: "node_modules\ndist\nbuild\n.next\ncoverage", static: "node_modules\ndist\nbuild\ncoverage", python: "__pycache__\n*.pyc\n.venv\nvenv\n.pytest_cache", go: "*.test\nbin", java: "target\n*.class", rust: "target" };
const START = { node: "node server.js", python: "gunicorn -b 0.0.0.0:8000 app:app" };
export const dockerfileMaker = {
  kind: "form",
  fields: [
    { id: "kind", label: "The program", type: "choice", options: [["node", "Node.js server"], ["static", "Website built with Node.js"], ["python", "Python"], ["go", "Go"], ["java", "Java with Maven"], ["rust", "Rust"]] },
    { id: "pm", label: "Packages with", type: "choice", options: [["npm", "npm"], ["pnpm", "pnpm"], ["yarn", "yarn"]], when: (v) => ["node", "static"].includes(v.kind) },
    { id: "build", label: "Has a build step", type: "switch", default: true, when: (v) => v.kind === "node" },
    { id: "out", label: "Folder of the finished site", type: "text", default: "dist", when: (v) => v.kind === "static" },
    { id: "bin", label: "Name in Cargo.toml", type: "text", default: "tea-timer", when: (v) => v.kind === "rust" },
    { id: "start", label: "Command that starts it", type: "text", wide: true, default: "", placeholder: "node server.js, or gunicorn -b 0.0.0.0:8000 app:app", when: (v) => v.kind in START },
    { id: "port", label: "Port", type: "number", default: "3000", when: (v) => v.kind !== "static" },
  ],
  about: "Built in one step and run in a second, small one, without the tools and without root.",
  compute(v) {
    if (/[^\w./-]/.test(v.kind === "static" ? v.out : v.kind === "rust" ? v.bin : "")) problem("A folder or a name may only have letters, digits, . / _ and - here.");
    const port = v.kind === "static" ? 80 : portOf(v.port), text = IMAGES[v.kind]({ ...v, port, start: v.start.trim() || (START[v.kind] ?? "").replace(":8000", `:${port}`) });
    return { text: `# syntax=docker/dockerfile:1\n${text}`, label: "Dockerfile", lang: "docker", file: "Dockerfile", node: show("CodeBox", { text: `.git\n.gitignore\n.env\n.env.*\n*.log\nDockerfile\ncompose.yaml\nREADME.md\n${LEAVE[v.kind]}\n`, label: ".dockerignore", lang: "conf", file: "dockerignore.txt" }), rows: [["Build it", "docker build -t my-app ."], ["Run it", `docker run --rm -p ${port === 80 ? 8080 : port}:${port} my-app`]], note: v.kind === "static" ? "When the site changes its address without loading a page, nginx needs try_files as well. The nginx tool on this shelf writes it." : "Inside of a container the program has to listen on 0.0.0.0, not on 127.0.0.1. Otherwise nobody reaches it." };
  },
};

// ── Compose ────────────────────────────────────────────────────
const check = (test) => ({ test: ["CMD-SHELL", test], interval: "10s", timeout: "5s", retries: 5 });
export const composeMaker = {
  kind: "form",
  fields: [
    { id: "from", label: "Your program comes from", type: "choice", options: [["build", "This folder"], ["image", "An image"]] },
    { id: "image", label: "Image", type: "text", default: "ghcr.io/example/shop:1.4", when: (v) => v.from === "image" },
    { id: "port", label: "Its port", type: "number", default: "3000" },
    { id: "db", label: "Database", type: "choice", options: [["postgres", "PostgreSQL"], ["mysql", "MySQL"], ["mongo", "MongoDB"], ["none", "None"]] },
    { id: "redis", label: "Redis", type: "switch", default: true },
    { id: "mail", label: "Mail catcher for testing", type: "switch", hint: "Shows every mail in the browser and sends none of them." },
    { id: "open", label: "Reach the database from this computer", type: "switch" },
  ],
  about: "Passwords stay in a file named .env next to it, which does not belong into git.",
  compute(v) {
    const port = portOf(v.port), app = v.from === "image" ? { image: v.image.trim() || problem("Write the name of the image, for example nginx:stable.") } : { build: "." }, services = { app }, volumes = {}, env = {}, dot = [], needs = {};
    const local = (p) => (v.open ? { ports: [`127.0.0.1:${p}:${p}`] } : {});
    Object.assign(app, { restart: "unless-stopped", ports: [`${port}:${port}`], environment: env });
    if (v.db === "postgres") { env.DATABASE_URL = "postgres://app:${DB_PASSWORD}@db:5432/app"; services.db = { image: "postgres:17-alpine", restart: "unless-stopped", ...local(5432), environment: { POSTGRES_USER: "app", POSTGRES_PASSWORD: "${DB_PASSWORD}", POSTGRES_DB: "app" }, volumes: ["db:/var/lib/postgresql/data"], healthcheck: check("pg_isready -U app") }; }
    if (v.db === "mysql") { env.DATABASE_URL = "mysql://app:${DB_PASSWORD}@db:3306/app"; services.db = { image: "mysql:8.4", restart: "unless-stopped", ...local(3306), environment: { MYSQL_USER: "app", MYSQL_PASSWORD: "${DB_PASSWORD}", MYSQL_DATABASE: "app", MYSQL_RANDOM_ROOT_PASSWORD: "yes" }, volumes: ["db:/var/lib/mysql"], healthcheck: check("mysqladmin ping -h 127.0.0.1 -u app -p$$MYSQL_PASSWORD") }; }
    if (v.db === "mongo") { env.DATABASE_URL = "mongodb://app:${DB_PASSWORD}@db:27017/app?authSource=admin"; services.db = { image: "mongo:8", restart: "unless-stopped", ...local(27017), environment: { MONGO_INITDB_ROOT_USERNAME: "app", MONGO_INITDB_ROOT_PASSWORD: "${DB_PASSWORD}" }, volumes: ["db:/data/db"], healthcheck: check("mongosh --quiet --eval 'db.adminCommand({ ping: 1 })'") }; }
    if (v.db !== "none") { volumes.db = null; needs.db = { condition: "service_healthy" }; dot.push("DB_PASSWORD=change-me-only-letters-and-digits"); }
    if (v.redis) { env.REDIS_URL = "redis://redis:6379"; services.redis = { image: "redis:7-alpine", restart: "unless-stopped", ...local(6379), volumes: ["redis:/data"], healthcheck: check("redis-cli ping") }; volumes.redis = null; needs.redis = { condition: "service_healthy" }; }
    if (v.mail) { env.SMTP_URL = "smtp://mail:1025"; services.mail = { image: "axllent/mailpit", restart: "unless-stopped", ports: ["127.0.0.1:8025:8025"] }; }
    if (!Object.keys(env).length) delete app.environment;
    if (Object.keys(needs).length) app.depends_on = needs;
    const parts = [toYaml({ services }).replace(/\n(?= {2}\w)/g, "\n\n").replace("services:\n\n", "services:\n"), Object.keys(volumes).length ? toYaml({ volumes }) : ""].filter(Boolean);
    return { text: parts.join("\n"), label: "compose.yaml", lang: "yaml", file: "compose.yaml", node: dot.length ? show("CodeBox", { text: `${dot.join("\n")}\n`, label: ".env", lang: "conf", file: "env.txt" }) : undefined, rows: [["Start it", "docker compose up -d"], ["See what it says", "docker compose logs -f app"], ["Stop it", "docker compose down"]], note: "In this network the services find each other by their names, so the database is db and not localhost." };
  },
};

// ── docker run -> compose ──────────────────────────────────────
const LIST = "list", ONE = "one", ON = "on";
const FLAGS = { p: [LIST, "ports"], publish: [LIST, "ports"], v: [LIST, "volumes"], volume: [LIST, "volumes"], e: [LIST, "environment"], env: [LIST, "environment"], "env-file": [LIST, "env_file"], name: [ONE, "container_name"], restart: [ONE, "restart"], network: [LIST, "networks"], net: [LIST, "networks"], w: [ONE, "working_dir"], workdir: [ONE, "working_dir"], u: [ONE, "user"], user: [ONE, "user"], entrypoint: [ONE, "entrypoint"], h: [ONE, "hostname"], hostname: [ONE, "hostname"], l: [LIST, "labels"], label: [LIST, "labels"], "cap-add": [LIST, "cap_add"], "cap-drop": [LIST, "cap_drop"], device: [LIST, "devices"], dns: [LIST, "dns"], "add-host": [LIST, "extra_hosts"], m: [ONE, "mem_limit"], memory: [ONE, "mem_limit"], cpus: [ONE, "cpus"], "shm-size": [ONE, "shm_size"], expose: [LIST, "expose"], tmpfs: [LIST, "tmpfs"], platform: [ONE, "platform"], pull: [ONE, "pull_policy"], "security-opt": [LIST, "security_opt"], "stop-signal": [ONE, "stop_signal"], ipc: [ONE, "ipc"], pid: [ONE, "pid"], runtime: [ONE, "runtime"], "group-add": [LIST, "group_add"], "volumes-from": [LIST, "volumes_from"], init: [ON, "init"], privileged: [ON, "privileged"], "read-only": [ON, "read_only"], t: [ON, "tty"], tty: [ON, "tty"], i: [ON, "stdin_open"], interactive: [ON, "stdin_open"], d: [ON, null], detach: [ON, null], rm: [ON, "rm"], P: [ON, "all"], "publish-all": [ON, "all"], mount: [LIST, "mount"], "log-driver": [ONE, "log"], "log-opt": [LIST, "logopt"], ulimit: [LIST, "ulimit"], sysctl: [LIST, "sysctls"], gpus: [ONE, "gpus"], "health-cmd": [ONE, "h_test"], "health-interval": [ONE, "h_interval"], "health-timeout": [ONE, "h_timeout"], "health-retries": [ONE, "h_retries"], "health-start-period": [ONE, "h_start_period"], "no-healthcheck": [ON, "h_none"], "stop-timeout": [ONE, "stop"], "network-alias": [LIST, "alias"], ip: [ONE, "skip"], cidfile: [ONE, "skip"], "sig-proxy": [ON, null], a: [LIST, "skip"], attach: [LIST, "skip"] };
export function readRun(text) {
  const { words, vars, rest } = firstCommand(text);
  let i = 0;
  while (["sudo", "docker", "podman", "container", "run"].includes(words[i])) i += 1;
  if (!words.slice(0, i).includes("run")) problem("Paste a whole command that starts with docker run.");
  const got = {}, unknown = [];
  const put = (name, value) => { const f = FLAGS[name]; if (!f) { unknown.push(name); return; } if (f[1] == null) return; if (f[0] === LIST) (got[f[1]] ??= []).push(value); else got[f[1]] = f[0] === ON ? value !== "false" : value; };
  for (; i < words.length; i++) {
    const w = words[i];
    if (w === "--") { i += 1; break; }
    if (!w.startsWith("-") || w === "-") break;
    if (w.startsWith("--")) { const k = w.indexOf("="), name = w.slice(2, k < 0 ? undefined : k), f = FLAGS[name]; if (k >= 0) put(name, w.slice(k + 1)); else if (!f) problem(`I don't know --${name.slice(0, 40)}. Write it as --${name.slice(0, 40)}=value or take it out, so that the image can be found.`); else if (f[0] === ON) put(name, "true"); else { i += 1; if (words[i] == null) problem(`After --${name} something is missing.`); put(name, words[i]); } continue; }
    for (let k = 1; k < w.length; k++) { const f = FLAGS[w[k]]; if (!f) problem(`I don't know -${w[k]}. Take it out, so that the image can be found.`); if (f[0] === ON) { put(w[k], "true"); continue; } const value = w.slice(k + 1).replace(/^=/, "") || words[(i += 1)]; if (value == null) problem(`After -${w[k]} something is missing.`); put(w[k], value); break; }
  }
  const image = words[i];
  if (!image) problem("There is no image in this command. It is the first word after the options, for example nginx:stable.");
  return { got, image, command: words.slice(i + 1), unknown, vars, rest };
}
export const dockerRunToCompose = {
  kind: "text",
  input: { label: "docker run …", demo: true, mono: true, sample: "docker run -d --name shop-db \\\n  -p 5432:5432 \\\n  -e POSTGRES_PASSWORD=secret \\\n  -v db-data:/var/lib/postgresql/data \\\n  --restart unless-stopped \\\n  postgres:17-alpine" },
  output: { label: "compose.yaml", lang: "yaml", file: "compose.yaml" },
  run(text) {
    const { got, image, command, unknown, vars, rest } = readRun(text), notes = [];
    const dollar = (t) => t.replace(/\$(?:\{?(\w+))?/g, (m, n) => (n && vars.includes(n) ? m : `$${m}`)); // $$ keeps compose from filling it in
    const s = { image }, copy = (k) => { if (got[k] !== undefined) s[k] = got[k]; };
    ["container_name", "hostname", "restart", "platform", "pull_policy", "init", "privileged", "read_only", "tty", "stdin_open", "user", "working_dir"].forEach(copy);
    if (got.restart?.startsWith("on-failure")) s.restart = got.restart;
    if (got.entrypoint !== undefined) s.entrypoint = got.entrypoint === "" ? [] : [got.entrypoint];
    if (command.length) s.command = command.map(dollar);
    copy("ports"); copy("expose");
    if (got.environment) { s.environment = got.environment.map(dollar); if (got.environment.some((e) => !e.includes("="))) notes.push("A variable without a value is taken from your own shell."); }
    copy("env_file");
    const named = [], vols = (got.volumes ?? []).map((v) => { const from = v.split(":")[0]; if (v.includes(":") && /^[a-zA-Z0-9][\w.-]+$/.test(from)) named.push(from); return v.replace(/^\$\(pwd\)|^\$\{?PWD\}?/, "."); });
    const mounts = (got.mount ?? []).map((m) => { const o = Object.fromEntries(m.split(",").map((p) => { const k = p.indexOf("="); return k < 0 ? [p, "true"] : [p.slice(0, k), p.slice(k + 1)]; })), type = o.type ?? "volume", source = o.source ?? o.src, target = o.target ?? o.destination ?? o.dst; if (!target) problem("A --mount needs a target, for example type=volume,source=data,target=/data."); if (type === "volume" && source) named.push(source); return { type, source, target, ...("readonly" in o || "ro" in o ? { read_only: true } : {}) }; });
    if (vols.length || mounts.length) s.volumes = [...vols, ...mounts];
    ["volumes_from", "tmpfs", "devices", "cap_add", "cap_drop", "security_opt", "group_add", "dns", "extra_hosts", "labels", "sysctls", "mem_limit", "shm_size", "ipc", "pid", "runtime", "stop_signal"].forEach(copy);
    if (got.cpus !== undefined) s.cpus = Number(got.cpus) || problem("--cpus takes a number, for example 1.5.");
    if (got.stop !== undefined) s.stop_grace_period = `${got.stop}s`;
    if (got.log || got.logopt) s.logging = { driver: got.log, options: got.logopt ? Object.fromEntries(got.logopt.map((o) => { const k = o.indexOf("="); return [o.slice(0, k), o.slice(k + 1)]; })) : undefined };
    if (got.ulimit) s.ulimits = Object.fromEntries(got.ulimit.map((u) => { const [k, v = ""] = u.split("="), [soft, hard] = v.split(":"); return [k, hard ? { soft: Number(soft), hard: Number(hard) } : Number(soft)]; }));
    if (got.gpus) s.gpus = got.gpus === "all" ? "all" : [{ count: Number(got.gpus) || undefined, ...(Number(got.gpus) ? {} : { driver: "nvidia" }) }];
    if (got.h_none) s.healthcheck = { disable: true }; else if (got.h_test) s.healthcheck = { test: ["CMD-SHELL", got.h_test], interval: got.h_interval, timeout: got.h_timeout, retries: got.h_retries && Number(got.h_retries), start_period: got.h_start_period };
    const nets = got.networks ?? [], mode = nets.find((n) => /^(host|none|bridge|container:.*)$/.test(n)), own = nets.filter((n) => n !== mode);
    if (mode && mode !== "bridge") s.network_mode = mode; else if (own.length) s.networks = got.alias ? Object.fromEntries(own.map((n) => [n, { aliases: got.alias }])) : own;
    const name = (got.container_name ?? image.split("/").at(-1).split(/[:@]/)[0]).toLowerCase().replace(/[^a-z0-9_-]+/g, "-") || "app";
    const file = { services: { [name]: s } };
    if (named.length) file.volumes = Object.fromEntries([...new Set(named)].map((n) => [n, null]));
    if (own.length && !(mode && mode !== "bridge")) file.networks = Object.fromEntries(own.map((n) => [n, { external: true }]));
    if (own.length) notes.push("The network is expected to be there already. Take external away and compose makes it.");
    if (named.length) notes.push("Compose puts the name of the project in front of a new volume. To use the one you have, write external: true under it.");
    if (got.rm) notes.push("--rm has no counterpart: docker compose down removes the container.");
    if (got.all) notes.push("-P gives out free ports. Name them under ports instead.");
    if (unknown.length) notes.push(`Left out, since I don't know it: --${unknown.join(", --").slice(0, 100)}.`);
    if (rest && rest !== "\n") notes.push(`Everything after ${rest} was left out.`); else if (rest) notes.push("Only the first command was taken.");
    if (!notes.length && /password|secret|token|key/i.test((got.environment ?? []).join())) notes.push("There is a password in it. Better write ${NAME} here and the value into .env.");
    return { text: toYaml(file).replace(/\n(?=(volumes|networks):\n)/g, "\n\n"), note: notes.slice(0, 3).join(" ") || undefined };
  },
};

// ── SSH ────────────────────────────────────────────────────────
export const sshConfig = {
  kind: "form",
  fields: [
    { id: "name", label: "Short name", type: "text", default: "shop" },
    { id: "host", label: "Address of the server", type: "text", default: "203.0.113.10" },
    { id: "user", label: "User", type: "text", default: "deploy" },
    { id: "port", label: "Port", type: "number", default: "22" },
    { id: "key", label: "Key file", type: "text", default: "~/.ssh/id_ed25519" },
    { id: "jump", label: "Through another server first", type: "text", default: "", placeholder: "ada@gate.example.com" },
    { id: "tunnel", label: "Ports to bring here, one in a line", type: "area", rows: 2, default: "5433 localhost:5432", hint: "The port here, then the address as the server sees it." },
    { id: "alive", label: "Keep quiet connections open", type: "switch", default: true },
    { id: "agent", label: "Take my keys along", type: "switch", hint: "Only for servers you trust: whoever is root there can use them." },
  ],
  compute(v) {
    const word = (s, what, example) => { const t = s.trim(); if (!t) problem(`Write ${what}, for example ${example}.`); if (/[\s"#]/.test(t)) problem(`${quoted(t)} has a space or a sign that does not belong there.`); return t; };
    const name = word(v.name, "a short name", "shop"), host = word(v.host, "the address of the server", "203.0.113.10"), port = portOf(v.port), out = [`Host ${name}`, `HostName ${host}`];
    if (v.user.trim()) out.push(`User ${word(v.user)}`);
    if (port !== 22) out.push(`Port ${port}`);
    if (v.key.trim()) out.push(`IdentityFile ${/\s/.test(v.key.trim()) ? `"${v.key.trim()}"` : v.key.trim()}`, "IdentitiesOnly yes");
    if (v.jump.trim()) out.push(`ProxyJump ${word(v.jump)}`);
    for (const l of lines(v.tunnel).map((x) => x.trim()).filter(Boolean)) { const m = /^(\d+)[\s:]+(\S+):(\d+)$/.exec(l); if (!m) problem(`Write a port to bring here like 5433 localhost:5432, not ${quoted(l)}.`); out.push(`LocalForward ${portOf(m[1])} ${m[2]}:${portOf(m[3])}`); }
    if (v.alive) out.push("ServerAliveInterval 60", "ServerAliveCountMax 3");
    if (v.agent) out.push("ForwardAgent yes");
    const pub = v.key.trim() ? `${v.key.trim()}.pub` : "~/.ssh/id_ed25519.pub";
    return { text: `${out.join("\n    ")}\n`, label: "For ~/.ssh/config", lang: "conf", file: "ssh-config.txt", rows: [["Connect", `ssh ${name}`], ["Copy a file there", `scp report.pdf ${name}:~/`], ["Make a key first", `ssh-keygen -t ed25519 -f ${v.key.trim() || "~/.ssh/id_ed25519"}`], ["Bring the key there", `ssh-copy-id -i ${pub} ${name}`]], note: "The file may only be readable for you: chmod 600 ~/.ssh/config. The first entry that fits wins, so general ones (Host *) belong at the end." };
  },
};

// ── systemd ────────────────────────────────────────────────────
const TIMES = { daily: "*-*-* 03:00:00", hourly: "hourly", weekly: "Mon *-*-* 03:00:00", minutes: "*:0/15" };
export const systemdUnit = {
  kind: "form",
  fields: [
    { id: "kind", label: "It should", type: "choice", options: [["run", "Always run"], ["timer", "Run at times"]] },
    { id: "name", label: "Name", type: "text", default: "shop" },
    { id: "about", label: "What it is", type: "text", default: "The shop" },
    { id: "cmd", label: "Command, with its whole path", type: "text", wide: true, default: "/usr/bin/node /srv/shop/server.js" },
    { id: "dir", label: "Folder it works in", type: "text", default: "/srv/shop" },
    { id: "user", label: "User", type: "text", default: "shop" },
    { id: "env", label: "Variables, one in a line", type: "area", rows: 2, default: "NODE_ENV=production\nPORT=3000" },
    { id: "when", label: "When", type: "choice", options: [["daily", "Every night"], ["hourly", "Every hour"], ["weekly", "Mondays"], ["minutes", "Every 15 min"], ["own", "Own"]], when: (v) => v.kind === "timer" },
    { id: "own", label: "OnCalendar", type: "text", default: "Mon..Fri *-*-* 09:30:00", hint: "Test it with systemd-analyze calendar.", when: (v) => v.kind === "timer" && v.when === "own" },
    { id: "lock", label: "Lock it in", type: "switch", default: true, hint: "It sees no home folders and can't write into the system." },
  ],
  compute(v) {
    const name = v.name.trim().replace(/\.(service|timer)$/, ""), cmd = v.cmd.trim(), timer = v.kind === "timer";
    if (!/^[\w:.\\-]+$/.test(name)) problem("The name may only have letters, digits, - and _, for example shop.");
    if (!cmd) problem("Write the command that starts it, for example /usr/bin/node /srv/shop/server.js.");
    if (!/^[-@:+!]*\//.test(cmd)) problem(`Write the whole path of the command. “which ${firstCommand(cmd).words[0]?.slice(0, 30) ?? "node"}” on the server tells it.`);
    if (/[|<>]|&&|;/.test(cmd.replace(/'[^']*'|"[^"]*"/g, ""))) problem("systemd is no shell, so |, > and && do not work. Put them into a script, or write /bin/sh -c '…'.");
    const dir = v.dir.trim(), user = v.user.trim(), env = lines(v.env).map((l) => l.trim()).filter(Boolean);
    if (dir && !dir.startsWith("/")) problem("The folder starts with a slash, for example /srv/shop.");
    const bad = env.find((e) => !/^[A-Za-z_]\w*=/.test(e)); if (bad) problem(`Write a variable like PORT=3000, not ${quoted(bad)}.`);
    const out = ["[Unit]", `Description=${v.about.trim().replace(/\s+/g, " ") || name}`, "After=network-online.target", "Wants=network-online.target", "", "[Service]", `Type=${timer ? "oneshot" : "simple"}`, ...(user ? [`User=${user}`] : []), ...(dir ? [`WorkingDirectory=${dir}`] : []), ...env.map((e) => `Environment=${/[\s"'\\%$]/.test(e) ? `"${e.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/%/g, "%%")}"` : e}`), `ExecStart=${cmd.replace(/%/g, "%%")}`, ...(timer ? [] : ["Restart=on-failure", "RestartSec=5"]), ...(v.lock ? ["NoNewPrivileges=true", "PrivateTmp=true", "ProtectHome=true", "ProtectSystem=full"] : []), ...(timer ? [] : ["", "[Install]", "WantedBy=multi-user.target"])];
    const at = v.when === "own" ? v.own.trim() || problem("Write when, for example Mon..Fri *-*-* 09:30:00.") : TIMES[v.when];
    const plan = `[Unit]\nDescription=When ${name} runs\n\n[Timer]\nOnCalendar=${at}\nPersistent=true\nRandomizedDelaySec=60\n\n[Install]\nWantedBy=timers.target\n`, unit = `${name}.${timer ? "timer" : "service"}`;
    return { text: `${out.join("\n")}\n`, label: `/etc/systemd/system/${name}.service`, lang: "conf", file: `${name}.service`, node: timer ? show("CodeBox", { text: plan, label: `/etc/systemd/system/${name}.timer`, lang: "conf", file: `${name}.timer` }) : undefined, rows: [["Read the new files", "sudo systemctl daemon-reload"], ["Start it, now and after every restart", `sudo systemctl enable --now ${unit}`], ["How it is doing", `systemctl status ${unit}`], ["What it says", `journalctl -u ${name} -f`]], note: v.lock && /^\/(home|root)\//.test(`${cmd} ${dir}`.replace(/.*?(\/(home|root)\/).*/, "$1")) ? "Something of it lies in a home folder, which ProtectHome hides. Move it to /srv, or switch off “Lock it in”." : timer ? "Persistent runs a missed time as soon as the machine is on again." : undefined };
  },
};

// ── nginx ──────────────────────────────────────────────────────
export const nginxConfig = {
  kind: "form",
  fields: [
    { id: "host", label: "Domain", type: "text", default: "example.com" },
    { id: "kind", label: "It serves", type: "choice", options: [["proxy", "A program on a port"], ["files", "Files"], ["app", "An app in the browser"], ["php", "PHP"]] },
    { id: "port", label: "Port of the program", type: "number", default: "3000", when: (v) => v.kind === "proxy" },
    { id: "root", label: "Folder", type: "text", default: "/var/www/shop", when: (v) => v.kind !== "proxy" },
    { id: "ws", label: "With WebSockets", type: "switch", when: (v) => v.kind === "proxy" },
    { id: "www", label: "www leads here too", type: "switch", default: true },
    { id: "tls", label: "https with Let's Encrypt", type: "switch", default: true },
    { id: "gzip", label: "Compress texts", type: "switch", default: true },
    { id: "cache", label: "Keep pictures and scripts for a year", type: "switch", when: (v) => v.kind !== "proxy", hint: "Only when their names change with their content, as Vite and others do it." },
    { id: "body", label: "Largest upload", type: "number", default: "10", unit: "MB" },
  ],
  compute(v) {
    const host = v.host.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, ""), size = Number(v.body);
    if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z0-9-]{2,}$|^localhost$/.test(host)) problem("Write the domain, for example shop.example.com.");
    if (!(size >= 1 && size <= 100000)) problem("Write the largest upload in megabytes, for example 10.");
    const root = v.root.trim().replace(/\/+$/, "");
    if (v.kind !== "proxy" && !/^\/[^\s;{}"$]*$/.test(root)) problem("Write the folder with its whole path and without spaces, for example /var/www/shop.");
    const www = v.www && !host.startsWith("www.") && host !== "localhost", tls = v.tls && host !== "localhost", names = `${host}${www ? ` www.${host}` : ""}`, port = v.kind === "proxy" ? portOf(v.port) : 0;
    const site = [`server_name ${host};`, ...(tls ? ["", `ssl_certificate /etc/letsencrypt/live/${host}/fullchain.pem;`, `ssl_certificate_key /etc/letsencrypt/live/${host}/privkey.pem;`] : []), "", `client_max_body_size ${Math.round(size)}m;`, ...(v.gzip ? ["gzip on;", "gzip_vary on;", "gzip_proxied any;", "gzip_types text/css application/javascript application/json image/svg+xml text/plain application/xml;"] : [])];
    if (v.kind === "proxy") site.push("", "location / {", `    proxy_pass http://127.0.0.1:${port};`, ...(v.ws ? ["    proxy_http_version 1.1;", "    proxy_set_header Upgrade $http_upgrade;", "    proxy_set_header Connection $connection_upgrade;", "    proxy_read_timeout 1h;"] : []), "    proxy_set_header Host $host;", "    proxy_set_header X-Real-IP $remote_addr;", "    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;", "    proxy_set_header X-Forwarded-Proto $scheme;", "}");
    else {
      site.push("", `root ${root};`, `index ${v.kind === "php" ? "index.php " : ""}index.html;`, "", "location / {", `    try_files $uri $uri/ ${{ files: "=404", app: "/index.html", php: "/index.php?$query_string" }[v.kind]};`, "}");
      if (v.kind === "php") site.push("", "location ~ \\.php$ {", "    try_files $uri =404;", "    include fastcgi_params;", "    fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;", "    fastcgi_pass unix:/run/php/php-fpm.sock;", "}");
      if (v.cache) site.push("", "location ~* \\.(css|js|woff2|png|jpg|jpeg|webp|avif|svg|ico)$ {", "    add_header Cache-Control \"public, max-age=31536000, immutable\";", "    try_files $uri =404;", "}");
      site.push("", "location ~ /\\.(?!well-known) {", "    deny all;", "}");
    }
    const block = (list) => `server {\n${list.map((l) => (l ? `    ${l}` : "")).join("\n")}\n}\n`, out = [];
    if (v.kind === "proxy" && v.ws) out.push("map $http_upgrade $connection_upgrade {\n    default upgrade;\n    ''      close;\n}\n");
    if (tls) { out.push(block(["listen 80;", "listen [::]:80;", `server_name ${names};`, `return 301 https://${host}$request_uri;`])); if (www) out.push(block(["listen 443 ssl;", "listen [::]:443 ssl;", "http2 on;", `server_name www.${host};`, "", `ssl_certificate /etc/letsencrypt/live/${host}/fullchain.pem;`, `ssl_certificate_key /etc/letsencrypt/live/${host}/privkey.pem;`, `return 301 https://${host}$request_uri;`])); out.push(block(["listen 443 ssl;", "listen [::]:443 ssl;", "http2 on;", ...site])); } else { if (www) out.push(block(["listen 80;", "listen [::]:80;", `server_name www.${host};`, `return 301 http://${host}$request_uri;`])); out.push(block(["listen 80;", "listen [::]:80;", ...site])); }
    return { text: out.join("\n"), label: `/etc/nginx/conf.d/${host}.conf`, lang: "conf", file: `${host}.conf`, rows: [...(tls ? [["Get the certificate first", `sudo certbot certonly --nginx -d ${host}${www ? ` -d www.${host}` : ""}`]] : []), ["Look for mistakes", "sudo nginx -t"], ["Use it", "sudo systemctl reload nginx"]], note: tls ? "“http2 on” needs nginx 1.25.1 or newer. In older ones write listen 443 ssl http2 instead." : host === "localhost" ? undefined : "Without https everybody in between can read along." };
  },
};
