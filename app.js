const SCROLLS = ["Обычный", "Благой", "Божественный", "Сияющий", "Блестящий", "Усиленный"];
const GRADES = ["Обычная", "Редкая", "Эпическая", "Легендарная"];

const state = {
  tab: "weapon",
  weapon: "Меч Ифрита",
  armor: "Доспех Ифрита",
  weaponPlus: 0,
  armorPlus: 0,
  weaponCls: "all",
  armorSlot: "all",
  armorCls: "all",
  weaponQ: "",
  armorQ: "",
  craftSection: "all",
  craftRisk: "risk",
  craftQ: "",
  leftKind: "armor",
  leftId: "Доспех Ифрита",
  leftPlus: 7,
  rightKind: "armor",
  rightId: "Доспех тени",
  rightPlus: 7,
};

let DATA = null;

const $ = (id) => document.getElementById(id);
const icon = (id) => `icons/${id}.png`;
const fmt = (n) => (n == null || n === "" ? "—" : (Number.isInteger(n) ? String(n) : String(n).replace(".", ",")) + "%");
const silver = (n) => Number(n || 0).toLocaleString("ru-RU");
const num = (n) => (n == null || n === "" ? "—" : Number.isInteger(n) ? String(n) : String(n).replace(".", ","));

function gearList(kind) {
  return kind === "weapon" ? DATA.weapons : DATA.armor;
}
function findGear(kind, id) {
  return gearList(kind).find((item) => item.id === id) || gearList(kind)[0];
}
function levelOf(item, plus) {
  return item.levels.find((lv) => lv.plus === Number(plus)) || item.levels[0];
}

function classOptions(list) {
  const seen = new Map();
  for (const item of list) seen.set(String(item.cls), item.clsName);
  return [...seen.entries()];
}

function filteredWeapons() {
  const q = state.weaponQ.trim().toLocaleLowerCase("ru");
  return DATA.weapons.filter((item) => {
    if (state.weaponCls !== "all" && String(item.cls) !== state.weaponCls) return false;
    if (q && !item.id.toLocaleLowerCase("ru").includes(q)) return false;
    return true;
  });
}
function filteredArmor() {
  const q = state.armorQ.trim().toLocaleLowerCase("ru");
  return DATA.armor.filter((item) => {
    if (state.armorSlot !== "all" && item.slot !== state.armorSlot) return false;
    if (state.armorCls !== "all" && String(item.cls) !== state.armorCls) return false;
    if (q && !item.id.toLocaleLowerCase("ru").includes(q)) return false;
    return true;
  });
}

function statCards(item, lv) {
  const cards = [];
  const add = (label, value) => {
    if (value == null || value === "" || value === 0) return;
    cards.push(`<div class="stat"><b>${value}</b><span>${label}</span></div>`);
  };
  if (item.kind === "weapon") {
    add("Урон", lv.damage);
    if (lv.dice) add("Размах урона", lv.dice.text);
    if (lv.dice) add("Средний урон", num(lv.dice.avg));
    add("Точность", lv.hit ? `+${lv.hit}` : null);
    add("Точность дальних атак", lv.rangedHit ? `+${lv.rangedHit}` : null);
    add("Крит", lv.crit ? `+${String(lv.crit).replace(".", ",")}` : null);
    add("Скорость атаки", lv.attackRate ? `${lv.attackRate} мс` : null);
    add("Дальность", lv.range);
  } else {
    add("Защита", lv.defence);
    add("Поглощение", lv.absorb);
    add("Уклонение", lv.evade);
    add("Поглощение магии", lv.absorbMagic);
    add("Уклонение от магии", lv.evadeMagic);
    add("Поглощение стрел", lv.absorbRanged);
    add("Уклонение от стрел", lv.evadeRanged);
    add("Поглощение без скрытого", lv.dpv);
    add("Уклонение без скрытого", lv.ddv);
    add("Скрытое поглощение", lv.hdpv);
    add("Скрытое уклонение", lv.hddv);
    add("HP", lv.hp ? `+${lv.hp}` : null);
    add("MP", lv.mp ? `+${lv.mp}` : null);
    add("Сопр. криту", lv.critResist);
    add("Сопр. крит. урону", lv.critDamageResist);
    add("Точность", lv.hit ? `+${lv.hit}` : null);
    add("Крит", lv.crit ? `+${String(lv.crit).replace(".", ",")}` : null);
    add("Доп. урон", lv.bonusDamage ? `+${lv.bonusDamage}` : null);
  }
  add("Сила", lv.str ? `+${lv.str}` : null);
  add("Ловкость", lv.dex ? `+${lv.dex}` : null);
  add("Интеллект", lv.int ? `+${lv.int}` : null);
  return cards.join("");
}

function scrollNames(item) {
  return item.scrollNames && item.scrollNames.length ? item.scrollNames : SCROLLS;
}

function chanceTable(item, lv) {
  if (item.scrollKind === "transform") {
    return `<p class="muted">Это кольцо не точится. Свиток печати Химеры превращает его в Кольцо химеры, срок кольца сохраняется.</p>`;
  }
  if (!item.levels.some((row) => row.chances)) {
    return `<p class="muted">Эта вещь не точится.</p>`;
  }
  if (!lv.chances) return `<p class="muted">На этом плюсе вещь больше не точится.</p>`;
  const names = scrollNames(item);
  const bars = lv.chances.map((chance, i) => {
    const width = Math.max(0, Math.min(100, Number(chance) || 0));
    return `<div class="bar"><span>${names[i] || "—"}</span><i><b style="width:${width}%"></b></i><span>${fmt(chance)}</span></div>`;
  }).join("");
  const cells = lv.chances.map((chance) => `<td class="${chance == null ? "" : chance === 0 ? "bad" : chance < 20 ? "warnish" : ""}">${fmt(chance)}</td>`).join("");
  return `
    <div class="bars">${bars}</div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Шаг</th>${names.map((name) => `<th>${name}</th>`).join("")}</tr></thead>
        <tbody><tr><td>+${lv.plus} → +${lv.plus + 1}</td>${cells}</tr></tbody>
      </table>
    </div>`;
}

function progressTable(item, plus) {
  if (item.kind === "weapon") {
    const rows = item.levels.map((lv) => `
      <tr class="${lv.plus === plus ? "now" : ""}">
        <td>+${lv.plus}</td>
        <td>${lv.damage || "—"}</td>
        <td>${lv.dice ? lv.dice.text : "—"}</td>
        <td>${lv.dice ? num(lv.dice.avg) : "—"}</td>
        <td>${lv.hit ?? "—"}</td>
        <td>${lv.chances ? fmt(lv.chances[0]) : "—"}</td>
      </tr>`).join("");
    const scroll = (item.scrollNames && item.scrollNames[0]) || "Обычный свиток";
    return `<table><thead><tr><th>Плюс</th><th>Урон</th><th>Размах</th><th>Средний</th><th>Точность</th><th>${scroll}</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  const rows = item.levels.map((lv) => `
    <tr class="${lv.plus === plus ? "now" : ""}">
      <td>+${lv.plus}</td>
      <td>${lv.defence}</td>
      <td>${lv.absorb}</td>
      <td>${lv.evade}</td>
      <td>${lv.dpv ?? 0}</td>
      <td>${lv.ddv ?? 0}</td>
      <td>${lv.hdpv ?? 0}</td>
      <td>${lv.hddv ?? 0}</td>
      <td>${lv.hp ?? "—"}</td>
      <td>${lv.chances ? fmt(lv.chances[0]) : "—"}</td>
    </tr>`).join("");
  const scroll = (item.scrollNames && item.scrollNames[0]) || "Обычный свиток";
  return `<table><thead><tr><th>Плюс</th><th>Защита</th><th>Поглощение</th><th>Уклонение</th><th>Погл. без скрытого</th><th>Укл. без скрытого</th><th>Скрытое погл.</th><th>Скрытое укл.</th><th>HP</th><th>${scroll}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function gearView(kind) {
  const list = kind === "weapon" ? filteredWeapons() : filteredArmor();
  const selectedId = kind === "weapon" ? state.weapon : state.armor;
  const item = list.find((row) => row.id === selectedId) || list[0];
  if (!item) return `<div class="panel note">По этому фильтру вещей нет.</div>`;
  if (kind === "weapon") state.weapon = item.id;
  else state.armor = item.id;
  const plusKey = kind === "weapon" ? "weaponPlus" : "armorPlus";
  if (!item.levels.some((lv) => lv.plus === state[plusKey])) state[plusKey] = item.levels[0].plus;
  const lv = levelOf(item, state[plusKey]);
  const filters = kind === "weapon"
    ? `
      <label>Класс
        <select data-change="weaponCls">
          <option value="all">Все классы</option>
          ${classOptions(DATA.weapons).map(([id, name]) => `<option value="${id}" ${state.weaponCls === id ? "selected" : ""}>${name}</option>`).join("")}
        </select>
      </label>
      <label>Название
        <input data-change="weaponQ" value="${state.weaponQ}" placeholder="Лук охотника">
      </label>`
    : `
      <label>Слот
        <select data-change="armorSlot">
          <option value="all">Все слоты</option>
          <option value="armour" ${state.armorSlot === "armour" ? "selected" : ""}>Доспех</option>
          <option value="helmet" ${state.armorSlot === "helmet" ? "selected" : ""}>Шлем</option>
          <option value="gloves" ${state.armorSlot === "gloves" ? "selected" : ""}>Перчатки</option>
          <option value="boots" ${state.armorSlot === "boots" ? "selected" : ""}>Сапоги</option>
          <option value="shield" ${state.armorSlot === "shield" ? "selected" : ""}>Щит и браслет</option>
          <option value="cloak" ${state.armorSlot === "cloak" ? "selected" : ""}>Плащ</option>
          <option value="necklace" ${state.armorSlot === "necklace" ? "selected" : ""}>Ожерелье</option>
          <option value="belt" ${state.armorSlot === "belt" ? "selected" : ""}>Пояс</option>
          <option value="ring" ${state.armorSlot === "ring" ? "selected" : ""}>Кольцо</option>
        </select>
      </label>
      <label>Класс
        <select data-change="armorCls">
          <option value="all">Все классы</option>
          ${classOptions(DATA.armor).map(([id, name]) => `<option value="${id}" ${state.armorCls === id ? "selected" : ""}>${name}</option>`).join("")}
        </select>
      </label>
      <label>Название
        <input data-change="armorQ" value="${state.armorQ}" placeholder="Кольчужный доспех">
      </label>`;

  return `
    <div class="split">
    <div class="panel">
      <div class="toolbar">${filters}</div>
      <p class="muted" style="padding:0 16px">В списке: ${list.length} из ${kind === "weapon" ? DATA.weapons.length : DATA.armor.length}.</p>
      <div class="grid">
        ${list.map((row) => `
          <button type="button" class="card ${row.id === item.id ? "on" : ""}" data-pick="${kind}" data-id="${row.id}">
            <img src="${icon(row.icon)}" alt="">
            <span>${row.id}</span>
            <small>${row.clsName}</small>
          </button>`).join("")}
      </div>
    </div>
    <div class="stack">
    <div class="panel detail">
      <div class="hero">
        <img src="${icon(item.icon)}" alt="">
        <div>
          <h2>${lv.name}</h2>
          <div class="muted">${item.slotName}. ${item.clsName}. Шагов заточки: ${item.levels.filter((row) => row.chances).length}.</div>
        </div>
      </div>
      <div class="plus">
        ${item.levels.map((row) => `<button type="button" class="${row.plus === lv.plus ? "on" : ""}" data-plus="${kind}" data-value="${row.plus}">+${row.plus}</button>`).join("")}
      </div>
      <div class="stats">${statCards(item, lv)}</div>
      ${lv.desc ? `<p class="desc">${lv.desc}</p>` : ""}
      <p class="note">${kind === "weapon"
        ? "Размах урона считается из кубиков клиента: для 2D8+1 это 3–17. Защита в подсказке оружия обычно нулевая."
        : "Защита — число из подсказки клиента. Поглощение и уклонение — боевые суммы клиента: видимое значение плюс скрытая прибавка заточки. У вещи на +0 скрытой прибавки обычно нет."}</p>
      <h3>Шанс следующей точки</h3>
      ${chanceTable(item, lv)}
      <p class="muted">Строка «+6 → +7» — шанс одной точки с +6 на +7. Ноль значит, что клиентский бросок этим свитком не проходит. Промах в клиентском коде снимает вещь.</p>
    </div>
    <div class="panel table-wrap">
      <h3 style="margin-top:0">Все плюсы этой вещи</h3>
      ${progressTable(item, lv.plus)}
    </div>
    </div>
    </div>`;
}

function compareValue(item, lv, key) {
  if (key === "avg") return lv.dice ? lv.dice.avg : null;
  if (key === "damageText") return lv.damage || null;
  return lv[key] ?? null;
}

function compareRows(left, right) {
  const keys = [
    ["damageText", "Урон", false],
    ["avg", "Средний урон", true],
    ["hit", "Точность", true],
    ["defence", "Защита", true],
    ["absorb", "Поглощение", true],
    ["evade", "Уклонение", true],
    ["absorbMagic", "Поглощение магии", true],
    ["evadeMagic", "Уклонение от магии", true],
    ["absorbRanged", "Поглощение стрел", true],
    ["evadeRanged", "Уклонение от стрел", true],
    ["hp", "HP", true],
    ["critResist", "Сопр. криту", true],
    ["critDamageResist", "Сопр. крит. урону", true],
    ["str", "Сила", true],
    ["dex", "Ловкость", true],
    ["int", "Интеллект", true],
  ];
  return keys.map(([key, label, numeric]) => {
    const a = compareValue(left.item, left.lv, key);
    const b = compareValue(right.item, right.lv, key);
    if ((a == null || a === 0 || a === "") && (b == null || b === 0 || b === "")) return "";
    let aCls = "", bCls = "", delta = "—";
    if (numeric && a != null && b != null) {
      if (a > b) { aCls = "win"; delta = `+${num(a - b)} слева`; }
      else if (b > a) { bCls = "win"; delta = `+${num(b - a)} справа`; }
      else delta = "равно";
    }
    return `<div class="cmp-row"><span>${label}</span><b class="${aCls}">${a == null || a === "" ? "—" : num(a)}</b><b class="${bCls}">${b == null || b === "" ? "—" : num(b)}</b><i>${delta}</i></div>`;
  }).join("");
}

function picker(side) {
  const kind = state[`${side}Kind`];
  const id = state[`${side}Id`];
  const plus = state[`${side}Plus`];
  const item = findGear(kind, id);
  const lv = levelOf(item, plus);
  const options = gearList(kind).map((row) => `<option value="${row.id}" ${row.id === item.id ? "selected" : ""}>${row.id}</option>`).join("");
  return `
    <div class="panel detail">
      <div class="toolbar">
        <label>Тип
          <select data-cmp="${side}Kind">
            <option value="weapon" ${kind === "weapon" ? "selected" : ""}>Оружие</option>
            <option value="armor" ${kind === "armor" ? "selected" : ""}>Доспех или украшение</option>
          </select>
        </label>
        <label>Вещь
          <select data-cmp="${side}Id">${options}</select>
        </label>
      </div>
      <div class="cmp-head">
        <img src="${icon(item.icon)}" alt="">
        <div>
          <b>${lv.name}</b>
          <div class="muted">${item.clsName}</div>
        </div>
      </div>
      <div class="plus">
        ${item.levels.map((row) => `<button type="button" class="${row.plus === lv.plus ? "on" : ""}" data-cmp-plus="${side}" data-value="${row.plus}">+${row.plus}</button>`).join("")}
      </div>
    </div>`;
}

function compareView() {
  const leftItem = findGear(state.leftKind, state.leftId);
  const rightItem = findGear(state.rightKind, state.rightId);
  state.leftId = leftItem.id;
  state.rightId = rightItem.id;
  if (!leftItem.levels.some((lv) => lv.plus === state.leftPlus)) state.leftPlus = leftItem.levels.at(-1).plus;
  if (!rightItem.levels.some((lv) => lv.plus === state.rightPlus)) state.rightPlus = rightItem.levels.at(-1).plus;
  const left = { item: leftItem, lv: levelOf(leftItem, state.leftPlus) };
  const right = { item: rightItem, lv: levelOf(rightItem, state.rightPlus) };
  return `
    <div class="compare-pick">${picker("left")}${picker("right")}</div>
    <div class="panel cmp-table">
      <div class="cmp-row head"><span>Показатель</span><b>${left.lv.name}</b><b>${right.lv.name}</b><i>Разница</i></div>
      ${compareRows(left, right)}
    </div>
    <div class="panel note">Сравниваются числа выбранного плюса. У оружия смотрите урон и точность, у доспеха — защиту, поглощение и уклонение. Поглощение и уклонение здесь боевые: видимое число вещи плюс скрытая прибавка заточки.</div>`;
}

function craftView() {
  const q = state.craftQ.trim().toLocaleLowerCase("ru");
  const rows = DATA.crafts.filter((recipe) => {
    if (state.craftSection !== "all" && recipe.section !== state.craftSection) return false;
    if (state.craftRisk === "risk" && recipe.success >= 100) return false;
    if (state.craftRisk === "sure" && recipe.success < 100) return false;
    const hay = `${recipe.name} ${recipe.mats.map((m) => m.name).join(" ")}`.toLocaleLowerCase("ru");
    if (q && !hay.includes(q)) return false;
    return true;
  });
  const risky = DATA.crafts.filter((recipe) => recipe.success < 100).length;
  return `
    <div class="panel toolbar">
      <label>Раздел
        <select data-change="craftSection">
          ${["all", "Оружие", "Доспехи", "Аксессуары", "Умения", "Материалы"].map((value) => `<option value="${value}" ${state.craftSection === value ? "selected" : ""}>${value === "all" ? "Все разделы" : value}</option>`).join("")}
        </select>
      </label>
      <label>Шанс
        <select data-change="craftRisk">
          <option value="risk" ${state.craftRisk === "risk" ? "selected" : ""}>Только с риском</option>
          <option value="sure" ${state.craftRisk === "sure" ? "selected" : ""}>Только 100%</option>
          <option value="all" ${state.craftRisk === "all" ? "selected" : ""}>Все рецепты</option>
        </select>
      </label>
      <label>Поиск
        <input data-change="craftQ" value="${state.craftQ}" placeholder="Вещь или материал">
      </label>
    </div>
    <div class="panel note">Рецептов: ${DATA.crafts.length}. С шансом ниже 100%: ${risky}. В текущем фильтре: ${rows.length}. Клиент сначала снимает материалы и серебро, потом бросает шанс. 100% в клиенте проходит всегда.</div>
    <div class="panel table-wrap">
      <table>
        <thead><tr><th>Вещь</th><th>Шанс</th><th>Серебро</th><th>Раздел</th><th>Материалы</th></tr></thead>
        <tbody>
          ${rows.map((recipe) => `
            <tr>
              <td><div class="craft-name"><img src="${icon(recipe.itemId)}" alt=""><span>${recipe.count > 1 ? `${recipe.name} ×${recipe.count}` : recipe.name}</span></div></td>
              <td class="${recipe.success <= 6 ? "bad" : recipe.success < 100 ? "warnish" : ""}">${fmt(recipe.success)}</td>
              <td>${silver(recipe.cost)}</td>
              <td>${recipe.sub ? `${recipe.section}, ${recipe.sub}` : recipe.section}</td>
              <td><div class="mats">${recipe.mats.map((mat) => `<span class="mat"><img src="${icon(mat.id)}" alt="">${mat.name} ×${mat.count}</span>`).join("")}</div></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>
    <div class="panel table-wrap">
      <h3 style="margin-top:0">Свитки у Гона</h3>
      <p class="muted">В файлах клиента у этих рецептов success 100.</p>
      <table>
        <thead><tr><th>Свиток</th><th>Шанс</th><th>Серебро</th><th>Материалы</th></tr></thead>
        <tbody>
          ${DATA.scrollMaker.map((recipe) => `
            <tr>
              <td><div class="craft-name"><img src="${icon(recipe.itemId)}" alt=""><span>${recipe.name}</span></div></td>
              <td>100%</td>
              <td>${silver(recipe.cost)}</td>
              <td><div class="mats">${recipe.mats.map((mat) => `<span class="mat"><img src="${icon(mat.id)}" alt="">${mat.name} ×${mat.count}</span>`).join("")}</div></td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function sphereView() {
  return `
    <div class="panel note">Нужны 4 сферы одного вида и одного уровня. Шанс успеха зависит только от уровня: 1→2 это 50%, 2→3 это 33,33%, 3→4 это 20%, 4→5 это 16,67%. Грейд на шанс успеха не влияет. При успехе клиент выбирает грейд результата по весам ниже. При провале в клиентском коде три сферы снимаются, одна остаётся.</div>
    <div class="panel table-wrap">
      <table>
        <thead><tr><th>С уровня</th><th>Грейд исходных</th><th>Шанс успеха</th><th>Серебро</th><th>Обычная</th><th>Редкая</th><th>Эпическая</th><th>Легендарная</th></tr></thead>
        <tbody>
          ${DATA.spheres.map((row) => `
            <tr>
              <td>${row.level} → ${row.level + 1}</td>
              <td>${GRADES[row.grade - 1]}</td>
              <td>${fmt(row.success)}</td>
              <td>${silver(row.fee)}</td>
              ${row.weights.map((weight) => `<td>${weight ? fmt(weight) : "—"}</td>`).join("")}
            </tr>`).join("")}
        </tbody>
      </table>
    </div>
    <div class="panel note">Веса грейда — базовые числа из рецепта, до надбавок клиента. Надбавка за грейд: редкая +10, эпическая +15, легендарная +20. Надбавка за плюс сферы: +1 даёт 12, дальше 14, 16, 18 и 20. Эти надбавки меняют веса результата, не шанс успеха. Одинаково для сфер жизни, души, разрушения, защиты и мастерства.</div>
    <div class="panel table-wrap">
      <h3 style="margin-top:0">Заточка сферы усиления</h3>
      <p class="muted">Обычная сфера усиления и благословенная сфера усиления. В клиенте этот шанс одинаковый у сфер жизни, души, разрушения, защиты и мастерства, на всех уровнях и грейдах.</p>
      <table>
        <thead><tr><th>Шаг</th><th>Обычная сфера усиления</th><th>Благословенная сфера усиления</th></tr></thead>
        <tbody>
          ${DATA.spherePlus.filter((row) => row.normal != null).map((row) => `
            <tr>
              <td>+${row.plus} → +${row.plus + 1}</td>
              <td>${fmt(row.normal)}</td>
              <td>${fmt(row.blessed)}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>
    <div class="panel table-wrap">
      <h3 style="margin-top:0">Особые сферы</h3>
      <p class="muted">Точка руной усиления особой сферы. Если шанса нет, эта сфера дальше не точится.</p>
      <table>
        <thead><tr><th>Сфера</th><th>Шанс</th><th>Результат</th></tr></thead>
        <tbody>
          ${DATA.sphereSpecial.map((row) => `
            <tr>
              <td><div class="craft-name"><img src="${icon(row.id)}" alt=""><span>${row.name}</span></div></td>
              <td>${row.chance == null ? "не точится" : fmt(row.chance)}</td>
              <td>${row.next || "—"}</td>
            </tr>`).join("")}
        </tbody>
      </table>
    </div>`;
}

function render() {
  $("source").textContent = `Источник: ${DATA.source}.`;
  $("warn").textContent = DATA.note;
  for (const tab of ["weapon", "armor", "compare", "craft", "sphere"]) {
    $(`view-${tab}`).classList.toggle("hidden", state.tab !== tab);
  }
  document.querySelectorAll("#tabs button").forEach((btn) => btn.classList.toggle("on", btn.dataset.tab === state.tab));
  $("view-weapon").innerHTML = gearView("weapon");
  $("view-armor").innerHTML = gearView("armor");
  $("view-compare").innerHTML = compareView();
  $("view-craft").innerHTML = craftView();
  $("view-sphere").innerHTML = sphereView();
}

function onClick(event) {
  const tab = event.target.closest("[data-tab]");
  if (tab) { state.tab = tab.dataset.tab; render(); return; }
  const pick = event.target.closest("[data-pick]");
  if (pick) {
    if (pick.dataset.pick === "weapon") { state.weapon = pick.dataset.id; state.weaponPlus = 0; }
    else { state.armor = pick.dataset.id; state.armorPlus = 0; }
    render();
    return;
  }
  const plus = event.target.closest("[data-plus]");
  if (plus) {
    if (plus.dataset.plus === "weapon") state.weaponPlus = Number(plus.dataset.value);
    else state.armorPlus = Number(plus.dataset.value);
    render();
    return;
  }
  const cmpPlus = event.target.closest("[data-cmp-plus]");
  if (cmpPlus) {
    state[`${cmpPlus.dataset.cmpPlus}Plus`] = Number(cmpPlus.dataset.value);
    render();
  }
}

function onChange(event) {
  const field = event.target.dataset.change;
  if (field) {
    state[field] = event.target.value;
    render();
    const again = document.querySelector(`[data-change="${field}"]`);
    if (again && again.tagName === "INPUT") {
      again.focus();
      again.setSelectionRange(again.value.length, again.value.length);
    }
    return;
  }
  const cmp = event.target.dataset.cmp;
  if (!cmp) return;
  state[cmp] = event.target.value;
  if (cmp.endsWith("Kind")) {
    const side = cmp.replace("Kind", "");
    state[`${side}Id`] = gearList(state[cmp])[0].id;
    state[`${side}Plus`] = 0;
  }
  if (cmp.endsWith("Id")) {
    const side = cmp.replace("Id", "");
    state[`${side}Plus`] = 0;
  }
  render();
}

document.addEventListener("click", onClick);
document.addEventListener("change", onChange);
document.addEventListener("input", (event) => {
  if (event.target.dataset.change) onChange(event);
});

fetch("data.json").then((res) => res.json()).then((data) => {
  DATA = data;
  render();
}).catch(() => {
  $("warn").textContent = "Не удалось загрузить данные страницы.";
});
