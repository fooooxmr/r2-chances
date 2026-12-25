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
  compareKind: "armor",
  compareSlot: "armour",
  leftId: "Доспех Ифрита",
  leftPlus: 7,
  leftQ: "",
  rightId: "Доспех тени",
  rightPlus: 7,
  rightQ: "",
  samePlus: true,
  diffOnly: false,
};

let DATA = null;

const $ = (id) => document.getElementById(id);
const icon = (id) => `icons/${id}.png`;
const fmt = (n) => (n == null || n === "" ? "—" : (Number.isInteger(n) ? String(n) : String(n).replace(".", ",")) + "%");
const silver = (n) => Number(n || 0).toLocaleString("ru-RU");
const num = (n) => (n == null || n === "" ? "—" : Number.isInteger(n) ? String(n) : String(n).replace(".", ","));
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[ch]));

function gearList(kind) {
  return kind === "weapon" ? DATA.weapons : DATA.armor;
}
function findGear(kind, id) {
  return gearList(kind).find((item) => item.id === id) || gearList(kind)[0];
}
function slotLabel(item) {
  return item.slot === "cloak" ? "Плащ и крылья" : item.slotName;
}
function comparePool() {
  if (state.compareKind === "weapon") return DATA.weapons;
  return DATA.armor.filter((item) => item.slot === state.compareSlot);
}
function findCompare(id) {
  const pool = comparePool();
  return pool.find((item) => item.id === id) || pool[0];
}
function compareMatches(side) {
  const q = state[`${side}Q`].trim().toLocaleLowerCase("ru");
  if (state.compareKind === "weapon") {
    return DATA.weapons.filter((item) => !q || item.id.toLocaleLowerCase("ru").includes(q));
  }
  if (!q) return comparePool();
  return DATA.armor.filter((item) => item.id.toLocaleLowerCase("ru").includes(q));
}
function syncCompareSelection() {
  const pool = comparePool();
  if (!pool.length) return;
  if (!pool.some((item) => item.id === state.leftId)) state.leftId = pool[0].id;
  if (!pool.some((item) => item.id === state.rightId)) state.rightId = (pool[1] || pool[0]).id;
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
    add("Доп. урон крит. удара", lv.critDamage ? `+${lv.critDamage}` : null);
    add("Скорость атаки", lv.attackRate ? `удар чаще на ${lv.attackRate} мс` : null);
    add("Дальность", lv.range);
    add("Урон заклинаний", lv.magicDamage ? `+${lv.magicDamage}` : null);
    add("Точность магии", lv.magicHit ? `+${lv.magicHit}` : null);
    add("Стихийный урон", attrText(lv));
    add("Вычет точности оружия", lv.skillHit ? lv.skillHit : null);
    add("HP", lv.hp ? `+${lv.hp}` : null);
    add("MP", lv.mp ? `+${lv.mp}` : null);
    add("Восстановление MP", lv.mpRegen ? `+${lv.mpRegen}` : null);
    if (lv.twoHanded) add("Хват", "двуручное");
    for (const line of slainLines(item, lv)) add("Убийца", line);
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
    add("Урон дальних атак", lv.rangedDamage ? `+${lv.rangedDamage}` : null);
    add("Точность дальних атак", lv.rangedHit ? `+${lv.rangedHit}` : null);
    add("Урон заклинаний", lv.magicDamage ? `+${lv.magicDamage}` : null);
    add("Точность магии", lv.magicHit ? `+${lv.magicHit}` : null);
    add("Стихийный урон", attrText(lv));
    add("Вычет точности оружия", lv.skillHit ? lv.skillHit : null);
    add("Доп. урон крит. удара", lv.critDamage ? `+${lv.critDamage}` : null);
    add("Скорость атаки", lv.attackRate ? `удар чаще на ${lv.attackRate} мс` : null);
    add("Скорость перемещения", lv.moveRate ? `+${lv.moveRate} см/с` : null);
    add("Восстановление HP", lv.hpRegen ? `+${lv.hpRegen}` : null);
    add("Восстановление MP", lv.mpRegen ? `+${lv.mpRegen}` : null);
    add("Переносимый вес", lv.weight ? `+${lv.weight}` : null);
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
  if (!lv.chances) return `<p class="muted">С этого плюса вещь больше не точится.</p>`;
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

function chanceBlock(item, lv) {
  if (item.scrollKind === "transform" || !item.levels.some((row) => row.chances)) {
    return `<h3>Заточка</h3>${chanceTable(item, lv)}`;
  }
  if (lv.plus === 0) {
    return `
      <h3>Шанс получить +1</h3>
      <p class="muted">Выбран +0: это стартовая вещь, её ещё не точили. Ниже шанс точки с +0 на +1.</p>
      ${chanceTable(item, lv)}
      <p class="muted">Ноль значит, что клиентский бросок этим свитком не проходит. Промах в клиентском коде снимает вещь.</p>`;
  }
  const from = item.levels.find((row) => row.plus === lv.plus - 1);
  return `
    <h3>Шанс точки с +${lv.plus - 1} на +${lv.plus}</h3>
    <p class="muted">Выбран +${lv.plus}: показан шанс получить именно этот плюс.</p>
    ${from ? chanceTable(item, from) : `<p class="muted">Для этого плюса в клиенте нет предыдущего шага.</p>`}
    <p class="muted">Ноль значит, что клиентский бросок этим свитком не проходит. Промах в клиентском коде снимает вещь.</p>`;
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
    return `<p class="muted">Шанс в строке — точка с этого плюса на следующий. Чтобы увидеть шанс получить +5, откройте строку +4 или выберите кнопку +5 сверху.</p><table><thead><tr><th>Плюс</th><th>Урон</th><th>Размах</th><th>Средний</th><th>Точность</th><th>${scroll}, дальше</th></tr></thead><tbody>${rows}</tbody></table>`;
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
  return `<p class="muted">Шанс в строке — точка с этого плюса на следующий. Чтобы увидеть шанс получить +5, откройте строку +4 или выберите кнопку +5 сверху.</p><table><thead><tr><th>Плюс</th><th>Защита</th><th>Поглощение</th><th>Уклонение</th><th>Погл. без скрытого</th><th>Укл. без скрытого</th><th>Скрытое погл.</th><th>Скрытое укл.</th><th>HP</th><th>${scroll}, дальше</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function gearView(kind) {
  const list = kind === "weapon" ? filteredWeapons() : filteredArmor();
  const selectedId = kind === "weapon" ? state.weapon : state.armor;
  const full = kind === "weapon" ? DATA.weapons : DATA.armor;
  const item = full.find((row) => row.id === selectedId) || list[0] || full[0];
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
        <input data-change="weaponQ" value="${esc(state.weaponQ)}" placeholder="Лук охотника">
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
          <option value="cloak" ${state.armorSlot === "cloak" ? "selected" : ""}>Плащ и крылья</option>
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
        <input data-change="armorQ" value="${esc(state.armorQ)}" placeholder="Плащ, крылья, кольчуга">
      </label>`;

  return `
    <div class="split">
    <div class="panel">
      <div class="toolbar">${filters}</div>
      <p class="muted" style="padding:0 16px">В списке: ${list.length} из ${kind === "weapon" ? DATA.weapons.length : DATA.armor.length}.</p>
      ${list.length ? `<div class="grid">
        ${list.map((row) => `
          <button type="button" class="card ${row.id === item.id ? "on" : ""}" data-pick="${kind}" data-id="${row.id}">
            <img src="${icon(row.icon)}" alt="">
            <span>${row.id}</span>
            <small>${kind === "armor" ? `${slotLabel(row)} · ` : ""}${row.clsName}</small>
          </button>`).join("")}
      </div>` : `<p class="muted empty">По этому запросу ничего не найдено. Исправьте название или очистите поиск.</p>`}
    </div>
    <div class="stack">
    <div class="panel detail">
      <div class="hero">
        <img src="${icon(item.icon)}" alt="">
        <div>
          <h2>${lv.name}</h2>
          <div class="muted">${slotLabel(item)}. ${item.clsName}. Шагов заточки: ${item.levels.filter((row) => row.chances).length}.</div>
          <button type="button" class="text-btn" data-compare-this="${kind}" data-id="${item.id}" data-slot="${item.slot}">Сравнить с другой вещью того же слота</button>
        </div>
      </div>
      <p class="muted plus-label">Плюс вещи. Показатели ниже относятся к выбранному плюсу.</p>
      <div class="plus">
        ${item.levels.map((row) => `<button type="button" class="${row.plus === lv.plus ? "on" : ""}" data-plus="${kind}" data-value="${row.plus}">+${row.plus}</button>`).join("")}
      </div>
      <div class="stats">${statCards(item, lv)}</div>
      ${lv.desc ? `<p class="desc">${esc(lv.desc)}</p>` : ""}
      ${elementNotes(lv).map((line) => `<p class="note">${esc(line)}</p>`).join("")}
      <p class="note">${kind === "weapon"
        ? "Размах урона считается из кубиков клиента: для 2D8+1 это 3–17. Защита в подсказке оружия обычно нулевая."
        : "Защита — число из подсказки клиента. Поглощение и уклонение — боевые суммы клиента: видимое значение плюс скрытая прибавка заточки. У вещи на +0 скрытой прибавки обычно нет."}</p>
      ${chanceBlock(item, lv)}
    </div>
    <div class="panel table-wrap">
      <h3 style="margin-top:0">Все плюсы этой вещи</h3>
      ${progressTable(item, lv.plus)}
    </div>
    </div>
    </div>`;
}

const SLAIN_RACE = {1: "нежити", 3: "существ", 5: "магов", 6: "людей", 9: "демонов", 13: "монстров"};

function attrText(lv) {
  return (lv.attrAdd || []).map((row) => `${row.dice} ${row.name}`).join(", ") || null;
}

function elementNotes(lv) {
  const desc = lv.desc || "";
  const notes = [];
  if (lv.attrAdd && lv.attrAdd.length) {
    const rows = lv.attrAdd.map((row) => `${row.dice} ${row.name}, разброс ${row.min}–${row.max}, среднее ${num(row.avg)}`).join("; ");
    notes.push(`Дополнительный стихийный урон из файла вещи: ${rows}. Клиент бросает этот кубик после обычного удара, если удар не магический, и прибавляет остаток. Из броска вычитается примерно половина поглощения магии цели и сопротивление этой стихии. Стихии клиента: огонь, холод, молния, кислота. У посоха удар магический, поэтому кубик к удару посоха не прибавляется.`);
  }
  if (lv.skillHit) {
    notes.push(`Клиент хранит вычет точности оружия ${lv.skillHit}. Точность оружия в сборке персонажа равна точности вещи ${lv.hit} минус этот вычет. Подсказка вещи показывает полную точность.`);
  }
  if (/молни|электр|огн(?:я|ем|ём)|холодом|кислот/i.test(desc) && !(lv.attrAdd && lv.attrAdd.length)) {
    notes.push("В описании названа стихия или умение. Отдельного кубика стихийного урона в файле этой вещи нет. Такой кубик, 1D3 молнией, записан у шокового оружия и клеймора молнии.");
  }
  if (/Защита от огня|Защита от электрическ|Сопротивление огн|Сопротивление холод|Сопротивление молни|Сопротивление кислот/i.test(desc)) {
    notes.push("Защита от стихии в описании — текст вещи. Числа сопротивления в её файле нет. Клиент вычитает сопротивление стихии из поля elementResists, а у этой вещи такого поля нет.");
  }
  return notes;
}

function slainLines(item, lv) {
  return (lv.slain || []).flatMap((row) => {
    const race = SLAIN_RACE[row[0]];
    if (!race) return [];
    const ranged = item.set === "bow" || item.set === "gun";
    const hit = ranged ? row[4] : row[2];
    const dmg = ranged ? row[5] : row[3];
    return [`${race} ур. ${row[1]}: точность +${hit}, урон +${dmg}`];
  });
}

const COMPARE_NOTES = {
  damageText: "Урон оружия — разброс урона самой вещи, без прибавки персонажа. В бою клиент бросает это значение и добавляет бонус урона персонажа: от силы для ближнего боя, от ловкости для дальнего, плюс урон с вещей.",
  avg: "Средний урон — среднее значение разброса оружия. Это ещё не урон по цели: после броска клиент вычитает примерно половину поглощения цели.",
  hit: "Точность вещи прибавляется к точности персонажа. Для ближней и дальней атаки шанс попадания равен точности × 100 / уклонение цели, не выше 95% и не ниже 0%. Если уклонение цели 0, шанс попадания 95%. Против игрока клиент берёт точность PvP: она ниже обычной на штраф от уровня, но прибавка вещи входит и туда. Подсказка доспеха называет это число точностью ближних атак, если оно отличается от точности дальних.",
  rangedHit: "Точность дальних атак прибавляется только когда удар дальний: лук, ружьё или орб. Вместе с обычной точностью она повышает шанс попасть по уклонению цели от стрел.",
  magicHit: "Точность магии вещи прибавляется к точности заклинаний. Если в файле вещи отдельного поля нет, клиент берёт обычную точность этой же вещи. У +7 орба призывателя отдельного поля нет, поэтому точность магии равна точности 9. Если поле записано нулём, клиент оставляет 0 и обычную точность не подставляет. Против монстра шанс промаха магией держится от 5% до 50% и растёт, когда уклонение цели выше точности магии. Против игрока промах магии считается отдельной формулой.",
  attrText: "Стихийный урон — отдельный кубик из поля вещи. Сейчас у вещей встречается 1D3 молнией: у шокового оружия и клеймора молнии. Клиент бросает его после обычного удара, если удар не магический, вычитает примерно половину поглощения магии цели и её сопротивление молнии, и прибавляет остаток, если он больше нуля. У посоха удар магический, поэтому этот кубик к удару посоха не прибавляется. Названия вроде «Электрический удар» и «Оглушение молнией» остаются текстом описания: отдельного числа урона у них в файле вещи нет.",
  skillHit: "Вычет точности оружия есть у шокового лука и шокового орба. Клиент считает точность оружия как точность вещи минус этот вычет и прибавляет её к дальней точности персонажа. Подсказка вещи показывает полную точность, без вычета.",
  magicDamage: "Урон заклинаний прибавляется к силе магической атаки. Из урона заклинания затем вычитается примерно половина поглощения магии цели.",
  crit: "На сайте показано число из файла вещи, то же, что в описании «Шанс крит. удара +45». Подсказка клиента показывает половину этого числа: 45 становится «Крит +22,5%». В бою клиент тоже делит число вещи на 2 и прибавляет его к шансу крита. К этому шансу всегда добавляется ещё 0,5 процентного пункта. Каждые 10 ловкости дают +1 к сырому криту до этого деления.",
  critDamage: "Доп. урон крит. удара добавляется только при крите. Критический урон равен большему из двух чисел: обычный урон и двойной урон плюс эта прибавка минус сопротивление крит. урону цели.",
  attackRate: "Скорость атаки в клиенте записана как «удар чаще на N мс». Это число вычитается из интервала между ударами. Интервал не становится короче 0,2 секунды. Базовый интервал зависит от класса и превращения, ловкость тоже может его сократить.",
  range: "Дальность оружия — дистанция, с которой клиент разрешает удар. К ней добавляются размер тела атакующего и размер цели. По игроку дальность удара не меньше 0,9. Если у оружия дальности нет, ближний бой берёт короткую дистанцию: 1,5 плюс прибавка дальности ближнего удара оружия. Автоатака ещё бьёт, пока дистанция не больше дальности × 1,15. Отдельная проверка попадания допускает запас × 1,35.",
  hp: "HP вещи прибавляется к максимуму HP. Сила тоже даёт HP: +3 за каждую единицу силы.",
  mp: "MP вещи прибавляется к максимуму MP. Интеллект тоже даёт MP: обычно +2 за единицу, у мага +3.",
  hpRegen: "Восстановление HP вещи прибавляется к восстановлению HP персонажа. Сила тоже даёт своё восстановление HP по формуле класса. При весе от 70% шкала веса пишет: «Слишком тяжело. Автоматическое восстановление HP и MP невозможно.»",
  mpRegen: "Восстановление MP вещи прибавляется к восстановлению MP персонажа. Интеллект добавляет ещё +1 к восстановлению MP за каждые 4 интеллекта. При весе от 70% шкала веса пишет, что автоматическое восстановление HP и MP невозможно.",
  str: "Сила вещи прибавляется к силе персонажа. Каждая единица силы даёт +3 к максимуму HP и +30 к переносимому весу. Ближняя точность растёт на 1 за каждые 2 силы выше базовой силы класса. Ближний урон, доп. урон крита и часть восстановления HP считаются от силы по формуле класса.",
  dex: "Ловкость вещи прибавляется к ловкости персонажа. Дальняя точность равна ловкости минус классовая поправка. Каждые 10 ловкости дают +1 к сырому криту. У части классов ловкость ещё повышает поглощение, скорость атаки и скорость движения.",
  int: "Интеллект вещи прибавляется к интеллекту персонажа. От него растут максимум MP и восстановление MP. Магический урон и точность магии у части классов считаются от интеллекта. Ассасин для точности магии берёт ближнюю точность, а не интеллект.",
  twoHanded: "Двуручное оружие снимает щит. Браслет в слоте щита остаётся. Стрелы, патроны и камни души в этом слоте остаются, если оружие не ближнее. Если надеть щит при двуручном оружии, клиент снимает оружие.",
  slainText: "Убийца добавляет точность и урон против указанной расы: нежити, существ, магов, людей, демонов или монстров. У лука и ружья берутся отдельные числа точности и урона. Если на оружии есть и запись по монстрам, и запись по конкретной расе, клиент берёт запись с большим уровнем из подсказки. Против игроков прибавка «против монстров» не действует: в клиенте игрок относится к расе людей.",
  defence: "Защита — число из подсказки вещи. Для +0 это видимое поглощение плюс видимое уклонение. При заточке подсказка растёт отдельно от боевых сумм. Скрытое поглощение и скрытое уклонение в защиту не входят. Урон в бою режет поглощение, а не это число.",
  absorb: "Поглощение здесь боевое: видимое поглощение плюс скрытая прибавка заточки. Это поглощение ближних атак. Из урона вычитается половина поглощения: целая половина, а если число нечётное, ещё 1 с шансом 50%. Обычный попавший удар после этого оставляет не меньше 1 урона.",
  evade: "Уклонение здесь боевое: видимое уклонение плюс скрытая прибавка заточки. Это уклонение от ближних атак. Шанс попадания атакующего равен его точности × 100 / это уклонение, не выше 95%.",
  absorbMagic: "Поглощение магии. Если у вещи нет отдельного числа, клиент берёт обычное поглощение. Из урона заклинания вычитается примерно половина этого поглощения.",
  evadeMagic: "Уклонение от магии. Если отдельного числа нет, берётся обычное уклонение. От него зависит, промахнётся ли заклинание. Защита от расы к уклонению от магии не добавляется.",
  absorbRanged: "Поглощение стрел. Если отдельного числа нет, берётся обычное поглощение. Из урона дальней атаки вычитается примерно половина этого поглощения.",
  evadeRanged: "Уклонение от стрел. Если отдельного числа нет, берётся обычное уклонение. Шанс попадания дальней атаки считается от точности атакующего и этого уклонения, потолок 95%.",
  dpv: "Поглощение без скрытого — видимое число вещи. В бою к нему добавляется скрытое поглощение, и уже эта сумма режет урон.",
  ddv: "Уклонение без скрытого — видимое число вещи. В бою к нему добавляется скрытое уклонение, и уже эта сумма снижает шанс попадания.",
  hdpv: "Скрытое поглощение появляется с заточкой. В подсказку «Защита» оно не входит, в боевое поглощение входит.",
  hddv: "Скрытое уклонение появляется с заточкой. В подсказку «Защита» оно не входит, в боевое уклонение входит.",
  bonusDamage: "Доп. урон прибавляется к урону атаки оружием. Подсказка доспеха называет его уроном ближних атак, но лист персонажа добавляет это число и к ближней, и к дальней атаке.",
  rangedDamage: "Урон дальних атак добавляется к урону только когда атака дальняя. К ближнему удару это число не прибавляется.",
  critResist: "Сопр. криту снижает шанс, что по вам пройдёт крит. Клиент делит число вещи на 2: сопротивление 3 уменьшает шанс крита атакующего на 1,5 процентного пункта. В описании вещи то же число часто записано как «Вероятность получения крит. урона -3».",
  critDamageResist: "Сопр. крит. урону вычитается из добавки критического удара. Крит при этом не становится слабее обычного попадания: клиент оставляет большее из обычного урона и критического.",
  moveRate: "Скорость перемещения прибавляется к скорости движения в см/с. Без превращения базовая скорость 350 см/с. Клиент переводит сумму в метры в секунду. Ловкость тоже может добавить скорость по формуле класса.",
  weight: "Переносимый вес вещи прибавляется к максимуму веса. От 70% веса клиент ставит перегруз, и шкала пишет, что автоматическое восстановление HP и MP невозможно. Если вес уже не позволяет положить предмет, клиент пишет: «Из-за слишком большого веса данный предмет не может быть добавлен в инвентарь.»",
};

function compareValue(item, lv, key) {
  if (key === "avg") return lv.dice ? lv.dice.avg : null;
  if (key === "damageText") return lv.damage || null;
  if (key === "attrText") return attrText(lv);
  if (key === "twoHanded") return lv.twoHanded ? "двуручное" : "одноручное";
  if (key === "slainText") return slainLines(item, lv).join("; ") || null;
  return lv[key] ?? null;
}

function showCompare(value, key) {
  if (value == null || value === "") return "—";
  if (key === "attackRate") return `${num(value)} мс`;
  if (key === "moveRate") return `${num(value)} см/с`;
  if (key === "damageText" || key === "twoHanded" || key === "slainText" || key === "attrText") return esc(value);
  return num(value);
}

function compareRows(left, right) {
  const keys = state.compareKind === "weapon"
    ? [
      ["damageText", "Урон", false],
      ["avg", "Средний урон", true],
      ["hit", "Точность", true],
      ["rangedHit", "Точность дальних атак", true],
      ["magicHit", "Точность магии", true],
      ["magicDamage", "Урон заклинаний", true],
      ["attrText", "Стихийный урон", false],
      ["skillHit", "Вычет точности оружия", true],
      ["crit", "Крит", true],
      ["critDamage", "Доп. урон крит. удара", true],
      ["attackRate", "Скорость атаки, удар чаще на", true],
      ["range", "Дальность", true],
      ["hp", "HP", true],
      ["mp", "MP", true],
      ["mpRegen", "Восстановление MP", true],
      ["str", "Сила", true],
      ["dex", "Ловкость", true],
      ["int", "Интеллект", true],
      ["twoHanded", "Хват", false],
      ["slainText", "Убийца", false],
    ]
    : [
      ["defence", "Защита", true],
      ["absorb", "Поглощение", true],
      ["evade", "Уклонение", true],
      ["absorbMagic", "Поглощение магии", true],
      ["evadeMagic", "Уклонение от магии", true],
      ["absorbRanged", "Поглощение стрел", true],
      ["evadeRanged", "Уклонение от стрел", true],
      ["dpv", "Поглощение без скрытого", true],
      ["ddv", "Уклонение без скрытого", true],
      ["hdpv", "Скрытое поглощение", true],
      ["hddv", "Скрытое уклонение", true],
      ["hp", "HP", true],
      ["mp", "MP", true],
      ["hpRegen", "Восстановление HP", true],
      ["mpRegen", "Восстановление MP", true],
      ["crit", "Крит", true],
      ["critDamage", "Доп. урон крит. удара", true],
      ["bonusDamage", "Доп. урон", true],
      ["rangedDamage", "Урон дальних атак", true],
      ["magicDamage", "Урон заклинаний", true],
      ["critResist", "Сопр. криту", true],
      ["critDamageResist", "Сопр. крит. урону", true],
      ["hit", "Точность", true],
      ["rangedHit", "Точность дальних атак", true],
      ["magicHit", "Точность магии", true],
      ["attrText", "Стихийный урон", false],
      ["skillHit", "Вычет точности оружия", true],
      ["attackRate", "Скорость атаки, удар чаще на", true],
      ["moveRate", "Скорость перемещения", true],
      ["str", "Сила", true],
      ["dex", "Ловкость", true],
      ["int", "Интеллект", true],
      ["weight", "Переносимый вес", true],
      ["slainText", "Убийца", false],
    ];
  const rows = keys.map(([key, label, mode]) => {
    const rawA = compareValue(left.item, left.lv, key);
    const rawB = compareValue(right.item, right.lv, key);
    let a = rawA;
    let b = rawB;
    const numeric = mode === true || mode === "low";
    if (numeric) {
      if (a == null) a = 0;
      if (b == null) b = 0;
    }
    if ((a == null || a === 0 || a === "") && (b == null || b === 0 || b === "")) return null;
    const same = numeric ? a === b : String(a ?? "") === String(b ?? "");
    if (state.diffOnly && same) return null;
    let aCls = "", bCls = "", delta = "—";
    if (numeric) {
      const leftBetter = mode === "low" ? a < b : a > b;
      const rightBetter = mode === "low" ? b < a : b > a;
      if (leftBetter) { aCls = "win"; delta = `${mode === "low" ? "меньше" : "+"+num(a - b)} слева`; }
      else if (rightBetter) { bCls = "win"; delta = `${mode === "low" ? "меньше" : "+"+num(b - a)} справа`; }
      else delta = "равно";
    }
    const shownA = numeric && rawA == null && a === 0 ? null : a;
    const shownB = numeric && rawB == null && b === 0 ? null : b;
    return { key, html: `<div class="cmp-row"><span>${label}<sup>${0}</sup></span><b class="${aCls}">${showCompare(shownA, key)}</b><b class="${bCls}">${showCompare(shownB, key)}</b><i>${delta}</i></div>` };
  }).filter(Boolean);
  const html = rows.map((row, index) => row.html.replace("<sup>0</sup>", `<sup>${index + 1}</sup>`)).join("");
  return { html, keys: rows.map((row) => row.key) };
}

function compareNotes(keys) {
  if (!keys.length) return "";
  return `<div class="panel footnotes"><p>Что даёт каждый показатель и как он влияет на бой. Объяснения взяты из формул клиента. Сервер может считать бой иначе.</p><ol>${keys.map((key) => `<li>${esc(COMPARE_NOTES[key] || "")}</li>`).join("")}</ol></div>`;
}

function picker(side) {
  syncCompareSelection();
  const item = findCompare(state[`${side}Id`]);
  const lv = levelOf(item, state[`${side}Plus`]);
  const matches = compareMatches(side);
  return `
    <div class="panel detail">
      <label>Поиск
        <input data-cmp-q="${side}" value="${esc(state[`${side}Q`])}" placeholder="${state.compareKind === "armor" ? "Плащ, крылья, название" : "Название вещи"}">
      </label>
      <div class="pick-list">
        ${matches.length ? matches.map((row) => `
          <button type="button" class="pick-row ${row.id === item.id ? "on" : ""}" data-cmp-pick="${side}" data-id="${esc(row.id)}">
            <img src="${icon(row.icon)}" alt="">
            <span>${esc(row.id)}</span>
            <small>${esc(state.compareKind === "armor" ? `${slotLabel(row)} · ${row.clsName}` : row.clsName)}</small>
          </button>`).join("") : `<p class="muted">По этому запросу ничего не найдено. Исправьте название или очистите поиск.</p>`}
      </div>
      <div class="cmp-head">
        <img src="${icon(item.icon)}" alt="">
        <div>
          <b>${lv.name}</b>
          <div class="muted">${slotLabel(item)}. ${item.clsName}</div>
        </div>
      </div>
      <div class="plus">
        ${item.levels.map((row) => `<button type="button" class="${row.plus === lv.plus ? "on" : ""}" data-cmp-plus="${side}" data-value="${row.plus}">+${row.plus}</button>`).join("")}
      </div>
    </div>`;
}

function compareView() {
  syncCompareSelection();
  const leftItem = findCompare(state.leftId);
  const rightItem = findCompare(state.rightId);
  state.leftId = leftItem.id;
  state.rightId = rightItem.id;
  if (!leftItem.levels.some((lv) => lv.plus === state.leftPlus)) state.leftPlus = leftItem.levels.at(-1).plus;
  if (!rightItem.levels.some((lv) => lv.plus === state.rightPlus)) state.rightPlus = rightItem.levels.at(-1).plus;
  if (state.samePlus) {
    const shared = leftItem.levels.some((lv) => lv.plus === state.leftPlus) && rightItem.levels.some((lv) => lv.plus === state.leftPlus)
      ? state.leftPlus
      : Math.min(leftItem.levels.at(-1).plus, rightItem.levels.at(-1).plus);
    state.leftPlus = shared;
    state.rightPlus = shared;
  }
  const left = { item: leftItem, lv: levelOf(leftItem, state.leftPlus) };
  const right = { item: rightItem, lv: levelOf(rightItem, state.rightPlus) };
  const compared = compareRows(left, right);
  const slots = [
    ["armour", "Доспех"], ["helmet", "Шлем"], ["gloves", "Перчатки"], ["boots", "Сапоги"],
    ["shield", "Щит и браслет"], ["cloak", "Плащ и крылья"], ["necklace", "Ожерелье"], ["belt", "Пояс"], ["ring", "Кольцо"],
  ];
  return `
    <div class="panel toolbar">
      <label>Что сравниваем
        <select data-compare-kind>
          <option value="weapon" ${state.compareKind === "weapon" ? "selected" : ""}>Оружие с оружием</option>
          <option value="armor" ${state.compareKind === "armor" ? "selected" : ""}>Доспех или украшение того же слота</option>
        </select>
      </label>
      ${state.compareKind === "armor" ? `
        <label>Слот
          <select data-compare-slot>
            ${slots.map(([id, name]) => `<option value="${id}" ${state.compareSlot === id ? "selected" : ""}>${name}</option>`).join("")}
          </select>
        </label>` : ""}
      <button type="button" class="text-btn" data-swap>Поменять местами</button>
      <label class="check"><input type="checkbox" data-same-plus ${state.samePlus ? "checked" : ""}> Одинаковый плюс</label>
      <label class="check"><input type="checkbox" data-diff-only ${state.diffOnly ? "checked" : ""}> Только различия</label>
    </div>
    <div class="compare-pick">${picker("left")}${picker("right")}</div>
    <div class="panel cmp-table">
      <div class="cmp-row head"><span>Показатель</span><b>${left.lv.name}</b><b>${right.lv.name}</b><i>Разница</i></div>
      ${compared.html || `<p class="muted empty">На этих плюсах отличий нет.</p>`}
    </div>
    ${compareNotes(compared.keys)}
    <div class="panel note">Сравниваются только вещи одного слота. Оружие с доспехом не сравнивается. Крылья в клиенте надеваются в слот плаща. Поиск в сравнении смотрит все слоты: если выбрать плащ или крылья, слот переключится сам. Пустой поиск оставляет строку на месте. Номер у показателя совпадает со сноской под таблицей.</div>`;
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
        <input data-change="craftQ" value="${esc(state.craftQ)}" placeholder="Вещь или материал">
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

function rememberFocus(selector) {
  const again = document.querySelector(selector);
  if (again && again.tagName === "INPUT" && again.type !== "checkbox") {
    again.focus();
    again.setSelectionRange(again.value.length, again.value.length);
  }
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
  const compareThis = event.target.closest("[data-compare-this]");
  if (compareThis) {
    const kind = compareThis.dataset.compareThis;
    state.tab = "compare";
    state.compareKind = kind;
    if (kind === "armor") state.compareSlot = compareThis.dataset.slot;
    state.leftId = compareThis.dataset.id;
    state.leftQ = "";
    state.rightQ = "";
    syncCompareSelection();
    if (state.rightId === state.leftId) {
      const other = comparePool().find((row) => row.id !== state.leftId);
      if (other) state.rightId = other.id;
    }
    const plusValue = kind === "weapon" ? state.weaponPlus : state.armorPlus;
    state.leftPlus = plusValue;
    state.rightPlus = plusValue;
    render();
    return;
  }
  const cmpPick = event.target.closest("[data-cmp-pick]");
  if (cmpPick) {
    const side = cmpPick.dataset.cmpPick;
    const picked = (state.compareKind === "weapon" ? DATA.weapons : DATA.armor).find((row) => row.id === cmpPick.dataset.id);
    if (picked && state.compareKind === "armor" && picked.slot !== state.compareSlot) {
      state.compareSlot = picked.slot;
      const other = side === "left" ? "right" : "left";
      state[`${side}Id`] = picked.id;
      state[`${side}Q`] = "";
      const pool = comparePool();
      if (!pool.some((row) => row.id === state[`${other}Id`])) {
        state[`${other}Id`] = (pool.find((row) => row.id !== picked.id) || picked).id;
      }
    } else {
      state[`${side}Id`] = cmpPick.dataset.id;
    }
    if (!state.samePlus) state[`${side}Plus`] = 0;
    render();
    return;
  }
  if (event.target.closest("[data-swap]")) {
    [state.leftId, state.rightId] = [state.rightId, state.leftId];
    [state.leftPlus, state.rightPlus] = [state.rightPlus, state.leftPlus];
    [state.leftQ, state.rightQ] = [state.rightQ, state.leftQ];
    render();
    return;
  }
  const cmpPlus = event.target.closest("[data-cmp-plus]");
  if (cmpPlus) {
    const value = Number(cmpPlus.dataset.value);
    if (state.samePlus) {
      state.leftPlus = value;
      state.rightPlus = value;
    } else {
      state[`${cmpPlus.dataset.cmpPlus}Plus`] = value;
    }
    render();
  }
}

function onChange(event) {
  const field = event.target.dataset.change;
  if (field) {
    state[field] = event.target.value;
    render();
    rememberFocus(`[data-change="${field}"]`);
    return;
  }
  if (event.target.dataset.compareKind != null) {
    state.compareKind = event.target.value;
    state.leftQ = "";
    state.rightQ = "";
    if (state.compareKind === "weapon") {
      state.leftId = "Меч Ифрита";
      state.rightId = "Широкий меч";
    } else {
      state.compareSlot = "armour";
      state.leftId = "Доспех Ифрита";
      state.rightId = "Доспех тени";
    }
    syncCompareSelection();
    render();
    return;
  }
  if (event.target.dataset.compareSlot != null) {
    state.compareSlot = event.target.value;
    state.leftQ = "";
    state.rightQ = "";
    syncCompareSelection();
    render();
    return;
  }
  if (event.target.dataset.samePlus != null) {
    state.samePlus = event.target.checked;
    render();
    return;
  }
  if (event.target.dataset.diffOnly != null) {
    state.diffOnly = event.target.checked;
    render();
  }
}

document.addEventListener("click", onClick);
document.addEventListener("change", onChange);
document.addEventListener("input", (event) => {
  if (event.target.dataset.change) {
    onChange(event);
    return;
  }
  const side = event.target.dataset.cmpQ;
  if (!side) return;
  state[`${side}Q`] = event.target.value;
  render();
  rememberFocus(`[data-cmp-q="${side}"]`);
});

fetch("data.json").then((res) => res.json()).then((data) => {
  DATA = data;
  render();
}).catch(() => {
  $("warn").textContent = "Не удалось загрузить данные страницы.";
});
