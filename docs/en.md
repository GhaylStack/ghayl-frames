# Ghayl Frames guide

[العربية](ar.md) · [Open the editor](https://ghaylstack.github.io/frames/Ghayl-Frames.html?lang=en) · [Project](../README.md)

## Recover a project in 1.2

[Search the guide](https://ghaylstack.github.io/frames/docs/en/) or open docs/en/index.html in the ZIP offline. Return to the same browser profile and address. Choose Resume last draft after an interruption. After two successful saves, use Open previous as a copy in Drafts. This preserves the latest draft. Conflicting tabs create separate copies. Deleting a draft removes both revisions and their audio. Edits made after the last confirmed save can be lost.

Identical images share one decoded bitmap. Offscreen previews render on demand. Undo keeps up to 32 changes within an additional 16 megapixels of historical images, so large image replacements can shorten history.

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
- Attach a still PNG, JPEG or WebP to any scene. The whole image fits in the reserved area. An optional soundtrack starts at zero and ends at or before the final frame. Use the volume slider to set the level for preview and export.
- Space plays or pauses. The arrows move by a frame or by a second with Shift. Ctrl or ⌘ with S saves a project, Z undoes a change. Download a copy before leaving the page.

### Split a scene and preview a transition

1. In Launch, choose scene two and **Preview transition**. Change **Entrance** from Wipe to Dissolve. Each uses the first half second of the scene.
2. Seek to six seconds. Select the scissors to split the scene into two and three seconds. Edit the copied text and image separately. The soundtrack stays in place.
3. Drag a thumbnail onto another or use the order arrows on a phone. Undo reverses the move. Splitting rounds to the nearest frame and requires one frame on each side and fewer than 40 scenes.

### Keep a copy

**Drafts** stores edits and audio automatically in this browser when storage is available. Open a draft to keep updating it. Editing an imported file starts a new draft. Use the library to disable autosave or delete a draft. Clearing browser data or leaving private browsing can remove drafts. Download your project first and delete private drafts on shared devices.

**Save project** includes narration in MP3, M4A, WAV, OGG, Opus, AAC or FLAC file up to 96 MiB. Keep other audio separately. Use **Open** in 1.3 or later to read .ghayl files. The CLI accepts these in place of JSON. The --audio option overrides embedded audio for that output.

| Output | What you get |
| --- | --- |
| Save project | A .ghayl file with supported audio or JSON without it |
| JSON | Editable text and embedded images. Keep audio separately |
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
npm ci --ignore-scripts
node cli.mjs render lesson.json lesson.mp4
node cli.mjs render lesson.json narrated.mp4 --audio voice.wav
~~~

Set GHAYL_CHROME to an absolute Chromium executable path to override Chrome. Both build and render accept a local MP3, M4A, WAV, OGG, Opus, AAC or FLAC file. Browser audio decoding varies by platform. Try WAV or MP3 if a sound does not play.

## Limits and troubleshooting

Use 1–40 scenes of 1–900 frames at 30 fps each. Project names, titles and body text allow 80, 100 and 380 UTF-16 code units respectively. Projects can occupy up to 16 MiB. Images allow 2 MiB and 16 megapixels each, up to 64 megapixels in total. The browser recorder accepts audio files up to 96 MiB. Large files can exhaust a phone’s memory.

If recording is unavailable, save the project JSON and render on a desktop. Font selection varies across devices. Preview on the rendering machine. See the [file format](format.md) and [English example](../examples/tutorial-en.json) for scripted workflows.

Up to 24 additional tracks share 256 MiB. Use 1.3 or later for multi-track projects. Video and audio decoding require compatible codecs. UHD recording depends on the browser and device. A 20-minute timeline is the editing limit.
