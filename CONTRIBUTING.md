# Contributing

We like external contributions! Every internal contributor started as an external contributor.
(Except the founder, of course.)

Our contributors vary in experience, from people new to software to ones with decades of
industry experience. Wherever you fit in that level of experience, your contribution is welcome.

Before taking on a substantial amount of work for your favorite feature, please first discuss the
change you wish to make via issue, email, Discord, or any other method with the repository owners.

Our codebase is growing and changing all the time, and with each change we ask ourselves if it
introduces too much risk, resource consumption or unclear code. All of this is to make sure the
project remains nimble and easy to maintain, enhance and understand. This is why we adhere to
some degree of quality and standards and comprehension, so please do not be surprised if our
first response is to ask for clarification or possibly significant changes. We commit to
respectfully working with you to ensure your change can be accepted, and also, that it be
clear, correct, and well-tested.

## Translations

Note that translating the game to your locale has its own completely different set of problems. See [Translations](https://github.com/terraforming-mars/terraforming-mars/wiki/Translations) on the wiki.

## Unit Tests

We care that our project is correct, and that means testing, and unit tests are our best way of ensuring that future changes don’t break existing behavior.

While some small changes can be made without unit tests, larger, or more fundamental changes will need them. Rather than write an exhaustive list here, be confident that your reviewer will guide you as to what tests you need.

If you both agree that the code doesn't need any tests, don't be surprised if your reviewer asks, "How do you know this is correct?"

## Readability

The code needs to be readable as well as correct. Far too often we have accepted code from a casual or regular contributor, said contributor has disappeared, and nobody today understand what it does. So before sending  PR for review, consider these things: _Is your code structured well? Do comments explain the tricky parts? Do variable names make sense? If you weren’t around to maintain the change, would someone else understand?_

If these things seem difficult, just ask us for help, even if your code is in a partially-completed state.

## If your change is declined

Once in a while the group will decide that it doesn’t make sense to include a particular feature or change. This is why we’d prefer you contact us before spending all that time writing a feature! We commit to giving a clear reason why we are declining a feature. While not ideal, remember that you can fork the repo and host your own copy of the game.

## Technical Considerations

### Technical Compatibility

We endeavor to have this app run on home Windows, Linux, Mac computers, and support modern popular browsers (sorry, IE11) so any changes that might seem browser / platform specific may get extra scrutiny.

### Managing resource consumption

This project is designed to run on single node servers or locally. Any change should consider the impact on the setup required for local users and the performance impact on a single node server. Your change might cause a significant consumption increase in memory, disk or CPU. You may be asked to make changes in response to that.

## Pull Requests

Your pull requests should either consist of:

1. one or more commits addressing the same issue, or
2. several commits, each independently addressing an issue.

It is tempting to write a pull request that addresses two things at once. You might be asked to either split them into two pull requests, or two separate commits in the same pull request.
Only do that second one if you know how to rebase and update each commit separately.

**Important:** don't amend, rebase, or force-push your commits while the review is in progress. Push each change as a new commit instead.
This keeps the review comments attached to their code, and helps the reviewer see what changed.
We'll tidy up the commit history at the end of the review.

### Many Small Pull Requests is Better Than a Big One

If you're writing a complicated pull request that can be broken into smaller ones, you'll be asked to do it. It makes
review and comprehension that much easier. Smaller PRs also reveal issues that might not have been apparent in large PRs,
like missing tests, bad abstractions, or even just bugs.

## AI Policy

Contributions made with AI assistance are acceptable, but under some conditions.

### Review is a human conversation

A human reviews all pull requests, and we expect a human on the other side of the discussion.
**PRs opened by AI Agents will be closed without further discussion.** Ref: [This story](https://www.reddit.com/r/technology/comments/1r39upr/an_ai_agent_just_tried_to_shame_a_software/).

### We expect you to understand what you submit

You are responsible for what you submit. You must be able to explain what it does, why it's structured the way it is,
whether the code matches existing standards, and how it fits into the codebase. Take some time to understand your work.

### Code quality

AI-generated code has recognizable anti-patterns: verbosity, nonexistent APIs, overzealous defensive tests,  We apply
the same standards to all contributions regardless of how they were written. Code that looks like it didn't get a
careful pass before submission will be sent back for revision.

## Style guide
There is now STYLE.md which covers some of the most common code style issues we encounter.

## Questions?

[Post an issue](https://github.com/terraforming-mars/terraforming-mars/issues/new) or [Find us on Discord](https://discord.gg/VR8TbrD)
