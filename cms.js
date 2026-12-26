// Panelden kaydedilen içeriği Firestore'dan okuyup sayfalara yerleştirir.
// Bir koleksiyon boşsa ya da okunamazsa HTML'deki mevcut içerik aynen kalır.
import { db } from "./firebase-config.js";
import { collection, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const el = (tag, className = "", text = "") =>
  Object.assign(document.createElement(tag), { className, textContent: text });

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

async function load(name) {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map(d => d.data()).sort((a, b) => a.order - b.order);
}

// Ana sayfa ve takvim sayaçları (tarihler Türkiye saati)
const settings = async () => (await getDoc(doc(db, "settings", "site"))).data() || {};

function countdown(date, ids, done) {
  const end = date ? new Date(date + ":00+03:00").getTime() : 0;
  let id;
  const tick = () => {
    const left = end ? end - Date.now() : 0;
    const s = Math.max(0, Math.floor(left / 1000));
    [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach((n, i) =>
      document.getElementById(ids[i]).textContent = String(Math.floor(n)).padStart(2, "0"));
    if (end && left <= 0) { clearInterval(id); done(); }
  };
  id = setInterval(tick, 1000);
  tick();
}

async function conferenceCounter(box) {
  const { conferenceDate: date, conferenceMode: mode = "on" } = await settings();
  if (mode === "on" && !date) return;
  clearInterval(timer); // index.html içindeki eski sayaç
  if (mode === "hide") return box.style.display = "none";
  const ids = ["days", "hours", "minutes", "seconds"];
  box.innerHTML = ["Days", "Hours", "Mıns", "Secs"].map((label, i) =>
    `<div class="time-box"><span id="${ids[i]}">00</span><label>${label}</label></div>`).join("");
  countdown(mode === "on" ? date : "", ids, () => box.innerHTML =
    "<h3 style='color:var(--text-secondary); letter-spacing:2px;'>Thank you for your participation.<br>See You Next Year</h3>");
}

async function calendarCounter() {
  const { calendarDate: date, calendarMode: mode = "on" } = await settings();
  if (mode === "on" && !date) return;
  clearInterval(countdownInterval); // calendar.html içindeki eski sayaç
  const area = document.getElementById("countdown-area");
  const content = document.getElementById("calendar-content");
  const open = () => { area.style.display = "none"; content.style.display = "block"; };
  if (mode === "open") return open();
  area.style.display = "";
  content.style.display = "none";
  area.querySelector(".timer-grid").style.display = mode === "soon" ? "none" : "";
  if (mode === "on") countdown(date, ["days-num", "hours-num", "mins-num", "secs-num"], open);
}

// Kilitli kart: fotoğraf hiç yüklenmez, tıklanamaz
const lockIcon = '<svg width="44" height="44" viewBox="0 0 24 24" fill="#27f4d2" aria-hidden="true"><path d="M17 9V7A5 5 0 0 0 7 7v2H5v13h14V9zM9 7a3 3 0 0 1 6 0v2H9z"/></svg>';
function lockBox() {
  const box = el("div");
  box.style.cssText = "position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#142948;color:#fff;font-weight:700;letter-spacing:2px;text-align:center";
  box.innerHTML = lockIcon + "<span>TO BE ANNOUNCED</span>";
  return box;
}

async function committees(box) {
  const items = await load("committees");
  if (!items.length) return;
  box.replaceChildren(...items.map(c => {
    const card = el("div", "committee-card");
    if (c.locked) {
      card.style.cssText = "position:relative;cursor:default";
      card.append(lockBox());
      return card;
    }
    const image = el("div", "card-image");
    image.style.backgroundImage = `url("${c.img || ""}")`;
    const top = el("div", "card-top");
    top.append(el("span", "", c.tag), el("span", "", "Rayfelmun '27"));
    const content = el("div", "card-content");
    content.append(top, el("h3", "card-title", c.title));
    card.append(image, el("div", "card-overlay"), content);
    const members = Array.from({ length: 3 }, (_, i) =>
      [c.members?.[i]?.img || "", esc(c.members?.[i]?.name)]);
    card.onclick = () => window.openModal(c.title || "", c.tag || "", c.img || "",
      c.topic || "", c.desc || "", c.guide || "", ...members);
    return card;
  }));
}

async function team(box) {
  const [people, groups] = await Promise.all([load("team"), load("groups")]);

  // teamData, team.html içindeki script'te tanımlı
  for (const g of groups) {
    teamData[g.key] = {
      title: esc(g.title),
      img: esc(g.img),
      members: (g.members || "").split("\n").filter(line => line.trim()).map(line => {
        const [name, role = ""] = line.split("|").map(s => esc(s.trim()));
        return { name, role };
      })
    };
  }
  if (!people.length) return;

  box.replaceChildren(...people.map(p => {
    const card = el("div", p.key ? "team-card interactive" : "team-card");
    const imageBox = el("div", "member-image");
    if (p.locked) {
      card.className = "team-card";
      card.style.cursor = "default";
      imageBox.style.position = "relative";
      imageBox.style.minHeight = "260px";
      imageBox.append(lockBox());
      const hidden = el("div", "member-info");
      hidden.append(el("h3", "", "To Be Announced"), el("p", "", p.role));
      card.append(imageBox, hidden);
      return card;
    }
    imageBox.append(Object.assign(el("img"), { src: p.img || "", alt: p.name || "" }));
    const info = el("div", "member-info");
    info.append(el("h3", "", p.name), el("p", "", p.role));
    card.append(imageBox, info);
    if (p.key) card.onclick = () => {
      const data = teamData[p.key.trim()];
      if (!data) return;
      document.getElementById("modalCard").classList.remove("double-layout");
      document.getElementById("modalBodyWrapper").innerHTML = createCardHTML(data);
      document.getElementById("teamModal").classList.add("active");
    };
    return card;
  }));
}

async function events() {
  const items = await load("events");
  if (!items.length) return;
  for (const day of [1, 2, 3]) {
    const line = document.querySelector(`#day${day} .timeline`);
    line.replaceChildren(...items.filter(e => Number(e.day) === day).map(e => {
      const content = el("div", "event-content");
      content.append(el("h3", "", e.title), el("p", "", e.desc));
      const item = el("div", "event-item");
      item.append(el("div", "event-time", e.time), el("div", "event-dot"), content);
      return item;
    }));
  }
}

async function apply() {
  const [a, list] = await Promise.all([
    getDoc(doc(db, "settings", "apply")).then(d => d.data() || {}), load("committees")]);
  const set = (node, text) => { if (node && text) node.textContent = text; };
  const fees = document.querySelectorAll(".apply-card .fee-text");
  set(fees[0], a.teamFee);
  set(fees[1], a.soloFee);
  if (a.teamLink) document.querySelector(".apply-card a.card-btn").href = a.teamLink;
  set(document.querySelector(".iban-box p"), a.paymentNote);
  set(document.querySelector(".iban-number"), a.iban);
  if (a.recipient) set(document.querySelector(".iban-box p:last-child"), "Recipient Name: " + a.recipient);
  // Kilitli başvuru butonları
  const lockButton = node => {
    const button = el("button", node.className, "🔒 To Be Announced");
    button.disabled = true;
    button.style.cssText = "opacity:.6;cursor:not-allowed";
    node.replaceWith(button);
  };
  const buttons = document.querySelectorAll(".apply-card .card-btn");
  ["lockTeam", "lockSolo", "lockVisitor"].forEach((key, i) => { if (a[key] && buttons[i]) lockButton(buttons[i]); });

  // Komite listesi panelin Komiteler sekmesinden gelir
  if (!list.length) return;
  document.querySelector(".committee-grid-layout").replaceChildren(...list.map(c => {
    const name = (c.title || "").trim();
    const countries = (c.seats || "").split(/[,\n]/).map(x => x.trim().toUpperCase()).filter(Boolean);
    if (countries.length) committeeData[name] = countries;
    const locked = c.locked || c.applyLocked;
    const closed = locked || !committeeData[name];
    const label = locked ? "🔒 To Be Announced" : closed ? `🔒 ${name} · Seats TBA` : name;
    const button = el("button", "committee-btn", label);
    button.disabled = closed;
    if (closed) button.style.cssText = "opacity:.5;cursor:not-allowed";
    button.onclick = () => window.selectCommittee(name);
    return button;
  }));
}

// Üst menüdeki APPLY NOW butonları
async function applyNow() {
  if (!(await getDoc(doc(db, "settings", "apply"))).data()?.lockNav) return;
  for (const link of document.querySelectorAll('a[href="apply.html"]')) {
    link.textContent = "🔒 APPLY SOON";
    link.removeAttribute("href");
    link.style.cssText = "opacity:.6;cursor:not-allowed";
  }
}

// Her sayfada yalnızca o sayfada bulunan bölümler çalışır
const run = task => task.catch(err => console.error("cms.js:", err));
const committeeBox = document.querySelector(".committees-container");
const teamBox = document.querySelector(".team-container");

// Kilitler okunmadan kartlar gösterilmez
const guarded = (box, task) => task(box).then(
  () => box.style.visibility = "visible",
  err => { console.error("cms.js:", err); box.before(el("p", "", "Content could not be loaded. Please refresh the page.")); });
if (committeeBox) guarded(committeeBox, committees);
if (teamBox) guarded(teamBox, team);
const applyGrid = document.querySelector(".apply-grid");
if (applyGrid) guarded(applyGrid, apply);
run(applyNow());
if (document.getElementById("calendar-content")) {
  run(events());
  run(calendarCounter());
}
const counterBox = document.querySelector(".countdown");
if (counterBox) run(conferenceCounter(counterBox));