---
name: ghayl-frames
description: Turn an Arabic or English brief into a local Ghayl Frames project, a review player, subtitles, and optionally an MP4.
---

# Ghayl Frames

Work from the folder containing cli.mjs. If this guide has been installed elsewhere, use the user's Ghayl Frames checkout. Use a fresh output folder for each revision.

1. Read docs/format.md and one matching example from examples/. Identify the intended audience, language and aspect ratio from the request. For technical tutorials, verify each command against the user's actual project. Use supplied media with permission.
2. Split the narration into scenes. Lead with the result, keep the title short and leave time to read it. Use steps with one line per step, code for commands, and quote only for a verified quotation or an original closing thought. Do not invent evidence or endorsements.
3. For a text script use node cli.mjs import brief.txt project.json --lang ar or --lang en. For full control write version 1 JSON following the example. Put visible copy in the chosen language and leave code in its original direction. Attach only local images that fit the project limits. Do not insert URLs or executable content.
4. Run node cli.mjs check project.json and inspect the reported size, scene count and total seconds. Fix any issues, then run node cli.mjs build project.json review and node cli.mjs srt project.json captions.srt. Append --audio path/to/narration.wav to build when supplied. Open review/index.html locally and inspect scene boundaries when browser access is available.
5. If video is requested, use node cli.mjs render project.json output.mp4 with the same optional audio. Verify the result with ffprobe. Report language, dimensions, timing and audio. When export tools are unavailable return the editable project and review folder, and say what could not be checked.

Starting with 1.1, check, srt, build and render also accept .ghayl files. These carry the original soundtrack. Use --audio only to replace it deliberately. Use the optional volume and transition fields described in docs/format.md.

Keep original inputs unchanged. Do not upload or publish a video without the user's request.
