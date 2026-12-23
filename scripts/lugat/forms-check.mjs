// So'z shakllari sinovi: node scripts/lugat/forms-check.mjs
import assert from "node:assert";
import { cleanForms, irregular } from "../../src/ooqi/forms.js";
const P = "participle past", f = (...a) => a.map(([f, t]) => ({ f, t }));
const show = (w, p, l) => cleanForms(w, p, l).map((x) => x.f + "=" + x.t).join("; ");
assert.match(show("think", "verb", f(["thinks", "present"], ["thought", P], ["-", "imperative past"], ["thunk", P])), /^thinks=he.*; thought=.*V2, V3\)$/);
assert.match(show("go", "verb", f(["went", "past"], ["goed", "past"], ["gone", P])), /^went=.*V2\); gone=.*V3\)$/);
assert.match(show("fly", "verb", f(["flied", P])), /flew=.*flown=/);
assert.match(show("cancel", "verb", f(["canceled", P], ["cancelled", P])), /canceled \/ cancelled=/);
assert.match(show("press", "verb", f(["pressed", P], ["prest", P])), /^pressed=/);
assert.equal(show("happy", "adj", f(["happier", "comparative"], ["more happy", "comparative"])), "happier=qiyosiy daraja");
assert.deepEqual(irregular("overthink")[0], ["overthought"]);
assert.deepEqual(irregular("withdraw"), [["withdrew"], ["withdrawn"]]);
for (const w of ["relay", "remind", "respond", "until", "reside"]) assert.equal(irregular(w), null, w);
console.log("shakllar: OK");
