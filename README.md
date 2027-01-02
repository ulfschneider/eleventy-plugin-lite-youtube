# eleventy-plugin-lite-youtube

An [Eleventy](https://www.11ty.dev) plugin that shows YouTube videos as a preview image and loads the player only after a click. A test page with a single video and hardly any other content loads 9 KB instead of 1.3 MB, and is complete after 0.4 instead of 4.5 seconds on a 4G connection. See [how much it saves](#how-much-it-saves).

For videos from Vimeo, Dailymotion and TED as well, there is [eleventy-plugin-lite-video](https://github.com/ulfschneider/eleventy-plugin-lite-video). This plugin is the smaller choice if all your videos are on YouTube: it has no dependencies, and needs no network when your website is built.

## Basic usage

The URL of a video in your Markdown becomes a preview image with a play button. Put the URL on a line of its own, **with an empty line before and after it**:

```markdown
A talk about the web that is worth your time:

https://www.youtube.com/watch?v=UjtcCTH4K10

And the text continues.
```

Without the empty lines, the URL is part of the text around it, and stays as it is.

See the result in the [blog post about the plugin](https://ulfschneider.io/2023-12-18-eleventy-plugin-lite-youtube/).

## How much it saves

The usual `<iframe>` from YouTube loads the complete player for every visitor, even if nobody plays the video. The plugin replaces it with the preview image and a small script, and the player follows only when somebody clicks.

The same page, measured with the `<iframe>` from YouTube and with the plugin:

| | YouTube `<iframe>` | With the plugin |
| --- | --- | --- |
| **1 video:** data | 1,281 KB | 9 KB |
| Requests | 20 | 2 |
| Everything loaded after | 4.5 s | 0.4 s |
| **3 videos:** data | 1,470 KB | 40 KB |
| Requests | 58 | 4 |
| Everything loaded after | 5.1 s | 0.5 s |

That is 97 to 99 % less data, and the page is complete about ten times faster.

The values are the median of five runs in January 2027, with Chrome 159, an empty cache, and a simulated 4G connection (8.1 Mbit/s, 165 ms latency). The page has hardly any other content, so the numbers show the cost of the videos alone. On a real page, text and images are added in both cases.

The player itself does not get smaller. Visitors who play a video still load it, but everybody else does not.

## Install

```sh
npm install eleventy-plugin-lite-youtube
```

The plugin requires Node.js 20 or later.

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

## What is replaced

The plugin looks for videos in the finished HTML pages. Therefore it works with every template language. It replaces:

- a YouTube URL in a paragraph of its own, which is `<p>…</p>` in HTML
- a YouTube URL in a `<figure>`, with or without a `<figcaption>` before or after it
- a YouTube `<iframe>`, like you get it from YouTube with _Share_ and _Embed_

For example, a video with a caption:

```html
<figure>
https://youtu.be/UjtcCTH4K10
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

A start time in the URL is kept, like `https://youtu.be/UjtcCTH4K10?t=90s`.

For other settings, use the URL for embedding with the [parameters of the YouTube player](https://developers.google.com/youtube/player_parameters), for example to show subtitles:

```markdown
https://www.youtube.com/embed/UjtcCTH4K10?cc_load_policy=1
```

## Options

The options are optional. These are the default values:

```js
eleventyConfig.addPlugin(liteYoutube, {
  playLabel: 'Play',
  verbose: false
})
```

- `playLabel`: The label of a video for screen readers. Set it to the language of your website. Default is `Play`.
- `verbose`: A value of `true` will show every video with its page when the website is built. Default is `false`.

At the end of every build, you see how many videos are replaced. A video that is several times on the same page counts once. With the option `--quiet` of Eleventy, nothing is shown.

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

The plugin does not set the space between a video and its caption. If your website has no style for it, the caption is directly below the video. To add space:

```css
figcaption {
  margin-top: 0.5rem;
}
```

For a video in portrait format, like a Short, set `aspect-ratio: 9/16`.

The HTML of a video is:

```html
<lite-youtube videoid="UjtcCTH4K10">
  <a href="https://www.youtube.com/watch?v=UjtcCTH4K10" data-player="…" aria-label="Play">
    <img src="https://i.ytimg.com/vi/UjtcCTH4K10/hqdefault.jpg" alt="" …>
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

## Background

The plugin has no dependencies. The idea and the name of the `<lite-youtube>` element come from [Paul Irish´s lite-youtube-embed](https://github.com/paulirish/lite-youtube-embed), a web component that was used until version 0.1.9. Now `<lite-youtube>` is [a plain element](#why-lite-youtube-is-not-a-web-component).

The [changelog](https://github.com/ulfschneider/eleventy-plugin-lite-youtube/blob/main/CHANGELOG.md) lists what is new in each version.
