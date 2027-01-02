# Changelog

All notable changes to eleventy-plugin-lite-youtube are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html). For this plugin, the numbers mean:

- **Major:** projects that use the plugin may need changes, for example because the HTML of a video is different or an option is removed
- **Minor:** something new that does not require changes, like another option
- **Patch:** only bug fixes

Versions before 0.1.7 are not listed, except for the first one. They only changed the documentation and the package.

## [Unreleased]

## [1.1.0] - 2027-01-02

### Added

- show how many videos are replaced at the end of a build, and every video with its page with the option `verbose`

### Changed

- mention eleventy-plugin-lite-video in the README, for videos from other platforms

## [1.0.2] - 2027-01-01

### Changed

- explain in the README how to add space between a video and its caption
- start the README with an example, and with measurements of how much the plugin saves

## [1.0.1] - 2027-01-01

### Changed

- explain in the README how to style the videos when you use Tailwind CSS or cascade layers

### Fixed

- fill the whole video with the preview image, also when the CSS of the website limits the height of images

## [1.0.0] - 2027-01-01

### Added

- show videos from `/shorts/`, `/live/`, `m.youtube.com` and `youtube-nocookie.com` addresses, too
- replace URLs that are turned into links, for example with `<https://youtu.be/…>` in Markdown
- start the video at the time given in the URL, like `t=90s`
- keep the settings for the player in the URL of an `<iframe>`, like `rel=0`
- use the title of an `<iframe>` as the label for screen readers, and set the word in front of it with the option `playLabel`
- link to the video on YouTube when JavaScript is not available
- load preview images only when they are about to become visible

### Changed

- **Breaking:** require Node.js 20 or later
- **Breaking:** `<lite-youtube>` is a plain element instead of a web component, and the HTML inside of it is different. CSS for `.lty-playbtn` or `.lyt-activated` needs changes
- **Breaking:** replace a URL only when there is no other text in its paragraph. Before, the text after the URL was removed
- put the style and script at the end of the `<head>`, instead of after the end of the page

### Removed

- remove the dependencies to lite-youtube-embed, terser and clean-css. The plugin has no dependencies any more
- do not load the additional YouTube script on Apple and mobile devices. Some of them may need a second tap to start the video

### Fixed

- do not change feeds and other files that are not HTML
- do not remove other iframes in front of a video
- do not add characters to the id of a video, which could prevent it from playing
- leave URLs of channels and playlists as they are, instead of showing a broken video
- leave code, comments and scripts as they are
- find an `<iframe>` with line breaks
- build without an error when Eleventy does not run in the folder that contains `node_modules`
- play videos on websites that do not send a referrer

## [0.1.9] - 2023-12-18

### Changed

- correct the README

## [0.1.8] - 2023-12-18

### Fixed

- keep the `<figure>` and `<figcaption>` around a video, instead of removing their tags

## [0.1.7] - 2023-12-18

### Added

- allow a `<figcaption>` in front of a video

## [0.1.0] - 2023-12-18

### Added

- replace YouTube URLs and iframes with the `<lite-youtube>` web component

[unreleased]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/v1.0.2...v1.1.0
[1.0.2]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/d23a1cd...v1.0.0
[0.1.9]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/513baad...d23a1cd
[0.1.8]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/ed0c2c1...513baad
[0.1.7]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/compare/4bcf7ce...ed0c2c1
[0.1.0]: https://github.com/ulfschneider/eleventy-plugin-lite-youtube/commits/a3d7ea0
