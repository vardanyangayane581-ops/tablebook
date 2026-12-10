// Tablebook-ի սերվերը՝ Express + SQLite (Node-ի ներկառուցված node:sqlite մոդուլ)

const path = require("node:path");
const fs = require("node:fs");
const express = require("express");
const session = require("express-session");
const bcrypt = require("bcryptjs");
const {
  MESSAGES,
  validateRegistration,
  validateLogin,
  validateReservation,
  localDate
} = require("../shared/validation.mjs");

// ---------- Կարգավորումներ .env ֆայլից ----------

try {
  process.loadEnvFile(path.join(__dirname, ".env"));
} catch (err) {
  if (err.code !== "ENOENT") throw err;
}

if (!process.env.SESSION_SECRET) {
  console.error("Սխալ. SESSION_SECRET-ը նշված չէ։");
  console.error("Պատճենեք .env.example ֆայլը .env անունով և գրեք այնտեղ երկար պատահական բանալի։");
  process.exit(1);
}

let DatabaseSync;
try {
  ({ DatabaseSync } = require("node:sqlite"));
} catch (e) {
  console.error("Սխալ. անհրաժեշտ է Node.js 22.13 կամ ավելի նոր տարբերակ։ Ձեր տարբերակը՝ " + process.version);
  process.exit(1);
}

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "tablebook.db");
const SCHEMA_PATH = path.join(__dirname, "db", "schema.sql");
const BCRYPT_ROUNDS = 12;
// Երևանի կոորդինատները Open-Meteo-ի հարցման համար
const WEATHER_LAT = 40.18;
const WEATHER_LON = 44.51;
// Եղանակի պատասխանը հիշողության մեջ պահում ենք 10 րոպե
const WEATHER_CACHE_MS = 10 * 60 * 1000;

// ---------- Տվյալների բազա ----------

// Եթե բազան դեռ չկա, ստեղծում ենք այն schema.sql-ից։
// schema.sql-ը կատարում ենք ամեն գործարկման ժամանակ (CREATE ... IF NOT EXISTS),
// որ հին բազայում էլ հայտնվեն նոր աղյուսակները
function openDatabase() {
  const isNew = !fs.existsSync(DB_PATH);
  if (isNew) fs.mkdirSync(DATA_DIR, { recursive: true });

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));
  if (isNew) console.log("Ստեղծվեց նոր տվյալների բազա՝ data/tablebook.db");
  return db;
}

const db = openDatabase();
require("./db/seed.js").seedDatabase(db);
const tables = require("./tables.js")(db);

// Բոլոր հարցումները պարամետրացված են (?), արժեքները երբեք չեն միացվում տեքստին
const insertUser = db.prepare(
  "INSERT INTO users (first_name, last_name, email, telephone, password_hash) VALUES (?, ?, ?, ?, ?)"
);
const findUserForLogin = db.prepare("SELECT id, password_hash FROM users WHERE email = ?");
const emailExists = db.prepare("SELECT 1 FROM users WHERE email = ?");
const findUserById = db.prepare(
  "SELECT id, first_name, last_name, email, telephone, created_at FROM users WHERE id = ?"
);

const insertReservation = db.prepare(
  "INSERT INTO reservations (user_id, table_id, date, time, guests, note) VALUES (?, ?, ?, ?, ?, ?)"
);
// Նույն օրվա և ժամի համար նույն հյուրի մեկ ակտիվ ամրագրում
const activeReservationAt = db.prepare(
  "SELECT 1 FROM reservations WHERE user_id = ? AND date = ? AND time = ? AND status IN ('pending', 'confirmed')"
);
const RESERVATION_FIELDS =
  "SELECT r.id, r.table_id, t.name AS table_name, t.restaurant_id, rs.name AS restaurant_name, rs.city AS restaurant_city, " +
  "r.date, r.time, r.guests, r.note, r.status, r.created_at " +
  "FROM reservations r LEFT JOIN cafe_tables t ON t.id = r.table_id " +
  "LEFT JOIN restaurants rs ON rs.id = t.restaurant_id ";
const reservationsOfUser = db.prepare(
  RESERVATION_FIELDS + "WHERE r.user_id = ? ORDER BY r.date DESC, r.time DESC"
);
const findReservation = db.prepare(RESERVATION_FIELDS + "WHERE r.id = ? AND r.user_id = ?");
const cancelReservationById = db.prepare(
  "UPDATE reservations SET status = 'cancelled' WHERE id = ? AND user_id = ?"
);

function publicReservation(row) {
  return {
    id: Number(row.id),
    table_id: row.table_id === null ? null : Number(row.table_id),
    table_name: row.table_name || null,
    restaurant_id: row.restaurant_id === null || row.restaurant_id === undefined ? null : Number(row.restaurant_id),
    restaurant_name: row.restaurant_name || null,
    restaurant_city: row.restaurant_city || null,
    date: row.date,
    time: row.time,
    guests: Number(row.guests),
    note: row.note,
    status: row.status,
    created_at: row.created_at
  };
}

// Օգտատիրոջ տվյալները պատասխանի համար՝ առանց գաղտնաբառի և հեշի
function publicUser(row) {
  return {
    id: Number(row.id),
    first_name: row.first_name,
    last_name: row.last_name,
    email: row.email,
    telephone: row.telephone,
    created_at: row.created_at
  };
}

// Չգոյություն ունեցող էլ. փոստի դեպքում էլ ենք համեմատում կեղծ հեշի հետ,
// որ պատասխանի արագությամբ հնարավոր չլինի գուշակել՝ էլ. փոստը գրանցված է, թե ոչ
const DUMMY_HASH = bcrypt.hashSync("tablebook-dummy-password", BCRYPT_ROUNDS);

// Մուտքից հետո նոր սեսիա ենք բացում (session fixation-ից պաշտպանություն)
function startSession(req, userId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

// ---------- Սերվեր ----------

const app = express();

app.use(express.json({ limit: "10kb" }));
app.use(
  session({
    name: "tablebook.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60 * 1000
    }
  })
);

// React-ով հավաքված էջերը (frontend/dist)։ Հավաքելու համար՝ npm run build
const DIST_DIR = path.join(__dirname, "..", "frontend", "dist");
const INDEX_HTML = path.join(DIST_DIR, "index.html");
if (!fs.existsSync(INDEX_HTML)) {
  console.warn("Ուշադրություն. frontend/dist-ը չկա։ Էջերը տեսնելու համար նախ գործարկեք «npm run build»։");
}
// ---------- Եղանակ (Open-Meteo) ----------

const WEATHER_URL =
  "https://api.open-meteo.com/v1/forecast?latitude=" + WEATHER_LAT + "&longitude=" + WEATHER_LON +
  "&current=temperature_2m,weather_code&timezone=Asia%2FYerevan";

function weatherText(code) {
  if (code === 0) return "Պարզ";
  if (code === 1) return "Հիմնականում պարզ";
  if (code === 2) return "Մասամբ ամպամած";
  if (code === 3) return "Ամպամած";
  if (code === 45 || code === 48) return "Մառախուղ";
  if (code >= 51 && code <= 57) return "Մանր անձրև";
  if (code >= 61 && code <= 67) return "Անձրև";
  if (code >= 71 && code <= 77) return "Ձյուն";
  if (code >= 80 && code <= 82) return "Տեղատարափ";
  if (code >= 85 && code <= 86) return "Ձյան տեղումներ";
  if (code >= 95 && code <= 99) return "Ամպրոպ";
  return "Անհայտ եղանակ";
}

let weatherCache = null; // { data, savedAt }

// Երևանի ընթացիկ եղանակը, մուտք պետք չէ
app.get("/api/weather", async (req, res) => {
  // Եթե պահված պատասխանը 10 րոպեից թարմ է, Open-Meteo-ին չենք դիմում
  if (weatherCache && Date.now() - weatherCache.savedAt < WEATHER_CACHE_MS) {
    return res.json(weatherCache.data);
  }

  try {
    console.log("Open-Meteo հարցում");
    // 5 վայրկյանից ավելի չենք սպասում Open-Meteo-ի պատասխանին
    const response = await fetch(WEATHER_URL, { signal: AbortSignal.timeout(5000) });
    if (response.status !== 200) throw new Error("HTTP " + response.status);

    const json = await response.json();
    const current = json && json.current;
    if (!current || typeof current.temperature_2m !== "number" || typeof current.weather_code !== "number") {
      throw new Error("պատասխանում չկան temperature_2m կամ weather_code");
    }

    const data = {
      temperature: Math.round(current.temperature_2m),
      text: weatherText(current.weather_code),
      updatedAt: current.time
    };
    weatherCache = { data, savedAt: Date.now() }; // պահում ենք միայն հաջող պատասխանը
    res.json(data);
  } catch (err) {
    console.error("Open-Meteo սխալ: " + (err.message.startsWith("HTTP ") ? err.message : err.name + " " + err.message));
    // Open-Meteo-ն հասանելի չէ, սխալ պատասխան կամ timeout. սերվերը շարունակում է աշխատել
    res.status(502).json({ error: "Եղանակի տվյալները հիմա հասանելի չեն" });
  }
});

app.use(express.static(DIST_DIR, { index: false }));

// Գրանցում
app.post("/api/register", async (req, res, next) => {
  try {
    const { data, errors } = validateRegistration(req.body || {});
    if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

    if (emailExists.get(data.email)) {
      return res.status(409).json({ errors: { email: MESSAGES.emailTaken } });
    }

    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
    let result;
    try {
      result = insertUser.run(data.first_name, data.last_name, data.email, data.telephone, passwordHash);
    } catch (err) {
      // Եթե երկու գրանցում միաժամանակ եկան նույն էլ. փոստով
      if (String(err.message).includes("UNIQUE")) {
        return res.status(409).json({ errors: { email: MESSAGES.emailTaken } });
      }
      throw err;
    }

    const userId = Number(result.lastInsertRowid);
    await startSession(req, userId);
    res.status(201).json({ user: publicUser(findUserById.get(userId)) });
  } catch (err) {
    next(err);
  }
});

// Մուտք
app.post("/api/login", async (req, res, next) => {
  try {
    const { data, errors } = validateLogin(req.body || {});
    if (Object.keys(errors).length > 0) {
      return res.status(401).json({ errors: { form: MESSAGES.loginFailed } });
    }

    const row = findUserForLogin.get(data.email);
    const ok = await bcrypt.compare(data.password, row ? row.password_hash : DUMMY_HASH);
    if (!row || !ok) {
      return res.status(401).json({ errors: { form: MESSAGES.loginFailed } });
    }

    const userId = Number(row.id);
    await startSession(req, userId);
    res.json({ user: publicUser(findUserById.get(userId)) });
  } catch (err) {
    next(err);
  }
});

// Ով է մուտք գործել (գլխավոր էջի վերևի մասի համար)
app.get("/api/me", (req, res) => {
  const row = req.session.userId ? findUserById.get(req.session.userId) : null;
  res.json({ user: row ? publicUser(row) : null });
});

// Դուրս գալ՝ ջնջում ենք սեսիան և cookie-ն
app.post("/api/logout", (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie("tablebook.sid");
    res.json({ ok: true });
  });
});

// ---------- Ամրագրումներ ----------

// Ամրագրումների բոլոր հարցումները միայն մուտք գործած հյուրի համար են
function requireUser(req, res, next) {
  if (req.session.userId && findUserById.get(req.session.userId)) return next();
  res.status(401).json({ errors: { form: MESSAGES.loginNeeded } });
}

// Նոր ամրագրում
app.post("/api/reservations", requireUser, (req, res) => {
  const { data, errors } = validateReservation(req.body || {}, new Date());
  if (Object.keys(errors).length > 0) return res.status(400).json({ errors });

  if (activeReservationAt.get(req.session.userId, data.date, data.time)) {
    return res.status(409).json({ errors: { form: MESSAGES.duplicate } });
  }

  // Սեղանը պետք է պատկանի ընտրված ռեստորանին
  const tableId = Number((req.body || {}).table_id) || null;
  const restaurantId = Number((req.body || {}).restaurant_id) || null;
  if (!restaurantId) return res.status(400).json({ errors: { restaurant_id: MESSAGES.restaurantEmpty } });
  const tableError = tables.tableError(tableId, data.guests, data.date, data.time, 0, restaurantId);
  if (tableError) return res.status(409).json({ errors: { table_id: tableError } });

  const result = insertReservation.run(req.session.userId, tableId, data.date, data.time, data.guests, data.note);
  const row = findReservation.get(Number(result.lastInsertRowid), req.session.userId);
  res.status(201).json({ reservation: publicReservation(row) });
});

// Իմ ամրագրումները
app.get("/api/reservations", requireUser, (req, res) => {
  res.json({ reservations: reservationsOfUser.all(req.session.userId).map(publicReservation) });
});

// Չեղարկում. միայն իր, դեռ չանցած և չմերժված ամրագրումը
app.post("/api/reservations/:id/cancel", requireUser, (req, res) => {
  const id = Number(req.params.id);
  const row = Number.isInteger(id) ? findReservation.get(id, req.session.userId) : null;
  if (!row) return res.status(404).json({ errors: { form: MESSAGES.notFound } });

  const isActive = row.status === "pending" || row.status === "confirmed";
  if (!isActive || row.date < localDate(new Date())) {
    return res.status(409).json({ errors: { form: MESSAGES.cannotCancel } });
  }

  cancelReservationById.run(id, req.session.userId);
  res.json({ reservation: publicReservation(findReservation.get(id, req.session.userId)) });
});

// Ռեստորաններ, մենյու, զամբյուղից պատվերներ և ադմին վահանակ
const { requireAdmin } = require("./restaurants.js")(app, db, { requireUser, startSession, tables });

// Սեղաններ, զբաղված ժամեր, ժամի փոփոխություն և բոլոր ամրագրումները ադմին վահանակում
tables.routes(app, { requireUser, requireAdmin });

// Երեկոների օրացույց՝ միջոցառումներ և դրանց ամրագրումներ
require("./events.js")(db).routes(app, { requireUser, requireAdmin });

// Չգտնված API երթուղի
app.use("/api", (req, res) => {
  res.status(404).json({ errors: { form: "Այսպիսի հասցե չկա։" } });
});

// Մնացած բոլոր հասցեները (/, /login, /restaurants, ...) բացում են React հավելվածը,
// իսկ թե որ էջը ցույց տալ, որոշում է React Router-ը
app.get(/^\/(?!api\/).*/, (req, res, next) => {
  if (!fs.existsSync(INDEX_HTML)) {
    return res.status(503).type("text").send("Էջերը դեռ հավաքված չեն։ Գործարկեք «npm run build», ապա «npm start»։");
  }
  res.sendFile(INDEX_HTML, (err) => err && next(err));
});

// Սխալների մշակում. կոնսոլում գրում ենք միայն սխալի նկարագրությունը,
// երբեք՝ հարցման պարունակությունը (այնտեղ կարող է լինել գաղտնաբառ)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(400).json({ errors: { form: "Սխալ տվյալներ։" } });
  }
  console.error("Սերվերի սխալ " + req.method + " " + req.path + ": " + err.message);
  res.status(500).json({ errors: { form: MESSAGES.serverError } });
});

app.listen(PORT, () => {
  console.log("Tablebook-ը աշխատում է՝ http://localhost:" + PORT);
});
