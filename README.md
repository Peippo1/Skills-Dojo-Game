# Skills Dojo

A retro training game about working well with AI. Climb the mountain, beat six bad habits and earn your black belt.

![Four phone screens: the mountain map, a bout with The Hoarder, a missed question with its explanation, and the results page](docs/screens.png)

## Who it's for

| Path | For | Questions |
| --- | --- | --- |
| **Everyday** | Anyone who uses AI at work. No jargon and no code. | 24 |
| **Builder** | People who build with Claude, or are revising for Anthropic's courses. | 30 |

Both paths cover the same six halls: clear asking, right context, tools and connections, Skills, handing over work, and trust and checking.

## How it plays

1. **Pick a hall** and face its bad habit, such as Mumble or The Hoarder.
2. **Answer short work scenarios.** You pick the best option, spot the bad line, put steps in order or sort things into groups.
3. **Say whether you're sure.** A sure hit scores more.
4. **Miss, and you lose a heart.** You see why, with a link to the source, and that question comes back later in the bout.
5. **Clear all six halls** to unlock the black belt test: 10 questions, most of them new, with 8 needed to pass.

## What the results mean

The results page uses each person's **first** answer to every question, so replaying a hall doesn't inflate the score. It then sorts them into:

- **Sure but wrong.** These are blind spots, and the most important group, because the person wouldn't have thought to check.
- **Still to learn.** Wrong, but they suspected it.
- **Trust yourself more.** Right, but unsure.

**This is a training aid, not a formal assessment.** The questions haven't been trialled with real learners or checked for difficulty, so don't use the scores to judge anyone. It isn't official Anthropic exam practice either.

Progress is saved only in the player's own browser. Nothing is sent anywhere, and there's no leaderboard or manager view.

## Run it

There's nothing to build, no API and no running cost.

```sh
npm start    # then open http://localhost:8000
```

It needs Python 3. Any static web server pointed at `site/` works too. Opening `index.html` directly won't, because browsers block JavaScript modules on `file://` pages.

## Change the questions

Everything that's taught lives in `site/questions.js`, and the notes at the top explain the format. Run `npm test` afterwards. It checks that:

- every question has an answer, an explanation and a source
- every wrong option explains why it's wrong
- the right answer isn't usually the longest one
- the Everyday path contains none of a list of technical terms
- each hall has enough questions, with one held back for the test

**Keep it current.** The answers were checked against the sources below on 31 December 2026. Some of this advice changes with new models, so re-check it every few months and whenever a new model comes out. The question about tuning prompts for newer models is the most likely to date.

## Tests

```sh
npm install
npm test        # rules and question checks
npm run play    # a bot plays both paths in Chrome and takes screenshots
```

Set `CHROME=/path/to/chrome` if Chrome isn't at `/usr/bin/google-chrome`.

## Files

| File | What it does |
| --- | --- |
| `site/questions.js` | Halls, questions, explanations and sources |
| `site/rules.js` | Marking, bouts, belts, the test and the report. Pure functions. |
| `site/main.js` | Screens, saving and drawing |
| `site/art.js` | All the pictures, drawn in code |
| `site/sound.js` | All the sound, made in code |

## Sources

- [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
- [Writing effective tools for agents](https://www.anthropic.com/research/writing-tools-for-agents)
- [MCP architecture overview](https://modelcontextprotocol.io/docs/learn/architecture)
- [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices)
- [Skills explained](https://claude.com/resources/articles/skills-explained)
- [AI Fluency overview](https://www.anthropic.com/ai-fluency/overview)
- [Reduce hallucinations](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations)
- [Define success criteria and build evaluations](https://platform.claude.com/docs/en/test-and-evaluate/define-success)
- [Mitigate jailbreaks and prompt injections](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks)

Scenarios and explanations are original, and written from those pages. Pip and the drawing tools come from Tiny London.
