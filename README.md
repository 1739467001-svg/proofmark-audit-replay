# Proofmark · Audit Replay

**[Try the wrong-line example](https://1739467001-svg.github.io/proofmark-audit-replay/#replay)** · [Start a review](https://1739467001-svg.github.io/proofmark-audit-replay/) · [Demo](demo/Proofmark-demo.mp4) · [English subtitles](demo/Proofmark.en.srt)

Junye Chen · GenHacks 2026 · AI, Agentic Systems, Cybersecurity, and Dev Tools

A buyer asks for a pilot agreement on line one. Security review is still pending on line four. Would you send the contract based on a brief that cites the wrong line?

## A 30-second experiment

1. **Alter a citation** points the line-four quote at line one. Read both sentences side by side.
2. **Clean sample** reconstructs the original decision. A human can override the model.
3. **Rewrite a note** changes the note and regenerates its fields. Internal replay passes. Comparing against a separate copy catches the changed line and the new recommendation.
4. **Download check** saves field names, row numbers and counts without aliases or quotes.

![A rewritten note passes internal replay, but differs from the source](demo/02-rewrite.png)

## Check an audit offline

Run from the project directory with current Node.js. No packages are required.

```sh
node check.cjs examples/clean.json examples/notes.txt
node check.cjs examples/wrong-line.json examples/notes.txt
node check.cjs examples/rewritten.json
node check.cjs examples/rewritten.json examples/notes.txt
```

Expected exit codes in order are 0, 1, 0 and 1. A malformed input returns 2. Without notes, the report explicitly marks external comparison as unchecked. Use **Open files** in the web inspector for the same checks. Input is limited to 40 accounts, 24,000 characters in notes and 2 MB of audit JSON.

The reference is a plain text file in the same order as the original input. Line numbers include blank lines. The engine trims surrounding whitespace and normalizes account spacing. Reordering or editing notes can trigger a mismatch. The program cannot prove who wrote either file or detect matching changes to both files. It checks the presence of a reviewer's explanation, not its quality.

## What changed for GenHacks

The [Signal Lab sibling](https://github.com/1739467001-svg/proofmark-signal-lab) uses the same foundation and shared helper functions. This edition adds independent source comparison, a line-by-line citation trace, changes in proposed actions, replay of the actual completed brief, an exportable check report, terminal support and repeatable fixtures.

## Origin

Based on the author’s [original Proofmark](https://github.com/1739467001-svg/proofmark/tree/0c2964f2b5284d6614b7e9317a05b39ab41e755e) built December 19, 2026 in Beijing. The note intake, model and human review workflow are shared with sibling editions. This version adds **Audit Replay**. The linked baseline predates this feature.

## Run it in one minute

Download and unzip the project, then open `index.html` with a current browser. No build, API key, server, payment or account is required. It works with the network off. If local files are restricted, serve the project directory with `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000.

1. Click **Analyze notes** to group the six synthetic notes into four accounts. You can also clear the sample and paste short English quotes, one per line. Use aliases and the format shown below.
2. Northline requests a contract on line 1. On line 4 security is pending. Inspect **Original notes & model details**. Click the second quote, choose **Hold for now** instead of the suggested question, and write the reason in your own words. Save.
3. Review each remaining account. One possible outcome is a pilot at Cedar Works, a hold at Fable Labs and a question for Goodwell. These are choices for the reviewer.
4. Download the Markdown brief or the more sensitive audit JSON. Change an earlier decision to check that the export locks again until you save. Clear your work with **New review** or reload the page.

```text
Orchard | Please send the pilot agreement on Monday.
Rainhill | I love the design.
Orchard | We cannot start until procurement approves.
```

![Local workflow, ending in mandatory review and file downloads](architecture.svg)

## How the workflow works

`engine.js` learns an in-memory multinomial Naive Bayes classifier from 120 labeled, invented phrases, 24 per class. Features are unique lowercased English words and adjacent word pairs after a small stop list, with additive smoothing of 0.35 and equal priors. The full training set and transformation are in source. There are no hidden weights or external dependencies.

One pass per distinct span predicts commitment, blocker, pain, praise or question. A top-two log score gap at or below 0.55 or no known features yields an uncertain model decision. The policy layer checks negation, conditions, questions and concrete action verbs. A guard can replace the top class or abstain. Both the raw prediction and the post-policy label are inspectable. The log gap is not a probability.

The account policy prioritizes conflicting evidence, then blockers, then actions, then pain and questions. Weak signals get a hold suggestion. A founder picks the decisive quote, chooses a next step independently and writes a reason. Export validates all three for every account. A hold is a reversible choice. The app has no email, CRM or messaging integration.

## AI disclosure

| Stage | Tool and role | Access and usage |
|---|---|---|
| Review at runtime | Original Proofmark multinomial Naive Bayes model and deterministic JavaScript policy, running in the local browser | Free. Model parameters are fully reproducible from the included data. Zero remote calls, zero billable tokens and no paid inference. The sample classifies eight spans. |
| Development | OpenAI Codex (GPT-6) helped design and write the app, synthetic training and test cases, documentation, tests and recording scripts | AI-assisted development through the developer’s Codex session. No Codex access or credits required to run this app. |
| Demo narration | Kokoro-82M v1.0, open weights by hexgrad, local ONNX quantization through kokoro-js, voice af_heart | 17 offline narration segments. No customer data or runtime connection. |

Playwright and Chrome captured the local workflow. FFmpeg assembled the demonstration with captions and a pointer overlay. Its pacing is edited for clarity. DM Sans, Newsreader and IBM Plex Mono are self-hosted Latin font subsets from Fontsource under the included SIL Open Font Licenses. The UI, illustration, synthetic sample and model were created for this project.

## Responsible use

Use only short, permissioned, de-identified English customer quotes. Do not paste confidential recordings or interviewer dialogue. The app sends no notes, loads no remote models or analytics, and writes no browser storage. A hosting provider can see normal page requests. Browser extensions, device access and downloaded files remain outside the app’s control. The audit file contains all supplied text. Protect it accordingly.

This model is a reading aid. It can miss implied decisions, slang, accents represented in transcripts and domain-specific language. Labels reflect synthetic examples written with AI assistance. It has no independent evidence that anyone will pay. A short phrase can invert the meaning of a sentence. Account aliases can collide. Keep distinct accounts separate, inspect the original words and edit or reject bad suggestions. Use this for internal planning only. The human gate enforces a recorded explanation, not its quality.

## Reproduce

Run `node test.js && node feature.test.js && node replay.test.js` with a current Node.js release. See [EVALUATION.md](EVALUATION.md) for a checkable cost model, observed failure cases and a timing protocol. No tool installation is needed to use the app.
