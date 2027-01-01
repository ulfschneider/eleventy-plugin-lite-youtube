---
layout: layout.njk
---

# Preview

## URL in a paragraph

https://www.youtube.com/watch?v=E4ATpi6XPcg

## URL with a start time, here 90 seconds

<https://youtu.be/E4ATpi6XPcg?t=1m30s>

## Figure

<figure>
https://youtu.be/6fNYjod2dho
<figcaption>Inside Fairlight Cycles: Frame Preparation</figcaption>
</figure>

## iframe

<figure>
<iframe width="560" height="315" src="https://www.youtube.com/embed/6fNYjod2dho?si=abc" title="Frame Preparation" frameborder="0" allowfullscreen></iframe>
</figure>

## Not replaced

A link in a text like https://youtu.be/E4ATpi6XPcg stays a text, and code stays code:

```html
<iframe src="https://www.youtube.com/embed/E4ATpi6XPcg"></iframe>
```
