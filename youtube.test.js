import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { youtubeSync, defaultChannel, channelId } from "./youtube-server.js";
test("Sincroniza apenas o canal escolhido, sem repetir os vídeos e preservando o histórico", async () => {
  const db = new DatabaseSync(":memory:");
  const id = channelId(defaultChannel);
  let channel = defaultChannel;
  const item = (video, title, owner = id) =>
    `<entry><yt:channelId>${owner}</yt:channelId><yt:videoId>${video}</yt:videoId><title>${title}</title><published>2026-12-14T01:01:00+00:00</published></entry>`;
  let xml =
    item("abcdefghijk", "A &amp; B") + item("wrongfeed01", "Outro", "wrong");
  const feed = youtubeSync(
    db,
    () => channel,
    async () => "<feed>" + xml + "</feed>",
  );
  await feed.sync();
  await feed.sync();
  assert.deepEqual(
    feed.status().items.map((v) => v.title),
    ["A & B"],
  );
  xml = item("abcdefghijk", "Novo título") + item("12345678901", "B");
  await feed.sync();
  assert.deepEqual(
    feed.status().items.map((v) => v.title),
    ["B", "Novo título"],
  );
  xml = item("12345678901", "B");
  await feed.sync();
  assert.equal(feed.status().items.length, 2);
  xml = "<broken>";
  await feed.sync();
  assert.equal(feed.status().failed, true);
  assert.equal(feed.status().items.length, 2);
  channel = "";
  assert.equal(feed.status(), null);
  db.close();
});
