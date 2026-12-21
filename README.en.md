# FRANK MOTION DIRECTOR 4.0

**v4.0.0**　[中文](README.md) · [Skill](frank-motion-director/SKILL.md) · [Example](frank-motion-director/assets/production-plan.json) · [Schema](frank-motion-director/assets/production-plan.schema.json)

Plan a technical explainer, product demo, annotated recording or transparent title. The local workbench turns a script into an editable shot timeline. ChatGPT can draft the same JSON file for Codex to execute locally. The interface and directing notes are in Chinese.

## Directing in 4.0

Start with a concept, plan the visual beats and map the opening five seconds. Quick mode can also request production explicitly. Version 3 plans remain readable. In the skill folder, use `node scripts/director.cjs brief PLAN`, `storage PLAN` or `review PLAN [REPORT]`. Review records are bound to the checked video. Human playback and approval remain separate.

## Low-memory mode

Run `node frank-motion-director/scripts/director.cjs memory` to check available RAM. Render, QA and review commands share a lock and wait below 3 GiB, polling every five seconds. Use 720p for layout and 1080p for review copies. Delivery keeps the planned settings. Sequential encoding may need more temporary disk space. Custom jobs must use the [scheduler](frank-motion-director/references/low-memory.md) explicitly.

## Workflow

1. Choose quick for routine shots, premium for composition review, or experiment to test one variable. Blank lines split a batch into separate compositions.
2. Define the metaphor, focal point, scale, color balance, depth and motion before choosing effects. Review estimated timing and extract key phrases from draft titles.
3. Check sources, usage rights, frame ranges and sound cues. Text informs timing only. No synthesized voice, AI narration, background music or bottom captions. Animation may be silent. Preserve original recording audio.
4. Render simple type, image and recording shots with Remotion. Complex shots require reviewed JSX. Check decoding, timing, audio streams and transparency. People still need to review design, sound, factual accuracy and rights.

This workbench does not guarantee production-quality art direction. No personal preferences, third-party templates, fonts, audio libraries or commercial assets are bundled. Planning and validation work without a local library. Search and previews need local data.

## Install

Use Git, Node.js 20+ and pnpm.
```sh
git clone --depth 1 https://github.com/3163508692-dev/frank-motion-director.git
cd frank-motion-director
pnpm install --ignore-scripts
pnpm test
node install.cjs
```

The installer links the checkout into `~/.agents/skills` using a directory junction on Windows. Keep the checkout in place. Existing installations are protected. Restart Codex and invoke `$frank-motion-director`. Skip the last step for workbench-only use.

```sh
node workbench/server.cjs
```

Open the [local workbench](http://127.0.0.1:38461/), select single or batch, and export the plan and prompt. Local tasks stay under the ignored `private/` folder. Keep it private. Validate the public example in another terminal.

```sh
node frank-motion-director/scripts/director.cjs validate frank-motion-director/assets/production-plan.json
```

## ChatGPT and Codex

In ChatGPT, attach the Skill instructions, example and schema if your client supports attachments. Try this prompt.

> Create a 5-second, 30 fps experiment concept for “One signal splits into three paths and reunites at the receiver.” Follow the example and schema. Preserve the text, avoid invented sources and return only production-plan.json.

Move the plan and any relative assets into a dedicated task folder. There is no automatic sync. In Codex, try this prompt.

> $frank-motion-director Validate production-plan.json in the task folder. Report the shots, missing files and rights issues. Preserve confirmed values. Do not render a concept.

For locked plans, verify the digest with the exported `--expect` argument. For approved production stages use `ready`, `render` and `qa`. See [handoff](frank-motion-director/references/handoff.md) and [production](frank-motion-director/references/production.md).

## Optional rendering

Review [dependency terms](THIRD_PARTY.md). Reuse an existing runtime or install matching Remotion 4 packages. Install Chromium and put FFmpeg and FFprobe on PATH. In `private/config.json`, set `browser` to the browser executable. The default `modules` directory is the checkout's node_modules.

```sh
pnpm add remotion@4 @remotion/bundler@4 @remotion/renderer@4 react@19 react-dom@19
node frank-motion-director/scripts/director.cjs doctor
```

Set `FMD_CONFIG` to use another config file. Paths resolve relative to that file. Optional `cache`, `profile` and `catalog` locate the local index, feedback log and library. SFX require a verified local CC0 registry. Leave cues empty without one. Run only trusted code.

[MIT](LICENSE) · [Changelog](CHANGELOG.md) · [Third-party terms](THIRD_PARTY.md)
