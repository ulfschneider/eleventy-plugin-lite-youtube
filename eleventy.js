const PREFIX = "[eleventy-plugin-lite-youtube]";

const DEFAULT_SETTINGS = {
  playLabel: "Play",
  verbose: false,
};

const VIDEO_ID = /^[\w-]{11}$/;
// they look like the id of a video, but belong to playlists and live channels
const NO_VIDEO_IDS = ["videoseries", "live_stream"];

// what the player understands, see https://developers.google.com/youtube/player_parameters
// autoplay is not part of it, because the player always starts with a click
const PLAYER_PARAMS = [
  "cc_lang_pref",
  "cc_load_policy",
  "clip",
  "clipt",
  "color",
  "controls",
  "disablekb",
  "end",
  "fs",
  "hl",
  "iv_load_policy",
  "list",
  "listType",
  "loop",
  "playlist",
  "rel",
  "start",
];

// YouTube gives every iframe this title, which says nothing about the video
const GENERIC_TITLE = "YouTube video player";

// The host has no specificity, to let every style of the website win.
// Everything inside has more, to not get the styles for images and links.
const CSS = `
:where(lite-youtube){display:block;position:relative;width:100%;max-width:720px;aspect-ratio:16/9;overflow:hidden;background:#000}
lite-youtube[videoid]>a,lite-youtube[videoid]>a>img,lite-youtube[videoid]>iframe{display:block;position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0}
lite-youtube[videoid]>a>img{object-fit:cover}
lite-youtube[videoid]>a::after{content:"";position:absolute;inset:0;margin:auto;width:68px;height:48px;background:url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 68 48"><rect width="68" height="48" rx="12" fill="red"/><path d="M45 24 27 14v20" fill="white"/></svg>');filter:grayscale(1);transition:filter .1s}
lite-youtube[videoid]>a:hover::after,lite-youtube[videoid]>a:focus-visible::after{filter:none}
lite-youtube[videoid]>a:focus-visible{outline:3px solid #fff;outline-offset:-6px}
`.trim();

// Replaces the link to YouTube with the player. Clicks that open a new tab stay as they are.
// YouTube refuses to play without a referrer, which the website may have switched off.
const JAVASCRIPT = `
document.addEventListener("click",(event)=>{
const link=event.target.closest?.("lite-youtube>a[data-player]");
if(!link||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
event.preventDefault();
const player=document.createElement("iframe");
player.title=link.getAttribute("aria-label");
player.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
player.allowFullscreen=true;
player.referrerPolicy="strict-origin-when-cross-origin";
player.src=link.dataset.player;
link.replaceWith(player);
player.focus();
});
`.trim();

const ASSETS = `<style>${CSS}</style>\n<script>${JAVASCRIPT}</script>\n`;

// the attributes of a tag, which can have a > inside of quotes
const ATTRIBUTES = `(?:[^>"']|"[^"]*"|'[^']*')*`;
// parts of a page that are not content, or show code
const PROTECTED = `<!--[^]*?-->|<(pre|code|script|style|textarea|template)(?=[\\s>])${ATTRIBUTES}>[^]*?</\\1\\s*>`;
// a URL, or a link that shows its URL
const URL_OR_LINK = (name) =>
  `\\s*(?:<a(?=\\s)(?<${name}Link>${ATTRIBUTES})>\\s*(?<${name}Text>[^\\s<>]+)\\s*</a>|(?<${name}Url>[^\\s<>]+))\\s*`;

// Everything is found in a single pass, to never look at something that is replaced already
const VIDEOS = new RegExp(
  [
    PROTECTED,
    `<iframe(?=\\s)(?<iframe>${ATTRIBUTES})>[^]*?</iframe\\s*>`,
    `<p(?=[\\s>])${ATTRIBUTES}>${URL_OR_LINK("p")}</p\\s*>`,
    `(?<before><figure(?=[\\s>])${ATTRIBUTES}>|</figcaption\\s*>)${URL_OR_LINK("figure")}(?=</figure\\s*>|<figcaption[\\s>])`,
  ].join("|"),
  "gi",
);
const HEAD_END = new RegExp(`${PROTECTED}|(?<headEnd></head\\s*>)`, "gi");

function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * @param {String} attributes The attributes of a tag, as they are in the HTML
 * @param {String} name The name of the attribute
 * @returns {String|undefined} The value, still with HTML entities
 */
function getAttribute(attributes, name) {
  const pattern = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g;
  for (const [, key, ...values] of attributes.matchAll(pattern)) {
    if (key.toLowerCase() === name) {
      return values.find((value) => value !== undefined);
    }
  }
}

/**
 * @param {String} time Like 90, 90s or 1h2m3s
 * @returns {Number} The seconds, 0 if it is not a time
 */
function parseTime(time) {
  const [, h = 0, m = 0, s = 0] =
    time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/) ?? [];
  return h * 3600 + m * 60 + Number(s);
}

/**
 * @param {String} text Something that may be the URL of a YouTube video, with HTML entities
 * @returns {{id: String, params: URLSearchParams}|undefined}
 *   The video with the parameters for the player, or nothing if it is not a video
 */
function parseVideoUrl(text = "") {
  const address = text
    .trim()
    .replace(/&(amp|#38|#x26);/gi, "&")
    .replace(/^(https?:)?\/\//i, "");
  const [, site] =
    address.match(
      /^(?:(?:www|m|music)\.)?(youtube\.com|youtube-nocookie\.com|youtu\.be)\//i,
    ) ?? [];
  if (!site || !URL.canParse(`https://${address}`)) {
    return;
  }
  const { pathname, searchParams } = new URL(`https://${address}`);
  const [first, second] = pathname.split("/").slice(1);

  let id;
  if (site.toLowerCase() === "youtu.be") {
    id = first;
  } else if (first === "watch") {
    id = searchParams.get("v");
  } else if (["embed", "shorts", "live", "v"].includes(first)) {
    id = second;
  }
  if (!VIDEO_ID.test(id ?? "") || NO_VIDEO_IDS.includes(id)) {
    return;
  }

  const params = new URLSearchParams();
  // Only the URL for embedding is made for the player. The others can contain
  // the playlist that was open by chance when the URL was copied.
  if (first === "embed") {
    for (const name of PLAYER_PARAMS) {
      if (searchParams.has(name)) {
        params.set(name, searchParams.get(name));
      }
    }
  }
  const start = parseTime(searchParams.get("start") ?? searchParams.get("t") ?? "");
  if (start) {
    params.set("start", start);
  }
  return { id, params };
}

function renderVideo({ id, params }, title, playLabel) {
  const start = params.get("start");
  const page = `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`;
  const playerParams = new URLSearchParams(params);
  playerParams.set("autoplay", "1");
  playerParams.set("playsinline", "1");
  const player = `https://www.youtube-nocookie.com/embed/${id}?${playerParams}`;

  const label =
    escapeHtml(playLabel) +
    (title && title !== GENERIC_TITLE
      ? `: ${title.replace(/"/g, "&quot;")}`
      : "");
  return (
    `<lite-youtube videoid="${id}">` +
    `<a href="${escapeHtml(page)}" data-player="${escapeHtml(player)}" aria-label="${label}">` +
    `<img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" width="480" height="360" loading="lazy">` +
    `</a></lite-youtube>`
  );
}

function addAssets(html) {
  let added = false;
  const result = html.replace(HEAD_END, (match, ...args) => {
    if (added || !args.at(-1).headEnd) {
      return match;
    }
    added = true;
    return ASSETS + match;
  });
  // </head> is optional in HTML
  return added ? result : `${html}\n${ASSETS}`;
}

function replaceVideos(html, { playLabel, onVideo }) {
  let found = false;
  const result = html.replace(VIDEOS, (match, ...args) => {
    const groups = args.at(-1);
    let url;
    let title;
    if (groups.iframe !== undefined) {
      url = getAttribute(groups.iframe, "src");
      title = getAttribute(groups.iframe, "title")?.trim();
    } else {
      const link = groups.pLink ?? groups.figureLink;
      const text = groups.pText ?? groups.figureText;
      if (link === undefined) {
        url = groups.pUrl ?? groups.figureUrl;
      } else if (parseVideoUrl(text)) {
        // the text can be changed by typographic replacements, the link is not
        url = getAttribute(link, "href");
      }
    }
    const video = parseVideoUrl(url);
    if (!video) {
      return match;
    }
    found = true;
    onVideo(video);
    return (groups.before ?? "") + renderVideo(video, title, playLabel);
  });
  return found ? addAssets(result) : html;
}

/**
 * @param {Object} eleventyConfig The configuration of Eleventy
 * @param {Object} settings
 * @param {Boolean} settings.verbose When true, details are shown
 */
function createLog(eleventyConfig, { verbose }) {
  // the videos of a build, by file and id, because a page
  // can be rendered again for a feed
  const videos = new Set();

  // without colors if the output is not a terminal, or if NO_COLOR is set
  const force = process.env.FORCE_COLOR;
  const hasColors = force
    ? !["0", "false"].includes(force)
    : process.stdout.hasColors?.();
  const print = (message) =>
    console.log(
      hasColors ? `\x1b[1m${PREFIX}\x1b[22m` : PREFIX,
      message,
    );
  const detail = (message) => {
    if (verbose) {
      print(message);
    }
  };

  return {
    detail,

    start() {
      videos.clear();
    },

    add({ id }, inputPath) {
      videos.add(`${inputPath} ${id}`);
      detail(`https://www.youtube.com/watch?v=${id} is replaced in ${inputPath}`);
    },

    summarize() {
      // false with the option --quiet
      const isVerbose = eleventyConfig.logger?.isVerbose ?? true;
      if (videos.size > 0 && isVerbose) {
        const text = `${videos.size} ${videos.size === 1 ? "video" : "videos"} replaced`;
        // green for what is done, like Eleventy
        print(hasColors ? `\x1b[32m${text}\x1b[39m` : text);
      }
    },
  };
}

/**
 * An Eleventy plugin to show YouTube videos as a preview image,
 * and load the player of YouTube only when a visitor clicks on it.
 *
 * @param {Object} eleventyConfig The configuration of Eleventy
 * @param {Object} options The settings of the plugin, optional
 * @param {String} options.playLabel The label of a video for screen readers,
 *   followed by the title of the video if there is one. Default is "Play".
 * @param {Boolean} options.verbose When true, logging is detailed. Default is false.
 */
module.exports = function LiteYoutubePlugin(eleventyConfig, options) {
  const settings = { ...DEFAULT_SETTINGS, ...options };
  const log = createLog(eleventyConfig, settings);
  if (settings.verbose) {
    log.detail(`Settings ${JSON.stringify(settings, null, "  ")}`);
  }

  eleventyConfig.on("eleventy.before", () => log.start());
  eleventyConfig.on("eleventy.after", () => log.summarize());

  eleventyConfig.addTransform("lite-video", function (content) {
    // feeds and other files must not get the style and script, and can´t show a player
    const { outputPath, inputPath } = this.page ?? this;
    if (typeof content !== "string" || !/\.html?$/i.test(outputPath || "")) {
      return content;
    }
    return replaceVideos(content, {
      playLabel: settings.playLabel,
      onVideo: (video) => log.add(video, inputPath),
    });
  });
};
