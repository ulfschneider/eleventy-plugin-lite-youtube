# eleventy-plugin-lite-youtube

An [Eleventy](https://www.11ty.dev) plugin to embed YouTube videos without slowing down your pages. Put the URL of a video on a line of its own, and the plugin shows a preview image with a play button. The YouTube player is loaded only when a visitor clicks on it.

A usual YouTube embed loads [more than 1 MB](https://www.zachleat.com/web/youtube-embeds/) for every video, even if nobody plays it. With this plugin, it is a preview image for every video, and about 2 KB of CSS and JavaScript for the page.

The plugin has no dependencies. The idea and the name of the `<lite-youtube>` element come from [Paul Irish´s lite-youtube-embed](https://github.com/paulirish/lite-youtube-embed), a web component that was used until version 0.1.9. Now `<lite-youtube>` is [a plain element](#why-lite-youtube-is-not-a-web-component).

See the [changelog](https://github.com/ulfschneider/eleventy-plugin-lite-youtube/blob/main/CHANGELOG.md) for what is new in each version.

## How much it saves

The same page with the `<iframe>` from YouTube, and with the plugin:

| | YouTube `<iframe>` | With the plugin |
| --- | --- | --- |
| **1 video:** data | 1,281 KB | 9 KB |
| Requests | 20 | 2 |
| Everything loaded after | 4.5 s | 0.4 s |
| **3 videos:** data | 1,470 KB | 40 KB |
| Requests | 58 | 4 |
| Everything loaded after | 5.1 s | 0.5 s |

That is 97 to 99 % less data, and the page is complete about ten times faster.

Measured in January 2027 with Chrome 159, an empty cache, and a simulated 4G connection (8.1 Mbit/s, 165 ms latency). The values are the median of five runs. The page has almost no other content, therefore the numbers show the cost of the videos. Your numbers depend on the videos, the connection, and the rest of the page.

The player is not smaller, it is only loaded later. A visitor who plays a video still loads it, but only for that video.

## Install

```sh
npm install eleventy-plugin-lite-youtube
```

The plugin requires Node.js 20 or later.

## Use

Add the plugin to your Eleventy configuration file:

```js
import liteYoutube from 'eleventy-plugin-lite-youtube'

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(liteYoutube)
}
```

or, with CommonJS:

```js
const liteYoutube = require('eleventy-plugin-lite-youtube')

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(liteYoutube)
}
```

Then write the URL of a video in your Markdown, with a blank line before and after it:

```markdown
This is my favorite video:

https://www.youtube.com/watch?v=E4ATpi6XPcg

And the text continues.
```

## What is replaced

The plugin looks for videos in the finished HTML pages. Therefore it works with every template language. It replaces:

- a YouTube URL in a paragraph of its own, which is `<p>…</p>` in HTML
- a YouTube URL in a `<figure>`, with or without a `<figcaption>` before or after it
- a YouTube `<iframe>`, like you get it from YouTube with _Share_ and _Embed_

For example, a video with a caption:

```html
<figure>
https://youtu.be/E4ATpi6XPcg
<figcaption>The caption of the video</figcaption>
</figure>
```

All usual addresses of a video work, like `youtube.com/watch?v=…`, `youtu.be/…`, `youtube.com/shorts/…`, `youtube.com/live/…` and `youtube.com/embed/…`. The URL can also be a link, if the text of the link is the URL.

These stay as they are:

- URLs with other text in the same paragraph, and links with their own text
- URLs of channels and playlists
- code, comments and scripts
- files that are not HTML, like feeds

If a URL is not replaced, write it as `<https://youtu.be/…>`. Some Markdown settings change characters in plain text, for example two hyphens into a dash.

## Start time and player settings

A start time in the URL is kept, like `https://youtu.be/E4ATpi6XPcg?t=90s`.

For other settings, use the URL for embedding with the [parameters of the YouTube player](https://developers.google.com/youtube/player_parameters), for example to show subtitles:

```markdown
https://www.youtube.com/embed/E4ATpi6XPcg?cc_load_policy=1
```

## Options

The options are optional. These are the default values:

```js
eleventyConfig.addPlugin(liteYoutube, {
  playLabel: 'Play'
})
```

- `playLabel`: The label of a video for screen readers. Set it to the language of your website. Default is `Play`.

## Accessibility

If a page has more than one video, give each of them a title, to tell them apart with a screen reader. Use an `<iframe>` with a `title` for this. With the title `How to change an inner tube`, the label of the video is `Play: How to change an inner tube`. The title `YouTube video player`, which YouTube adds to every `<iframe>`, is ignored.

Videos can be played with the keyboard. Without JavaScript, the preview image is a link to the video on YouTube.

## Style the videos

A video is as wide as the text around it, but not wider than 720 pixels. Change it with CSS:

```css
lite-youtube {
  max-width: 100%;
  border-radius: 0.5rem;
}
```

If you use Tailwind CSS or cascade layers, write this rule outside of `@layer`. Otherwise the styles of the plugin win.

For a video in portrait format, like a Short, set `aspect-ratio: 9/16`.

The HTML of a video is:

```html
<lite-youtube videoid="E4ATpi6XPcg">
  <a href="https://www.youtube.com/watch?v=E4ATpi6XPcg" data-player="…" aria-label="Play">
    <img src="https://i.ytimg.com/vi/E4ATpi6XPcg/hqdefault.jpg" alt="" …>
  </a>
</lite-youtube>
```

After a click, an `<iframe>` with the player takes the place of the link.

### Why `<lite-youtube>` is not a web component

`<lite-youtube>` looks like a web component, but it is only a name. The browser treats it like a `<span>`, and the CSS of the plugin makes it a block. A web component would create its content in the browser. Here, the content is already in the page when Eleventy has built it, and a small script for the whole page waits for the click.

The element is not a `<div>` for two reasons:

- CSS for `lite-youtube` from earlier versions still works.
- A `<div>` is not allowed in a paragraph. The browser would split the paragraph when a video is inside of it.

Names with a hyphen are reserved for custom elements, and can be used without registering a web component.

## Good to know

- **Privacy:** The preview images are loaded from a YouTube server when the page is shown. The player comes from `youtube-nocookie.com`, and only after a click.
- **Phones and Safari:** Some browsers do not allow a video to start by itself. Visitors then have to tap a second time, on the play button of YouTube.
- **Opening a page as a file:** YouTube does not play videos in pages that are opened from the disk. Use `npx @11ty/eleventy --serve`.
- **Content Security Policy:** The style and script are part of the page. If your website has a Content Security Policy, it has to allow them, and `img-src https://i.ytimg.com data:` and `frame-src https://www.youtube-nocookie.com`.

## Upgrade from version 0.1

1. Install the new version:

   ```sh
   npm install eleventy-plugin-lite-youtube@latest
   ```

2. If you have CSS for `.lty-playbtn` or `.lyt-activated`, change it. These classes do not exist any more. The play button is `lite-youtube > a::after`.
3. Check paragraphs that have a YouTube URL followed by other text. They are not replaced any more. Put the URL in its own paragraph.
