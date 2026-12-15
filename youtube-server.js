import { SaxesParser } from "saxes";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

export const defaultChannel =
  "https://www.youtube.com/channel/UCDyT4cYKZPsA1FLXaxI64aA/videos";
const interval = 15 * 60 * 1000;
const run = promisify(execFile);
export function channelId(url) {
  if (!url) return null;
  const u = new URL(url);
  if (
    u.protocol !== "https:" ||
    !["www.youtube.com", "youtube.com", "m.youtube.com"].includes(u.hostname)
  )
    return null;
  return u.pathname.match(/^\/channel\/(UC[\w-]{22})(?:\/|$)/)?.[1] || null;
}
async function download(id) {
  const url = "https://www.youtube.com/feeds/videos.xml?channel_id=" + id;
  const { stdout } = await run(
    "curl",
    [
      "-q",
      "--fail",
      "--silent",
      "--show-error",
      "--max-time",
      "20",
      "--proto",
      "=https",
      url,
    ],
    { timeout: 23000, maxBuffer: 2_000_000 },
  );
  return stdout;
}
export function parseFeed(xml, id) {
  const parser = new SaxesParser();
  const stack = [],
    items = [];
  let entry = null,
    feed = false;
  parser.on("doctype", () => {
    throw Error("DTD inválido");
  });
  parser.on("opentag", (tag) => {
    stack.push(tag.name);
    if (stack.length === 1) feed = tag.name === "feed";
    if (stack.length === 2 && tag.name === "entry") entry = {};
  });
  function text(part) {
    if (
      entry &&
      stack.length === 3 &&
      ["yt:videoId", "yt:channelId", "title", "published"].includes(stack[2])
    )
      entry[stack[2]] = (entry[stack[2]] || "") + part;
  }
  parser.on("text", text);
  parser.on("cdata", text);
  parser.on("closetag", () => {
    if (entry && stack.length === 2) {
      const video = entry["yt:videoId"],
        date = Date.parse(entry.published),
        title = entry.title?.trim();
      if (
        entry["yt:channelId"] === id &&
        /^[\w-]{11}$/.test(video) &&
        Number.isFinite(date) &&
        title
      )
        items.push({
          id: video,
          title,
          published: new Date(date).toISOString(),
        });
      entry = null;
    }
    stack.pop();
  });
  parser.write(xml).close();
  if (!feed || !items.length) throw Error("Feed vazio ou inválido");
  return items;
}
export function youtubeSync(db, getChannel, fetchFeed = download) {
  db.exec(`CREATE TABLE IF NOT EXISTS youtube_videos(channel TEXT,video TEXT,title TEXT,published TEXT,PRIMARY KEY(channel,video));
 CREATE TABLE IF NOT EXISTS youtube_checks(channel TEXT PRIMARY KEY,checked TEXT);`);
  const insert = db.prepare(
    "INSERT OR REPLACE INTO youtube_videos VALUES(?,?,?,?)",
  );
  const record = db.prepare(
    "INSERT OR REPLACE INTO youtube_checks VALUES(?,?)",
  );
  const failures = new Set(),
    running = new Map();
  function status() {
    const id = channelId(getChannel());
    if (!id) return null;
    return {
      channel: id,
      checked:
        db.prepare("SELECT checked FROM youtube_checks WHERE channel=?").get(id)
          ?.checked || null,
      failed: failures.has(id),
      items: db
        .prepare(
          "SELECT video AS id,title,published FROM youtube_videos WHERE channel=? ORDER BY published DESC,video",
        )
        .all(id),
    };
  }
  function sync() {
    const id = channelId(getChannel());
    if (!id) return;
    if (running.has(id)) return running.get(id);
    const task = Promise.resolve()
      .then(() => fetchFeed(id))
      .then((xml) => {
        const videos = parseFeed(xml, id);
        if (channelId(getChannel()) !== id) return;
        db.exec("BEGIN IMMEDIATE");
        try {
          for (const video of videos)
            insert.run(id, video.id, video.title, video.published);
          record.run(id, new Date().toISOString());
          db.exec("COMMIT");
        } catch (e) {
          db.exec("ROLLBACK");
          throw e;
        }
        failures.delete(id);
        console.log("YouTube • " + videos.length + " publicações verificadas");
      })
      .catch((e) => {
        failures.add(id);
        console.warn("YouTube indisponível:", e.message);
      })
      .finally(() => running.delete(id));
    running.set(id, task);
    return task;
  }
  function start() {
    sync();
    setInterval(sync, interval).unref();
  }
  return { start, sync, status };
}
