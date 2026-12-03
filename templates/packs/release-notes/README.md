# Release notes

Releases on a timeline, newest first. The timeline is not a built-in view type: this pack brings it as a project plugin, which shows how a pack can add something the tool does not have.

## What it adds

- Kind `release`: `name`, `version`, `date` (YYYY-MM-DD), `summary` and a Highlights section.
- Plugin `plugins/release-timeline/`: the view type `release-timeline` (`release-timeline.tsx`) and the check rule `release-date` (`rules.ts`), which reports a release without a date as the warning `release-date-missing`. The install adds `plugins/release-timeline` to `plugins` in `project.yaml`.
- View `releases` of type `release-timeline`. Its options: `kind` (default `release`), `dateField` (default `date`), `empty` (the text of an empty timeline).
- Three sample releases (only with samples on).

## How to use it

Add one file per release in `entities/release/`. A release without a `date` shows at the top of the timeline as "No date" and `requil check .` warns about it. A click on a release opens its details.

## Review before installing

A plugin is code that runs in the app and in `requil check`. This pack is part of the Requil repository; read the plugin code of any pack from elsewhere before you install it.

## Install

```
requil pack add <project dir> release-notes --samples
```
