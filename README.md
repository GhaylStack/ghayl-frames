<p align="center"><a href="https://ghaylstack.github.io/frames/?lang=en"><img src="branding/cover.svg" width="100%" alt="Ghayl Frames · Turn your script into a video in Arabic or English"></a></p>

<p align="center"><a href="README.ar.md">العربية</a> · <a href="https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en"><strong>Open the editor</strong></a> · <a href="https://github.com/GhaylStack/GhaylStack.github.io/releases/download/frames-v1.0.0/Ghayl-Frames-1.0.0.zip">Download ZIP</a> · <a href="docs/en.md">User guide</a> · <a href="https://github.com/GhaylStack/GhaylStack.github.io/releases/tag/frames-v1.0.0">Release 1.0.0</a></p>

Write a short script, give each scene a duration, add your own pictures and narration, and export a video. Open **Ghayl-Frames.html** from the extracted ZIP to edit offline. The editor needs no account or installation.

| Try a template | Editable project | Format |
| --- | --- | --- |
| [Introduce a product](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en&template=launch) | [English](examples/launch-en.json) · [العربية](examples/launch-ar.json) | 16∶9 · 13 s |
| [Teach a Git command](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en&template=tutorial) | [English](examples/tutorial-en.json) · [العربية](examples/tutorial-ar.json) | 16∶9 · 18 s |
| [Tell a story from Oman](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en&template=story) | [English](examples/story-en.json) · [العربية](examples/story-ar.json) | 9∶16 · 13 s |

[Watch the Arabic example](https://github.com/GhaylStack/GhaylStack.github.io/releases/download/frames-v1.0.0/Ghayl-Frames-AR.mp4) · [Checksums](https://github.com/GhaylStack/GhaylStack.github.io/releases/download/frames-v1.0.0/SHA256SUMS.txt)

## Choose an output

Save JSON to keep editing. It includes images. Reattach audio after reopening. Export a still PNG or captions in SRT. Record MP4 or WebM in a supported browser while the tab stays visible. For a fixed 30 fps MP4 use the local renderer.

## Local automation

Use Node.js 22.19+ in the extracted project directory. These commands require no package installation.

~~~sh
node cli.mjs init lesson.json --lang en --template tutorial
node cli.mjs check lesson.json
node cli.mjs build lesson.json player
node cli.mjs srt lesson.json lesson.srt
~~~

Open player/index.html. For MP4 install Chrome and FFmpeg, then run these commands.

~~~sh
npm install --ignore-scripts
node cli.mjs render lesson.json lesson.mp4
~~~

[Project format](docs/format.md) · [Coding agent guide](agent/ghayl-frames/SKILL.md) · [Browser and export tests](test/) · [Release notes](RELEASE.md)
