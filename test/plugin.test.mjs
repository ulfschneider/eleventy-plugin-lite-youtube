import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripVTControlCharacters } from "node:util";
import vm from "node:vm";
import { Eleventy } from "@11ty/eleventy";
import plugin from "../eleventy.js";

const ID = "E4ATpi6XPcg";
const OTHER_ID = "a-_b--C_d1-";

function transform(content, { outputPath = "_site/index.html", ...options } = {}) {
  let run;
  plugin({ on() {}, addTransform: (_, callback) => (run = callback) }, options);
  return run.call({ page: { outputPath } }, content);
}
// the page without the style and script
const render = (html, options) =>
  transform(html, options).replace(/\n?<style>[^]*<\/script>\n/, "");
const count = (html, text) => html.split(text).length - 1;
const ids = (html) =>
  [...html.matchAll(/<lite-youtube videoid="([^"]*)">/g)].map(([, id]) => id);
const player = (html) =>
  new URL(html.match(/data-player="([^"]*)"/)[1].replaceAll("&amp;", "&"));

test("renders a link with a preview image", () => {
  assert.equal(
    render(`<p>https://youtu.be/${ID}</p>`),
    `<lite-youtube videoid="${ID}">` +
      `<a href="https://www.youtube.com/watch?v=${ID}" data-player="https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&amp;playsinline=1" aria-label="Play">` +
      `<img src="https://i.ytimg.com/vi/${ID}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy">` +
      `</a></lite-youtube>`,
  );
});

test("finds every kind of URL", () => {
  for (const url of [
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?app=desktop&amp;v=${ID}&amp;t=10s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `http://youtube.com/watch?v=${ID}`,
    `//www.youtube.com/embed/${ID}`,
    `www.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/live/${ID}?si=abc`,
  ]) {
    assert.deepEqual(ids(render(`<p>${url}</p>`)), [ID], url);
    assert.deepEqual(
      ids(render(`<iframe src="${url}" title="x"></iframe>`)),
      [ID],
      url,
    );
  }
});

test("leaves everything else as it is", () => {
  const iframe = `<iframe src="https://www.youtube.com/embed/${ID}"></iframe>`;
  for (const html of [
    "<p>https://www.youtube.com/@channel</p>",
    "<p>https://www.youtube.com/playlist?list=PL123</p>",
    "<p>https://www.youtube.com/</p>",
    `<p>https://notyoutube.com/watch?v=${ID}</p>`,
    `<p>https://example.com/?u=youtube.com/embed/${ID}</p>`,
    `<p>https://youtu.be/${ID} is a great video</p>`,
    `<p>See https://youtu.be/${ID}</p>`,
    `<p><a href="https://youtu.be/${ID}">My video</a></p>`,
    `<p><a href="https://youtu.be/${ID}">video</a></p>`,
    `<pre>${iframe}</pre>`,
    `<code><p>https://youtu.be/${ID}</p></code>`,
    `<!-- ${iframe} -->`,
    `<script>const x = '${iframe}'</script>`,
    `<textarea>${iframe}</textarea>`,
    '<iframe src="https://www.youtube.com/embed/videoseries?list=PL123"></iframe>',
    '<iframe src="https://www.youtube.com/embed/live_stream?channel=x"></iframe>',
    `<iframe src="https://example.com" title="src=https://youtu.be/${ID}"></iframe>`,
    `<iframe data-src="https://www.youtube.com/embed/${ID}"></iframe>`,
    "<iframe></iframe>",
    "<p>https://[</p>",
    "",
  ]) {
    assert.equal(transform(html), html);
  }
});

test("replaces links that show their URL", () => {
  const url = `https://youtu.be/${OTHER_ID}`;
  assert.deepEqual(ids(render(`<p><a href="${url}">${url}</a></p>`)), [
    OTHER_ID,
  ]);
});

test("keeps the other iframes of a line", () => {
  const map = '<iframe src="https://maps.example/x"></iframe>';
  const html = render(
    `${map} and <iframe src="https://www.youtube.com/embed/${ID}"></iframe> ${map}`,
  );
  assert.equal(count(html, map), 2);
  assert.deepEqual(ids(html), [ID]);
});

test("replaces iframes with line breaks, single quotes, and > in the title", () => {
  const html = render(
    `<iframe\n  title='"A" > B'\n  src='https://www.youtube.com/embed/${ID}'\n  allowfullscreen>\n</iframe>`,
  );
  assert.deepEqual(ids(html), [ID]);
  assert.match(html, /aria-label="Play: &quot;A&quot; > B"/);
});

test("replaces a URL in a figure, and keeps the caption", () => {
  const url = `https://youtu.be/${ID}`;
  const caption = `<figcaption>On <a href="${url}">YouTube</a></figcaption>`;
  for (const [before, after] of [
    ['<figure class="x">', "</figure>"],
    ["<figure>", `${caption}</figure>`],
    [`<figure>${caption}`, "</figure>"],
  ]) {
    const html = render(`${before}\n${url}\n${after}`);
    assert.deepEqual(ids(html), [ID]);
    assert.ok(html.startsWith(`${before}<lite-youtube `));
    assert.ok(html.endsWith(`</lite-youtube>${after}`));
  }
});

test("keeps the start time", () => {
  for (const [query, start] of [
    ["t=90", "90"],
    ["t=90s", "90"],
    ["t=1h2m3s", "3723"],
    ["t=2m", "120"],
    ["start=5", "5"],
    ["t=soon", null],
  ]) {
    const html = render(`<p>https://youtu.be/${ID}?${query}</p>`);
    assert.equal(player(html).searchParams.get("start"), start, query);
    assert.equal(count(html, `&amp;t=${start}s"`), start ? 1 : 0, query);
  }
});

test("keeps the parameters for the player of an embedding URL only", () => {
  const query = "si=abc&amp;list=PL1&amp;rel=0&amp;autoplay=0&amp;start=5";
  assert.equal(
    player(render(`<p>https://www.youtube.com/embed/${ID}?${query}</p>`)).search,
    "?list=PL1&rel=0&start=5&autoplay=1&playsinline=1",
  );
  assert.equal(
    player(render(`<p>https://youtu.be/${ID}?${query}</p>`)).search,
    "?start=5&autoplay=1&playsinline=1",
  );
});

test("labels a video", () => {
  const iframe = (title) =>
    `<iframe title="${title}" src="https://www.youtube.com/embed/${ID}"></iframe>`;
  const label = (html, options) =>
    render(html, options).match(/aria-label="([^"]*)"/)[1];
  assert.equal(label(iframe("Cats &amp; dogs")), "Play: Cats &amp; dogs");
  assert.equal(label(iframe("YouTube video player")), "Play");
  assert.equal(
    label(iframe("Katzen"), { playLabel: '"Abspielen"' }),
    "&quot;Abspielen&quot;: Katzen",
  );
});

test("adds the style and script once, at the end of the head", () => {
  const video = `<p>https://youtu.be/${ID}</p>`;
  const html = transform(
    `<html><head><!-- </head> --><title>x</title></head><body>${video}${video}</body></html>`,
  );
  assert.equal(count(html, "<style>"), 1);
  assert.equal(count(html, "<script>"), 1);
  assert.match(
    html,
    /<!-- <\/head> --><title>x<\/title><style>[^]*<\/style>\n<script>[^]*<\/script>\n<\/head><body><lite-youtube/,
  );
  assert.match(transform(video), /<\/lite-youtube>\n<style>[^]*<\/script>\n$/);
});

test("only changes HTML files", () => {
  const content = `<p>https://youtu.be/${ID}</p>`;
  for (const outputPath of ["_site/feed.xml", "_site/x.json", false]) {
    assert.equal(transform(content, { outputPath }), content);
  }
  assert.equal(transform(undefined), undefined);
});

test("the script shows the player on a click", () => {
  const script = transform(`<p>https://youtu.be/${ID}</p>`).match(
    /<script>([^]*)<\/script>/,
  )[1];
  let listener;
  const created = { focus() {} };
  vm.runInNewContext(script, {
    document: {
      addEventListener: (_, callback) => (listener = callback),
      createElement: () => created,
    },
  });
  const click = (event) => {
    let replacement;
    let prevented = false;
    const link = {
      dataset: { player: "https://player.example" },
      getAttribute: () => "Play: x",
      replaceWith: (element) => (replacement = element),
    };
    listener({
      target: { closest: () => link },
      preventDefault: () => (prevented = true),
      ...event,
    });
    return { replacement, prevented };
  };

  assert.deepEqual(click({ metaKey: true }), {
    replacement: undefined,
    prevented: false,
  });
  assert.equal(click({ target: { closest: () => null } }).prevented, false);
  assert.deepEqual(click(), { replacement: created, prevented: true });
  assert.equal(created.src, "https://player.example");
  assert.equal(created.title, "Play: x");
  assert.match(created.allow, /autoplay/);
});

test("works with Eleventy, from Markdown to the page", async () => {
  const input = fileURLToPath(new URL("preview", import.meta.url));
  const eleventy = new Eleventy(input, undefined, {
    quietMode: true,
    configPath: path.relative(
      process.cwd(),
      fileURLToPath(new URL("preview/config.mjs", import.meta.url)),
    ),
  });
  const pages = await eleventy.toJSON();
  assert.equal(pages.length, 1);
  const { content } = pages[0];
  assert.deepEqual(ids(content), [ID, ID, "6fNYjod2dho", "6fNYjod2dho"]);
  assert.match(content, /<\/script>\n<\/head>/);
  assert.match(content, /&lt;iframe/);
});

test("loads from any folder, with require and import", () => {
  const file = fileURLToPath(new URL("../eleventy.js", import.meta.url));
  for (const args of [
    ["--eval", `console.log(typeof require(${JSON.stringify(file)}))`],
    [
      "--input-type=module",
      "--eval",
      `import p from ${JSON.stringify(new URL("../eleventy.js", import.meta.url).href)}; console.log(typeof p)`,
    ],
  ]) {
    const output = execFileSync(process.execPath, args, {
      cwd: os.tmpdir(),
      encoding: "utf8",
    });
    assert.equal(output.trim(), "function");
  }
});

test("summarizes a build", (t) => {
  const PREFIX = "[eleventy-plugin-lite-youtube]";
  const messages = [];
  t.mock.method(console, "log", (...texts) =>
    messages.push(stripVTControlCharacters(texts.join(" "))),
  );
  const setup = (options, config) => {
    const handlers = {};
    let run;
    plugin(
      {
        on: (name, handler) => (handlers[name] = handler),
        addTransform: (_, callback) => (run = callback),
        ...config,
      },
      options,
    );
    return (...pages) => {
      messages.length = 0;
      handlers["eleventy.before"]();
      for (const [inputPath, id] of pages) {
        const page = { inputPath, outputPath: "_site/index.html" };
        run.call({ page }, id ? `<p>https://youtu.be/${id}</p>` : "<p>x</p>");
      }
      handlers["eleventy.after"]();
      return messages.join("\n");
    };
  };

  const build = setup();
  assert.equal(build(["a.md"]), "");
  // the page is rendered again for a feed
  assert.equal(build(["a.md", ID], ["a.md", ID]), `${PREFIX} 1 video replaced`);
  assert.equal(build(["a.md", ID], ["b.md", ID]), `${PREFIX} 2 videos replaced`);
  assert.equal(setup({}, { logger: { isVerbose: false } })(["a.md", ID]), "");
  assert.equal(
    setup({ verbose: true })(["a.md", ID]),
    `${PREFIX} https://www.youtube.com/watch?v=${ID} is replaced in a.md\n${PREFIX} 1 video replaced`,
  );
});

test("has no dependencies", () => {
  const pkg = JSON.parse(
    fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  );
  assert.equal(pkg.dependencies, undefined);
});
