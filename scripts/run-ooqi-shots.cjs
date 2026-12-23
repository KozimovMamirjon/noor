const { spawnSync } = require("child_process");
const path = require("path"), os = require("os"), fs = require("fs");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ooqi-shots-"));
const env = { ...process.env, NUR_USERDATA: path.join(tmp, "userdata"), NUR_LIBRARY: path.join(tmp, "library"), NUR_TEST: path.join(__dirname, "ooqi-shots.cjs"), NUR_BRIDGE_PORT: "47398", NUR_MODELS: path.join(__dirname, "..", ".cache", "models") };
const electron = require("electron");
const r = spawnSync(electron, [".", "--open=ooqi"], { cwd: path.join(__dirname, ".."), env, stdio: "inherit" });
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(r.status || 0);
