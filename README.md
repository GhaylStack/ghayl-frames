<p align="center"><a href="https://ghaylstack.github.io/frames/?lang=en"><img src="branding/cover.svg" width="100%" alt="Ghayl Frames · Turn your script into a video in Arabic or English"></a></p>

<p align="center"><a href="README.ar.md">العربية</a> · <a href="https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en"><strong>Open the editor</strong></a> · <a href="https://github.com/GhaylStack/ghayl-frames/releases/download/v1.3.0/Ghayl-Frames-1.3.0.zip">Download ZIP</a> · <a href="https://ghaylstack.github.io/frames/docs/en/">User guide</a> · <a href="https://github.com/GhaylStack/ghayl-frames/releases/tag/v1.3.0">Release 1.3.0</a></p>

Write a short script, give each scene a duration, add your own pictures and narration, and export a video. Open **Ghayl-Frames.html** from the extracted ZIP to edit offline. The editor needs no account or installation.

## Explore Ghayl Frames 1.3

Trim and layer video, mix voice, music and effects, step by frame, customize transitions and animate type or video with keyframes. Import, edit and burn SRT, save reusable templates and select 1080p or UHD with three quality settings.

After an interruption, resume your last draft or open its previous save as a separate copy. For offline search open **docs/en/index.html** from the ZIP.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="branding/editor-en-dark.png">
  <img src="branding/editor-en-light.png" width="100%" alt="Ghayl Frames editor with scene thumbnails">
</picture>

[Light mode](branding/editor-en-light.png) · [Dark mode](branding/editor-en-dark.png)

Choose the second scene in Launch and preview the wipe. Seek to six seconds and click the scissors. The scene splits in two and the film stays 13 seconds long.

| Try a template | Editable project | Format |
| --- | --- | --- |
| [Introduce a product](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en&template=launch) | [English](examples/launch-en.json) · [العربية](examples/launch-ar.json) | 16∶9 · 13 s |
| [Teach a Git command](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en&template=tutorial) | [English](examples/tutorial-en.json) · [العربية](examples/tutorial-ar.json) | 16∶9 · 18 s |
| [Tell a story from Oman](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en&template=story) | [English](examples/story-en.json) · [العربية](examples/story-ar.json) | 9∶16 · 13 s |

[Watch the Arabic example](https://github.com/GhaylStack/ghayl-frames/releases/download/v1.3.0/Ghayl-Frames-AR.mp4) · [Checksums](https://github.com/GhaylStack/ghayl-frames/releases/download/v1.3.0/SHA256SUMS.txt)

## Choose an output

Choose **Save project** for a .ghayl file with narration or a JSON file for silent projects. Use **Drafts** to resume on this browser. Download a copy before clearing site data. Export a still PNG or captions in SRT. Record MP4 or WebM in a supported browser while the tab stays visible. For a fixed 30 fps MP4 use the local renderer.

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

[MIT license](LICENSE) · [Changes](CHANGELOG.md) · [Support](SUPPORT.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)
