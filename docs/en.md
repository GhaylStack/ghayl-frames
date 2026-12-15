# Ghayl Frames guide

[العربية](ar.md) · [Open the editor](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en) · [Project](../README.md)

## Start a short video

Open Ghayl-Frames.html in a recent browser. Choose **New project** and select **Tutorial**, or paste these paragraphs and choose **Create scenes**.

~~~text
Choose your photo
Open the folder with your pictures.

Check the details
Zoom in and make sure the labels are clear.

Save your work
Keep the project so you can edit it again.
~~~

A blank line separates scenes. The first line supplies the title. The remainder becomes body text. Long titles split at a word boundary where possible. The initial duration uses a word count estimate. Edit it for your own reading pace.

## Edit and play

- Select a scene in the strip. Edit its text and duration, duplicate it, move it or remove it. The undo history holds up to 32 changes.
- Use **Steps** for one instruction per line and **Code** for a command. **Title** and **Quote** emphasize a short thought.
- Choose the project language for the layout direction. Switching the interface language leaves the content alone. Choose wide for a tutorial, vertical for a short or square for a feed.
- Attach a still PNG, JPEG or WebP to any scene. The whole image fits in the reserved area. An optional soundtrack starts at zero and ends at or before the final frame. Reattach it after loading a project.
- Space plays or pauses. The arrows move by a second. Ctrl or ⌘ with S saves a project, Z undoes a change. Download a copy before leaving the page.

| Output | What you get |
| --- | --- |
| Save JSON | Editable text and embedded images. Keep audio separately |
| Frame PNG | A still at the playhead |
| Subtitles SRT | Scene text with cue times in the original language |
| Export video | A real-time MP4 or WebM recording where supported. Keep the tab visible and choose Save video when ready |
| build | A portable HTML player with an assets folder. Share the whole folder |
| render | 30 fps H.264 MP4 with an optional AAC track |

The editor processes your media in the browser. Opening the hosted page requests the page from GitHub Pages. The downloaded editor works offline. Review images and metadata before sharing the JSON or player assets.

## Command line

Use Node.js 22.19 or later in the folder containing cli.mjs. The five project commands use built-in modules. Supply a new path for every output. Use UTF-8 for the text file.

~~~sh
node cli.mjs init lesson.json --lang en --template tutorial
node cli.mjs check lesson.json
node cli.mjs srt lesson.json lesson.srt
node cli.mjs build lesson.json player
node cli.mjs import brief.txt story.json --lang en
~~~

Open player/index.html for local playback. Keep its assets directory next to it.

### Export MP4

Install Google Chrome and FFmpeg with libx264 on the rendering computer. Install a suitable font for your script. Run the first command once to install the browser driver. Choose either render command depending on whether you have a voice track.

~~~sh
npm install --ignore-scripts
node cli.mjs render lesson.json lesson.mp4
node cli.mjs render lesson.json narrated.mp4 --audio voice.wav
~~~

Set GHAYL_CHROME to an absolute Chromium executable path to override Chrome. Both build and render accept a local MP3, M4A, WAV, OGG, Opus, AAC or FLAC file. Browser audio decoding varies by platform. Try WAV or MP3 if a sound does not play.

## Limits and troubleshooting

Use 1–40 scenes of 1–30 whole seconds each. Project names, titles and body text allow 80, 100 and 380 UTF-16 code units respectively. Projects can occupy up to 16 MiB. Images allow 2 MiB and 16 megapixels each, up to 64 megapixels in total. The browser recorder accepts audio files up to 96 MiB. Large files can exhaust a phone’s memory.

If recording is unavailable, save the project JSON and render on a desktop. Font selection varies across devices. Preview on the rendering machine. See the [file format](format.md) and [English example](../examples/tutorial-en.json) for scripted workflows.
