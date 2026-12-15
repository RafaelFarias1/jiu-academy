import {
  update,
  updateAcademy,
  viewState,
  today,
  decodePhoto,
  check,
} from "./model.js";
import { studyUpdate } from "./study-server.js";
const { data, day, items } = await fetch("/seed.json").then((r) => r.json());
const offset = Date.parse(today()) - Date.parse(day);
for (const row of [
  ...data.people,
  ...data.lessons,
  ...data.cycles,
  ...data.posts,
]) {
  for (const k of ["day", "start", "end", "joined", "last", "published"])
    if (row[k])
      row[k] = new Date(Date.parse(row[k]) + offset).toISOString().slice(0, 10);
}
let state = data,
  user = null;
const photos = new Map();
function storePhoto(kind, id, jpg) {
  const key = kind + "/" + id;
  if (photos.has(key)) URL.revokeObjectURL(photos.get(key));
  if (jpg)
    photos.set(
      key,
      URL.createObjectURL(new Blob([jpg], { type: "image/jpeg" })),
    );
  else photos.delete(key);
}
window.prototypePhoto = (kind, id) => photos.get(kind + "/" + id);
const passwords = new Map(data.people.map((p) => [p.email, "tatame123"]));
const channel = data.channel;
export function request(op, b) {
  const youtube =
    state.channel === channel
      ? { channel: channel.split("/")[4], items, checked: null, failed: false }
      : null;
  if (op === "state")
    return user
      ? viewState(structuredClone(state), user, true, youtube)
      : { demo: true };
  if (op === "login") {
    const email = b.email.trim().toLowerCase();
    check(
      passwords.get(email) === b.password,
      "Escolha um perfil de demonstração.",
    );
    user = state.people.find((p) => p.email === email).id;
    return { ok: true };
  }
  if (op === "logout") {
    user = null;
    return { ok: true };
  }
  check(user, "Entre novamente.");
  if (op === "videos") return { youtube };
  const s = structuredClone(state);
  const me = s.people.find((p) => p.id === user);
  let academyId;
  if (op === "portrait") {
    storePhoto("portrait", user, b.photo ? decodePhoto(b.photo) : null);
    if (b.photo) me.portrait = Date.now();
    else delete me.portrait;
  } else if (op.startsWith("study-")) studyUpdate(s, op, b, user);
  else if (op === "favorite") {
    s.favorites ??= {};
    const ids = new Set(s.favorites[user] || []);
    if (b.saved) ids.add(b.id);
    else ids.delete(b.id);
    s.favorites[user] = [...ids];
  } else {
    check(me.admin, "Apenas professores.");
    if (op === "academy") academyId = updateAcademy(s, b);
    else {
      const account = (email) => {
        check(
          !passwords.has(email.toLowerCase()),
          "Este e-mail já está cadastrado.",
        );
        return Math.max(...s.people.map((p) => p.id)) + 1;
      };
      update(s, op, b, user, { account, storePhoto });
      if (op === "student" && !b.id)
        passwords.set(b.email.toLowerCase(), b.password);
    }
  }
  state = s;
  return { ok: true, academyId };
}
