# Style Guide

## General
- Formatting is ESLint's job. Run `npm run lint:fix`. This guide covers only what lint can't check.
- Follow the style of the code around the file. If this is a new file, follow the style of the code in the
  directory. Where the surrounding code already has a consistent pattern, it takes priority over the rules
  below. That includes style, layout, formatting, comments, testing, both in quality and quantity.
  - If there's a migration of some sort, then you may be asked to change things in review.

## Utilities
- Before hand-rolling a helper, look in `src/common/utils/utils.ts`. It already has `sum`, `range`,
  `intersection`, `hasIntersection`, `oneWayDifference`, `inplaceRemove`, `partition`, `asArray`, `deNull`,
  `toName`, `toID` and `cast`.
- Prefer `async`/`await` to `.then()`.

## Types, Classes
- Prefer `type` to `interface`. Only use `interface` when it will be used with classes. Interfaces always
  start with `I`.
- Use `undefined`, not `null`. If `null` comes from another API, don't let it escape, use `undefined` or
  something else.

## Collections
- Describe array types as `Array<T>`, not `T[]`.
- Prefer readonly container types — `ReadonlyArray<T>`, `ReadonlySet<T>`, `ReadonlyMap<K, V>`, etc.,
  as part of APIs and public methods that escape the file.
- Avoid unnecessary spread operators. Be certain any defensive copy of `[...x]` is necessary.

## Imports
- Use `@/` imports for all new imports. The existing uses of `../` are also fine. Just don't do a wholesale rewrite.
- Avoid inline or dynamic imports.

## Comments

### Comments for Javascript elements
- The first sentence of a comment summarizes the item.
- Comments describe the behavior, not narrate the mechanism. Say what a caller can rely on, not the steps the
  body takes to get there. One test: if rewriting the body a different way would make the comment wrong, the
  comment was describing the mechanism.
- JSDoc notation makes sense when attaching to an exported JavaScript element. But
  if you're not using any sophisticated JSdoc, just use /* */
- Use backticks to describe variables, methods, parameters, etc, e.g. `name`.
  - Not necessary for primitives.
- If there's multiple sentences in a comment, put two newlines after the first sentence.

  - Nouns: Classes, Interfaces, and Types:
    - Comments for structural entities must describe what the object represents using a clear noun phrase.
    - Do not start with verbs like "Handles" or "Manages".
    - Rule: Use a singular noun phrase.
    - Exception: a class or type named for what it does (usually an -er/-or name like `Resolver`, `Placer`,
      `Scorer`) is documented like a function, e.g. "Scores a space for one tiebreaker."
    - Format: Describe the entity's purpose, followed by any critical operational constraints.

  - Verbs: Functions and Methods
    - Comments for functional operations must describe what the action executes using an active, third-person
      singular verb (e.g., "Fetches", "Calculates", "Validates").
    - Rule: Begin with an active verb. Avoid passive phrases like "Is used to...".
    - Can omit the leading word "Returns", but capitalize the first word.
    - Format: State the action, document non-obvious parameters and non-obvious returns.

  - Modifiers/State: Booleans and Properties
    - Comments for class properties or interface fields must define the current state, ownership, or boundary values
      of the variable.
    - Rule: Use short noun or adjective phrases.
    - Format: For booleans, explicitly state what a true value indicates.

  - /** for testing */ is an acceptable and complete comment, and can be a leading comment to the fuller description.

### Comments in code blocks
- Don't repeat what the code says. Summarize it only when the code cannot be
  summarized on sight. That happens when the code is particularly tricky,
  or longer than fits in an editor window.

### Comments in tests
- Don't repeat what `it` or `expect` states.

## Naming
- Types, classes, interfaces are UpperCamelCase.
- Use `maybeDoThis` instead of `doThis` when the method only does the thing _sometimes_.
- Prefer CSS classes in kebab-case. The stylesheets are inconsistent about this, so it's OK to violate this
  if it matches related CSS.

## Files and Filenames
- Classes and Interfaces and related Types should be in a file with a camel case name.
  - The name should match the primary item exported (eg ICard.)
- Creating new files just to export a couple of utility functions is kinda gross
  and should be avoided. There are other options, class of static methods (or a class
  of instance methods that is constructed and maintained through longer lifecycles.)
  But there are other options, do not limit yourself to those. I just don't want
  bags of functions all over the place.

## Tests
- One top-level `describe` per spec file. Nested describes are the exception, not the norm.
- Build games with `testGame`: `const [game, player, player2] = testGame(2, {expansions: {venus: true}});`
- Resolve deferred actions with `runAllActions(game)`, then take the next input with `player.popWaitingFor()`.
- Narrow a player input with `cast(input, SelectSpace)` rather than `as`.
- 100% test coverage is a troublesome pattern. For instance, if something wasn't logged and
  now it is, that is not worth a test, unless the logging change itself has some meaningful
  change.

### Writing tests in a loop
- Iterate over `it`, not over `describe`.
- Start each test case on its own line; never put several cases on one line. A large case may span several lines.
- When a run has several inputs, put the test's outcomes in an `expected` attribute (or similar name, eg 'expect',
  'expectedSteel'.) If there are multiple expected values, make it a dictionary.
- For simpler tests with one or two inputs, `expected` is optional; a descriptive name is fine (eg `{nomadSpace: '09', hazardSpace: '08'}` in `AresSetup`).
- Give each run a distinct `it` title, so a failure points to the case in the array.
  - For example a string describing it (eg `PointsPerTag.spec.ts`),
  - Or simple inputs (eg the client `Milestone.spec.ts`),
  - Or an index (eg `MilestoneAwardSelector.spec.ts`).
  - Otherwise, use `JSON.stringify(run)`.
- Prefer a `CardName` to a card instance when describing a run, and create the card inside the test. It keeps `JSON.stringify` readable and gives each test a fresh card.
- As an example, here's a test in `Spire`.

```
for (const run of [
  {cardName: CardName.TESLARACT, expected: 1}, // 2 tags, not an EVENT
  {cardName: CardName.SF_MEMORIAL, expected: 0}, // 1 tag, not an EVENT
  {cardName: CardName.ISHTAR_EXPEDITION, expected: 1}, // EVENT with 1 tag; EVENT counts as +1
] as const) {
  it('onCardPlayed ' + JSON.stringify(run), () => {
    const playedCard = newCard(run.cardName);
    card.onCardPlayed(player, playedCard);
    expect(card.resourceCount).to.eq(run.expected);
  });
}
```

## Vue
- In Vue templates, pass boolean props explicitly (`:prop="true"`/`:prop="false"`), never the bare
  attribute-presence shorthand.
- `<script setup>` is preferred for new components. The Options API with `defineComponent` is still fine —
  it's what most of the codebase uses — so write that if it's what you're comfortable with.
- `<style scoped>` is a good home for styles that genuinely belong to one component. Be careful not to reach
  for it just to avoid engaging with the shared stylesheets in `src/styles/`.

## Rewriting text people read
- If you rewrite any text that someone will read, it is probably already translated. Changing it likely
  breaks those translations.
- Nothing catches this for you, so be careful.

## Escape hatches
- Do not use the non-null assertion `!`. It is an ESLint error in `src`, and is only allowed in tests.
  Narrowing with an `if` is usually the best answer.
- Do not add `eslint-disable` comments unless you're working toward tighting eslint.
