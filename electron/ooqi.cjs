// ooqi — kompyuter tomoni: bazani node:sqlite orqali ochadi, tarix va saqlanganlarni faylga yozadi.
// Mantiqning o'zi src/ooqi/engine.cjs da (telefon bilan umumiy). Baza: lugat-data/ooqi.db (scripts/lugat/build-db.cjs)
const fs = require("fs");
const path = require("path");
const { OoqiEngine, ORDER } = require("../src/ooqi/engine.cjs");

class Ooqi extends OoqiEngine {
  constructor({ dbFile, userFile }) {
    super({
      dbFile,
      openDb: () => {
        if (!fs.existsSync(dbFile)) return null;
        const { DatabaseSync } = require("node:sqlite");
        return new DatabaseSync(dbFile, { readOnly: true });
      },
      store: {
        load: () => JSON.parse(fs.readFileSync(userFile, "utf8")),
        save: (user) => { fs.mkdirSync(path.dirname(userFile), { recursive: true }); fs.writeFileSync(userFile, JSON.stringify(user, null, 1)); },
      },
    });
  }
}

module.exports = { Ooqi, ORDER };
