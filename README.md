# Backmatter

Backmatter is Frontmatter at the bottom of the file.

Frontmatter can be longer than the text of the document. The reader then has to scroll past the metadata to reach the text. With Backmatter, the text comes first and the metadata at the end.

```markdown
Sometimes you don't know the metadata until the document's been written.

So write the document first.

---
title: "Any YAML you like"  
tags: ["notes", "markdown"]  

---
```

It's compatible with Frontmatter. You can use both in the same file, and a Backmatter parser merges them.

---

## Specification

Backmatter is Frontmatter at the bottom of the file.

- The last line is `---`. Above it is a block of YAML, and above that is another `---`.
- The block can be any YAML.
- A parser reads both blocks and merges their root keys. If a key is in both, Frontmatter wins.

---

## When to use Frontmatter

Sometimes the metadata is needed first, to know how to handle the text, or because the file is being streamed in. Keep it at the top for that.

## Viewers that don't know Backmatter yet

That's most of them, including GitHub. They show the block as Markdown text. You can keep it readable:

- Put two spaces at the end of each line, so the lines don't run together. This works for YAML that's one level deep.
- Leave an empty line before the last `---`, so the line above it doesn't turn into a heading.

It's still valid YAML.

## Examples

- [all-front.md](references/examples/all-front.md) has one sentence of text under a long block of Frontmatter. This is the problem.
- [book.md](references/examples/book.md) has the title and author at the top, and the index and glossary at the bottom, like a printed book.
- [linear.md](references/examples/linear.md) is a note with the title at the end, for the times the title is better revealed after the content.

## Parsers

- **JavaScript:** the npm package `@hatchetlabs/backmatter`.
- **Hugo:** a template, [backmatter.html](references/hugo/backmatter.html). Copy it into your partials folder and call `partial "backmatter.html" $text`. It needs Hugo extended 0.146 or later.
- **Obsidian:** a plugin, coming soon. It shows Backmatter as properties that you can edit.

To use the JavaScript package:

```sh
npm install @hatchetlabs/backmatter
```

```js
const backmatter = require('@hatchetlabs/backmatter');

backmatter('Hello.\n\n---\ntitle: A note\n---\n');
// { data: { title: 'A note' }, content: 'Hello.\n\n', backmatter: true }
```

---
name: Backmatter  
description: Read the text before the metadata.  

---
