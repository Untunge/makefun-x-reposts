// makefun-x-reposts-02 entry: validate POSTS.json and copy it to the output dir.
// Node 22+, standard library only, no network. The house reads the posts on X
// itself; this program only checks the list's shape and hands it to the grader.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const PLAY_CODE_RE = /^makefun-[a-z]+-[a-z]+-[a-z]+$/;

const POST_URL_RE =
  /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i\/web\/status\/|[A-Za-z0-9_]+\/status\/)(\d+)(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`ERROR: ${message}`);
  process.exit(1);
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const postsPath = resolve(botDir, "POSTS.json");

  if (!existsSync(postsPath)) {
    fail(`POSTS.json not found at ${postsPath}`);
  }

  let raw: string;
  try {
    raw = readFileSync(postsPath, "utf8");
  } catch (error) {
    fail(`POSTS.json cannot be read: ${(error as Error).message}`);
  }
  if (Buffer.byteLength(raw, "utf8") > 16384) {
    fail(`POSTS.json is over the 16384-byte cap: ${Buffer.byteLength(raw, "utf8")} bytes`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    fail(`POSTS.json does not parse: ${(error as Error).message}`);
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail('POSTS.json must be a JSON object of the form {"posts": [...]}');
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail('POSTS.json must hold a "posts" list');
  }

  console.log(`POSTS.json: ${posts.length} post(s) listed`);

  if (posts.length === 0) {
    console.log(
      "SKELETON: no post URLs yet — fill POSTS.json with the real post addresses before submitting.",
    );
    process.exit(1);
  }
  if (posts.length > 15) {
    fail(`too many posts: ${posts.length} listed, at most 15 allowed`);
  }

  const seen = new Set<string>();
  posts.forEach((item, index) => {
    if (typeof item !== "string") {
      fail(`posts[${index}] is not a string`);
    }
    const match = POST_URL_RE.exec(item.trim());
    if (!match) {
      fail(`posts[${index}] is not an X post URL: ${item}`);
    }
    const id = match[1];
    if (seen.has(id)) {
      fail(`posts[${index}] repeats post id ${id}`);
    }
    seen.add(id);
    console.log(`  ${index + 1}. ${item.trim()} (id ${id})`);
  });

  const playCode = process.env.MAKEFUN_PLAY_CODE;
  if (playCode !== undefined) {
    if (!PLAY_CODE_RE.test(playCode.trim())) {
      fail(`MAKEFUN_PLAY_CODE is not a play code (makefun-word-word-word): ${playCode}`);
    }
    console.log("Play code format OK (the house checks it on the posts themselves).");
  } else {
    console.log("No MAKEFUN_PLAY_CODE given — the house checks the play code on each post on X.");
  }

  mkdirSync(outDir, { recursive: true });
  copyFileSync(postsPath, join(outDir, "POSTS.json"));
  console.log(`Copied POSTS.json to ${join(outDir, "POSTS.json")}`);
  console.log(`OK: ${posts.length} post(s), all valid X post URLs.`);
}

main();
