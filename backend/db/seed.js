// Օրինակային (ցուցադրական) տվյալներ՝ ռեստորաններ, մենյու և կայքի տեքստեր։
// Բոլոր անունները, հասցեները և հեռախոսները հորինված են։
// Ռեստորանները ավելացվում են միայն այն դեպքում, երբ restaurants աղյուսակը դատարկ է։

const { REGIONS } = require("../../shared/regions.mjs");
const { seedRegions } = require("./seed-regions.js");

const DEFAULT_SETTINGS = {
  hero_eyebrow: "🍷 Սեղան, ճաշացանկ և լավ երեկո",
  hero_title: "Ամրագրեք սեղան և կազմեք ձեր երեկոյի ճաշացանկը",
  hero_text: "Ընտրեք ռեստորանը, ծանոթացեք մենյուին, ավելացրեք սիրելի ուտեստները զամբյուղ և ամրագրեք մեկ քայլով։",
  announcement: "Այս շաբաթ բոլոր ռեստորաններում աղանդերը նվեր է 4 և ավելի հյուրի համար 🎁",
  contact_phone: "+374 10 00 00 00",
  contact_email: "hello@tablebook.example"
};

const RESTAURANTS = [
  {
    name: "Ծիրան Տերաս",
    cuisine: "Հայկական խոհանոց",
    description: "Ավանդական հայկական ուտեստներ բաց տերասում՝ քաղաքի տեսարանով և կենդանի երաժշտությամբ։",
    address: "Օրինակ փողոց 12, Երևան",
    phone: "+374 10 11 11 11",
    hours: "12:00 – 23:00",
    image: "cafe-bar.jpg",
    rating: 4.8,
    menu: [
      ["starter", "Թան և լավաշ", "Տնական թան, թարմ լավաշ և կանաչի", 900, "🥛"],
      ["starter", "Պանրի ափսե", "Լոռի, չանախ և մոտալ պանիրներ մեղրով", 3200, "🧀"],
      ["salad", "Ամառային աղցան", "Լոլիկ, վարունգ, բիբար և կանաչի", 1800, "🥗"],
      ["salad", "Էջմիածնի աղցան", "Տապակած բադրիջան, լոլիկ և սխտոր", 2200, "🍆"],
      ["main", "Խոզի խորոված", "Ածուխի վրա, սոխով և լավաշով", 4800, "🍖"],
      ["main", "Տոլմա", "Խաղողի տերևով տոլմա մածունով", 3900, "🫑"],
      ["main", "Խաշլամա", "Գառան միս բանջարեղենով", 5200, "🍲"],
      ["dessert", "Գաթա", "Տնական գաթա խորիզով", 1500, "🥮"],
      ["dessert", "Փախլավա", "Ընկույզով և մեղրով", 1700, "🍯"],
      ["drink", "Ծիրանի կոմպոտ", "Տնական, սառը", 900, "🍑"],
      ["drink", "Հայկական սուրճ", "Ջեզվեով եփած", 700, "☕"]
    ]
  },
  {
    name: "Լազուր Ձկնատուն",
    cuisine: "Ծովամթերք և ձուկ",
    description: "Թարմ ձուկ և ծովամթերք՝ պատրաստված բաց կրակի վրա, լճափնյա մթնոլորտով։",
    address: "Ափնյա պողոտա 5, Սևան",
    phone: "+374 10 22 22 22",
    hours: "13:00 – 00:00",
    image: "cafe-table.jpg",
    rating: 4.6,
    menu: [
      ["starter", "Ծովախեցգետնի կոկտեյլ", "Կիտրոնով և սոուսով", 3600, "🦐"],
      ["starter", "Մարինացված սաղմոն", "Կանաչիով և թթվասերով", 3400, "🐟"],
      ["salad", "Կեսար ծովախեցգետնով", "Այսբերգ, պարմեզան և կրուտոն", 3200, "🥬"],
      ["main", "Իշխան կրակի վրա", "Սևանի իշխան լիմոնով և կանաչիով", 6500, "🎣"],
      ["main", "Ծովամթերքի պաստա", "Միդիա, կաղամար և ծովախեցգետին", 5400, "🍝"],
      ["main", "Ձկան ապուր", "Սպիտակ ձուկ, կարտոֆիլ և նեխուր", 2800, "🥣"],
      ["dessert", "Կիտրոնով տարտ", "Թեթև և թարմ", 1900, "🍋"],
      ["drink", "Լիմոնադ նանայով", "Տնական", 1100, "🍹"],
      ["drink", "Հանքային ջուր", "0.5 լ", 500, "💧"]
    ]
  },
  {
    name: "Բելլա Նոտտե",
    cuisine: "Իտալական խոհանոց",
    description: "Պիցցա փայտի վառարանից, տնական պաստա և իտալական աղանդերներ՝ հարմարավետ դահլիճում։",
    address: "Օրինակ նրբանցք 3, Երևան",
    phone: "+374 10 33 33 33",
    hours: "11:00 – 23:30",
    image: "cafe-interior.jpg",
    rating: 4.7,
    menu: [
      ["starter", "Բրուսկետա", "Լոլիկ, ռեհան և ձիթապտղի յուղ", 1800, "🍅"],
      ["starter", "Սխտորով հաց", "Կարագով և մոցարելլայով", 1400, "🥖"],
      ["salad", "Կապրեզե", "Մոցարելլա, լոլիկ և ռեհան", 2600, "🥗"],
      ["main", "Պիցցա Մարգարիտա", "Լոլիկի սոուս, մոցարելլա, ռեհան", 3500, "🍕"],
      ["main", "Կարբոնարա", "Սպագետի, բեկոն, ձու և պարմեզան", 3800, "🍝"],
      ["main", "Սնկով ռիզոտտո", "Կրեմային ռիզոտտո սնկով", 4200, "🍄"],
      ["dessert", "Տիրամիսու", "Մասկարպոնե և էսպրեսսո", 2200, "🍰"],
      ["dessert", "Պաննա կոտտա", "Հատապտղի սոուսով", 1900, "🍮"],
      ["drink", "Էսպրեսսո", "Իտալական բովում", 800, "☕"],
      ["drink", "Նարնջի թարմ հյութ", "0.3 լ", 1300, "🍊"]
    ]
  },
  {
    name: "Կանաչ Այգի",
    cuisine: "Բուսական և առողջ սնունդ",
    description: "Թեթև, թարմ և գունեղ ուտեստներ այգում՝ բուսակերների և առողջ սննդի սիրահարների համար։",
    address: "Այգեստան փողոց 8, Դիլիջան",
    phone: "+374 10 44 44 44",
    hours: "09:00 – 22:00",
    image: "coffee-friends.jpg",
    rating: 4.5,
    menu: [
      ["starter", "Հումուս", "Կիտրոն, թահինի և պիտա", 1600, "🧆"],
      ["starter", "Բանջարեղենային ռուլետներ", "Բրնձի թերթիկ և արքայախնձորի սոուս", 1900, "🌯"],
      ["salad", "Կինոայով աղցան", "Ավոկադո, նուռ և կանաչի", 2700, "🥑"],
      ["salad", "Բազուկով աղցան", "Ընկույզ և այծի պանիր", 2300, "🥗"],
      ["main", "Բանջարեղենային կարի", "Կոկոսի կաթ և բրինձ", 3300, "🍛"],
      ["main", "Բուդդայի ամանիկ", "Նուտ, բատատ, սպանախ", 3100, "🥙"],
      ["dessert", "Չիա պուդինգ", "Մանգոյով", 1500, "🥭"],
      ["dessert", "Մրգային աղցան", "Սեզոնային մրգեր և անանուխ", 1400, "🍓"],
      ["drink", "Կանաչ սմուզի", "Սպանախ, խնձոր և բանան", 1500, "🥤"],
      ["drink", "Կանաչ թեյ", "Թեյաման", 900, "🍵"]
    ]
  }
];

function addColumn(db, table, name, type) {
  const columns = db.prepare("PRAGMA table_info(" + table + ")").all().map((c) => c.name);
  if (!columns.includes(name)) db.exec("ALTER TABLE " + table + " ADD COLUMN " + name + " " + type);
}

// Հին բազաներում ավելացնում ենք մարզը, քաղաքը և սեղանի ռեստորանը
function migrate(db) {
  addColumn(db, "restaurants", "region", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "restaurants", "city", "TEXT NOT NULL DEFAULT ''");
  addColumn(db, "cafe_tables", "restaurant_id", "INTEGER REFERENCES restaurants(id) ON DELETE CASCADE");
  db.exec("CREATE INDEX IF NOT EXISTS restaurants_region ON restaurants (region, city)");
  db.exec("CREATE INDEX IF NOT EXISTS cafe_tables_restaurant ON cafe_tables (restaurant_id)");
}

// Մարզ չունեցող ռեստորանների մարզը որոշում ենք հասցեի քաղաքով, լռելյայն՝ Երևան
function fillRegions(db) {
  const rows = db.prepare("SELECT id, address FROM restaurants WHERE region = '' OR city = ''").all();
  const update = db.prepare("UPDATE restaurants SET region = ?, city = ? WHERE id = ?");
  for (const row of rows) {
    let region = REGIONS[0];
    let city = REGIONS[0].center;
    for (const r of REGIONS) {
      const found = r.cities.find((c) => String(row.address).includes(c));
      if (found) {
        region = r;
        city = found;
        break;
      }
    }
    update.run(region.id, city, row.id);
  }
}

function seedDatabase(db) {
  migrate(db);
  seedBase(db);
  fillRegions(db);
  seedRegions(db);
}

function seedBase(db) {
  const insertSetting = db.prepare("INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)");
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) insertSetting.run(key, value);

  const count = db.prepare("SELECT COUNT(*) AS n FROM restaurants").get().n;
  if (Number(count) > 0) return;

  const insertRestaurant = db.prepare(
    "INSERT INTO restaurants (name, cuisine, description, address, phone, hours, image, rating) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertItem = db.prepare(
    "INSERT INTO menu_items (restaurant_id, category, name, description, price, emoji) VALUES (?, ?, ?, ?, ?, ?)"
  );

  db.exec("BEGIN");
  try {
    for (const r of RESTAURANTS) {
      const result = insertRestaurant.run(r.name, r.cuisine, r.description, r.address, r.phone, r.hours, r.image, r.rating);
      const id = Number(result.lastInsertRowid);
      for (const [category, name, description, price, emoji] of r.menu) {
        insertItem.run(id, category, name, description, price, emoji);
      }
    }
    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
  console.log("Ավելացվեցին օրինակային ռեստորաններ և մենյուներ");
}

module.exports = { seedDatabase, DEFAULT_SETTINGS };
