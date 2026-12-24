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

// Ana sayfa ve takvim sayaçları
async function dates(key) {
  const value = (await getDoc(doc(db, "settings", "site"))).data()?.[key];
  if (!value || localStorage.getItem(key) === value) return;
  localStorage.setItem(key, value);
  location.reload(); // sayaç yeni tarihle baştan başlasın
}

async function committees(box) {
  const items = await load("committees");
  if (!items.length) return;
  box.replaceChildren(...items.map(c => {
    const card = el("div", "committee-card");
    const image = el("div", "card-image");
    image.style.backgroundImage = `url("${c.img || ""}")`;
    const top = el("div", "card-top");
    top.append(el("span", "", c.tag), el("span", "", "Rayfelmun '27"));
    const content = el("div", "card-content");
    content.append(top, el("h3", "card-title", c.title));
    card.append(image, el("div", "card-overlay"), content);
    const members = Array.from({ length: 6 }, (_, i) =>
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

// Her sayfada yalnızca o sayfada bulunan bölümler çalışır
const run = task => task.catch(err => console.error("cms.js:", err));
const committeeBox = document.querySelector(".committees-container");
const teamBox = document.querySelector(".team-container");

if (committeeBox) run(committees(committeeBox));
if (teamBox) run(team(teamBox));
if (document.getElementById("calendar-content")) {
  run(events());
  run(dates("calendarDate"));
}
if (document.getElementById("days")) run(dates("conferenceDate"));