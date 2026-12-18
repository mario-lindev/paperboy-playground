# paperboy-playground

A tiny newsletter-digest toolkit: it reads a feed of stories, builds a digest, renders it as text or
Markdown, keeps a subscriber list and works out when the next issue is due.

**It is a practice target, and it is imperfect on purpose.** This repository exists so that
[Alibi](https://github.com/mario-lindev/alibi), a night crew of AI agents, has a real repository
with real, small chores to work through: minor SonarQube findings, two dependencies that are a
patch or minor version behind, and a handful of unlabelled issues. Every imperfection that was
planted is listed in [SEEDED.md](SEEDED.md). The code works and its tests pass; it is just untidy.

Pull requests from branches named `alibi/…` are opened by that crew. Each one fixes one finding,
and none is merged until the tests pass and SonarQube's quality gate is green for that commit.

## What is in it

| File | What it does |
| --- | --- |
| `src/feed.js` | Validates and normalises feed entries. |
| `src/digest.js` | Removes duplicates, groups stories by day, picks the top stories. |
| `src/format.js` | Renders a digest as plain text or Markdown. |
| `src/template.js` | Fills `{{placeholders}}` in a letter. |
| `src/subscribers.js` | Adds, removes and filters subscribers. |
| `src/schedule.js` | Works out the next send time around quiet hours. |
| `src/stats.js` | Rolls delivery events up into open and click rates. |
| `src/store.js` | Keeps the subscriber list and send history in a JSON file. |
| `src/cli.js` | Parses the command line. |

## Try it

```bash
npm ci
```

```bash
npm test
```

Node.js 20 or newer. There are 102 tests, and they are the safety net for every automated change:
a pull request that breaks one never gets as far as SonarQube.

## Using it as Alibi's target

In Alibi's `alibi.config.json`:

```json
{
  "target": {
    "repo": "mario-lindev/paperboy-playground",
    "path": "../paperboy-playground",
    "testCommand": ["npm", "test"],
    "installCommand": ["npm", "ci"]
  },
  "sonar": { "organization": "mario-lindev", "projectKey": "mario-lindev_paperboy-playground" }
}
```

The repository has to be imported into SonarQube Cloud first, with pull request analysis on
(Automatic Analysis is enough).

## How this repository was made

The code, the tests and the planted imperfections were written with Claude Code, as a fixture for
the WeMakeDevs Night Shift hackathon (December 2026). From then on its history is whatever the
night crew and its reviewers did to it.

## License

Apache-2.0. See [LICENSE](LICENSE).
