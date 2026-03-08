# ZagMark Language Specification

**Version:** 0.1.0
**Status:** Draft
**File Extension:** `.zm`
**Encoding:** UTF-8
**Copyright:** 2026 Zaghood LLC. All rights reserved.

---

## Table of Contents

1. [Introduction](#1-introduction)
2. [Document Structure](#2-document-structure)
3. [Frontmatter](#3-frontmatter)
4. [Headings](#4-headings)
5. [Inline Formatting](#5-inline-formatting)
6. [Paragraphs and Line Breaks](#6-paragraphs-and-line-breaks)
7. [Lists](#7-lists)
8. [Tables](#8-tables)
9. [Code Blocks](#9-code-blocks)
10. [Blockquotes](#10-blockquotes)
11. [Thematic Break](#11-thematic-break)
12. [Page Break](#12-page-break)
13. [Block Directives](#13-block-directives)
14. [Inline Class Application](#14-inline-class-application)
15. [Footnotes](#15-footnotes)
16. [Variables](#16-variables)
17. [CSS Mapping Reference](#17-css-mapping-reference)
18. [Appendix A: Grammar Summary](#appendix-a-grammar-summary)
19. [Appendix B: Built-in Theme Classes](#appendix-b-built-in-theme-classes)

---

## 1. Introduction

ZagMark is a lightweight markup language designed for producing professionally formatted documents. It extends a familiar Markdown-like syntax with constructs purpose-built for document layout: page breaks, multi-column layouts, block directives, inline class application, and YAML-driven page configuration.

ZagMark documents are plain-text files with the `.zm` extension encoded in UTF-8. A conforming processor reads a `.zm` file and produces semantic HTML with `zm-`-prefixed CSS classes. That HTML can then be rendered to PDF, displayed in a browser, or consumed by any tool that processes HTML.

### 1.1 Design Goals

- **Familiar syntax.** Writers who know Markdown can start immediately. Standard constructs (headings, bold, italic, links, lists, tables, code blocks, blockquotes) work identically.
- **Document-oriented extensions.** Page breaks, directives, column layouts, contact bars, and per-element class application address needs that Markdown does not.
- **Semantic output.** Every construct maps to well-defined HTML elements and `zm-`-prefixed CSS classes, giving theme authors full control without markup changes.
- **Configurable via frontmatter.** Page size, orientation, margins, headers, footers, and theme selection are all declared in a YAML block at the top of the document.

### 1.2 Notation Conventions

Throughout this specification:

- `MUST`, `MUST NOT`, `SHALL`, `SHOULD`, and `MAY` follow RFC 2119 semantics.
- Literal syntax is shown in `monospaced` font or fenced code blocks.
- HTML output examples show the expected structure; whitespace may vary between implementations.
- The symbol "(star)" after a section title marks a ZagMark-specific extension that has no Markdown equivalent.

---

## 2. Document Structure

A ZagMark document consists of two parts, in order:

1. An **optional** YAML frontmatter block (Section 3)
2. A **body** containing block-level and inline-level elements

```
[frontmatter]
[body]
```

The frontmatter, when present, MUST appear at the very beginning of the file. No content -- including blank lines or whitespace -- may precede it.

The body begins immediately after the closing `---` of the frontmatter, or at the first character of the file if no frontmatter is present.

### 2.1 HTML Output Structure

A conforming processor MUST wrap the full document in a root container:

```html
<article class="zm-document">
  <!-- rendered body content -->
</article>
```

If frontmatter specifies a `theme` value, the theme name is added as an additional class:

```html
<article class="zm-document zm-theme-modern">
  ...
</article>
```

---

## 3. Frontmatter

### 3.1 Syntax

The frontmatter block is delimited by two lines each containing exactly three hyphens (`---`) and nothing else (no trailing whitespace is significant). The content between the delimiters MUST be valid YAML.

```yaml
---
title: Document Title
author: Author Name
date: 2026-03-08
theme: modern
page:
  size: letter
  orientation: portrait
  margins: 1in
header:
  left: "{{author}}"
  center: ""
  right: "{{page}}"
footer:
  center: "Page {{page}} of {{pages}}"
css: ./custom.css
---
```

### 3.2 Supported Properties

#### 3.2.1 Metadata Properties

| Property | Type   | Default        | Description                           |
|----------|--------|----------------|---------------------------------------|
| `title`  | string | `""`           | Document title                        |
| `author` | string | `""`           | Author name                           |
| `date`   | string | `""`           | Document date (any format)            |

These values are available as template variables (see Section 16) and MAY be used by the processor to populate HTML `<meta>` tags.

#### 3.2.2 Theme

| Property | Type   | Default    | Description                                  |
|----------|--------|------------|----------------------------------------------|
| `theme`  | string | `"classic"`| Built-in theme name or path to a CSS file    |

Built-in theme names: `classic`, `modern`, `minimal`. Any other value is treated as a file path to a CSS stylesheet.

#### 3.2.3 Page Configuration

| Property           | Type             | Default      | Description                              |
|--------------------|------------------|--------------|------------------------------------------|
| `page.size`        | string           | `"letter"`   | `letter`, `a4`, `legal`, or custom       |
| `page.orientation` | string           | `"portrait"` | `portrait` or `landscape`                |
| `page.margins`     | string or object | `"1in"`      | Shorthand or `{top, right, bottom, left}`|

**Margin shorthand rules:**

- A single value (e.g., `1in`) applies to all four sides.
- An object with named sides allows independent control:

```yaml
page:
  margins:
    top: 0.75in
    right: 1in
    bottom: 0.75in
    left: 1in
```

#### 3.2.4 Header and Footer

| Property         | Type   | Default | Description                        |
|------------------|--------|---------|------------------------------------|
| `header.left`    | string | `""`    | Left-aligned header content        |
| `header.center`  | string | `""`    | Center-aligned header content      |
| `header.right`   | string | `""`    | Right-aligned header content       |
| `footer.left`    | string | `""`    | Left-aligned footer content        |
| `footer.center`  | string | `""`    | Center-aligned footer content      |
| `footer.right`   | string | `""`    | Right-aligned footer content       |

Header and footer strings support variable interpolation (Section 16). The following built-in variables are always available:

| Variable     | Value                                |
|--------------|--------------------------------------|
| `{{title}}`  | The `title` frontmatter property     |
| `{{author}}` | The `author` frontmatter property    |
| `{{date}}`   | The `date` frontmatter property      |
| `{{page}}`   | Current page number (PDF only)       |
| `{{pages}}`  | Total page count (PDF only)          |

#### 3.2.5 Custom Stylesheet

| Property | Type   | Default | Description                                 |
|----------|--------|---------|---------------------------------------------|
| `css`    | string | `null`  | Path to user stylesheet (relative to `.zm` file) |

When specified, the custom stylesheet is loaded **after** the theme stylesheet, allowing selective overrides.

### 3.3 HTML Output

Frontmatter does not produce visible body HTML. It influences:

- The `class` attribute on the root `<article>` element (theme)
- CSS `@page` rules (page size, orientation, margins)
- Running header/footer content (rendered via CSS `@page` margin regions or processor-specific mechanisms)
- `<link>` or `<style>` elements for custom CSS

---

## 4. Headings

### 4.1 Syntax

Headings use one to six `#` characters followed by a mandatory space, then the heading text. The line MUST begin with the `#` characters (no leading whitespace).

```
# Heading Level 1
## Heading Level 2
### Heading Level 3
#### Heading Level 4
##### Heading Level 5
###### Heading Level 6
```

A line beginning with `#` characters but lacking the required space after them is NOT a heading. For example, `#NotAHeading` is treated as a paragraph.

### 4.2 HTML Output

```html
<h1 class="zm-heading zm-h1">Heading Level 1</h1>
<h2 class="zm-heading zm-h2">Heading Level 2</h2>
<h3 class="zm-heading zm-h3">Heading Level 3</h3>
<h4 class="zm-heading zm-h4">Heading Level 4</h4>
<h5 class="zm-heading zm-h5">Heading Level 5</h5>
<h6 class="zm-heading zm-h6">Heading Level 6</h6>
```

### 4.3 Auto-generated IDs

Processors SHOULD generate an `id` attribute from the heading text by:

1. Converting to lowercase
2. Replacing spaces and non-alphanumeric characters with hyphens
3. Removing leading and trailing hyphens
4. Collapsing consecutive hyphens

Example: `## My Heading!` produces `<h2 id="my-heading" class="zm-heading zm-h2">My Heading!</h2>`

### 4.4 Inline Formatting in Headings

Heading text MAY contain any inline formatting (bold, italic, code, links, inline classes).

---

## 5. Inline Formatting

Inline formatting elements can appear within any block-level element that accepts inline content (headings, paragraphs, list items, table cells, blockquotes, directive bodies).

### 5.1 Bold

**Syntax:** `**text**`

The opening `**` MUST be followed by a non-space character. The closing `**` MUST be preceded by a non-space character.

```
This is **bold text** in a sentence.
```

**HTML Output:**

```html
<p class="zm-p">This is <strong class="zm-bold">bold text</strong> in a sentence.</p>
```

### 5.2 Italic

**Syntax:** `*text*`

The opening `*` MUST be followed by a non-space character. The closing `*` MUST be preceded by a non-space character.

```
This is *italic text* in a sentence.
```

**HTML Output:**

```html
<p class="zm-p">This is <em class="zm-italic">italic text</em> in a sentence.</p>
```

### 5.3 Bold Italic

**Syntax:** `***text***`

Nesting bold and italic markers produces bold italic text.

```
This is ***bold and italic*** text.
```

**HTML Output:**

```html
<p class="zm-p">This is <strong class="zm-bold"><em class="zm-italic">bold and italic</em></strong> text.</p>
```

### 5.4 Strikethrough

**Syntax:** `~~text~~`

```
This is ~~deleted text~~ in a sentence.
```

**HTML Output:**

```html
<p class="zm-p">This is <del class="zm-strikethrough">deleted text</del> in a sentence.</p>
```

### 5.5 Inline Code

**Syntax:** `` `code` ``

The text between backticks is rendered verbatim; no other inline formatting is processed inside inline code spans.

```
Use the `forEach()` method to iterate.
```

**HTML Output:**

```html
<p class="zm-p">Use the <code class="zm-code-inline">forEach()</code> method to iterate.</p>
```

For literal backticks inside code spans, use double backticks as delimiters: ``` `` code with ` backtick `` ```.

### 5.6 Links

**Syntax:** `[link text](url)` or `[link text](url "title")`

```
Visit [ZagMark](https://zagmark.dev) for more information.
Visit [ZagMark](https://zagmark.dev "ZagMark Homepage") for more info.
```

**HTML Output:**

```html
<p class="zm-p">Visit <a class="zm-link" href="https://zagmark.dev">ZagMark</a> for more information.</p>
<p class="zm-p">Visit <a class="zm-link" href="https://zagmark.dev" title="ZagMark Homepage">ZagMark</a> for more info.</p>
```

### 5.7 Images

**Syntax:** `![alt text](src)` or `![alt text](src "title")`

When an image appears inline within a paragraph, it renders as an inline element.

```
Here is an icon ![logo](logo.png "Company Logo") in the text.
```

**HTML Output:**

```html
<p class="zm-p">Here is an icon <img class="zm-img" src="logo.png" alt="logo" title="Company Logo" /> in the text.</p>
```

When an image appears as the sole content of a paragraph, the processor SHOULD render it as a block-level figure:

```html
<figure class="zm-figure">
  <img class="zm-img" src="logo.png" alt="logo" title="Company Logo" />
</figure>
```

---

## 6. Paragraphs and Line Breaks

### 6.1 Paragraphs

Consecutive non-blank lines of text form a paragraph. Paragraphs are separated by one or more blank lines.

```
This is the first paragraph. It can span
multiple lines in the source.

This is the second paragraph.
```

**HTML Output:**

```html
<p class="zm-p">This is the first paragraph. It can span multiple lines in the source.</p>
<p class="zm-p">This is the second paragraph.</p>
```

### 6.2 Hard Line Breaks

A backslash (`\`) at the end of a line produces a hard line break within the current block element.

```
Line one\
Line two\
Line three
```

**HTML Output:**

```html
<p class="zm-p">Line one<br />Line two<br />Line three</p>
```

Two or more trailing spaces at the end of a line also produce a hard line break (for compatibility), but the backslash form is preferred for visibility.

---

## 7. Lists

### 7.1 Unordered Lists

**Syntax:** Lines beginning with `- ` or `* ` (marker followed by a space).

```
- First item
- Second item
- Third item
```

**HTML Output:**

```html
<ul class="zm-list zm-list-unordered">
  <li class="zm-list-item">First item</li>
  <li class="zm-list-item">Second item</li>
  <li class="zm-list-item">Third item</li>
</ul>
```

### 7.2 Ordered Lists

**Syntax:** Lines beginning with a number, a period, and a space (e.g., `1. `).

```
1. First item
2. Second item
3. Third item
```

**HTML Output:**

```html
<ol class="zm-list zm-list-ordered">
  <li class="zm-list-item">First item</li>
  <li class="zm-list-item">Second item</li>
  <li class="zm-list-item">Third item</li>
</ol>
```

The starting number of the first item sets the `start` attribute on the `<ol>` element. Subsequent item numbers are determined by document order, regardless of the numbers written in the source.

### 7.3 Nested Lists

Indent list items by two or more spaces to create nested lists.

```
- Parent item
  - Child item
  - Another child
- Second parent
  1. Ordered child
  2. Another ordered child
```

**HTML Output:**

```html
<ul class="zm-list zm-list-unordered">
  <li class="zm-list-item">Parent item
    <ul class="zm-list zm-list-unordered">
      <li class="zm-list-item">Child item</li>
      <li class="zm-list-item">Another child</li>
    </ul>
  </li>
  <li class="zm-list-item">Second parent
    <ol class="zm-list zm-list-ordered">
      <li class="zm-list-item">Ordered child</li>
      <li class="zm-list-item">Another ordered child</li>
    </ol>
  </li>
</ul>
```

### 7.4 List Item Content

List items MAY contain inline formatting, multiple paragraphs (separated by blank lines with continuation indentation), and nested lists.

---

## 8. Tables

### 8.1 Syntax

Tables use the GFM (GitHub Flavored Markdown) pipe table syntax. A table consists of:

1. A header row
2. A separator row (determines column alignment)
3. One or more data rows

```
| Name       | Role           | Location   |
|:-----------|:--------------:|----------:|
| Alice      | Engineer       | New York   |
| Bob        | Designer       | London     |
```

### 8.2 Column Alignment

The separator row defines alignment using colons:

| Separator Pattern | Alignment |
|-------------------|-----------|
| `:---`            | Left      |
| `:---:`           | Center    |
| `---:`            | Right     |
| `---`             | Left (default) |

### 8.3 HTML Output

```html
<table class="zm-table">
  <thead class="zm-table-head">
    <tr class="zm-table-row">
      <th class="zm-table-cell zm-table-header zm-align-left">Name</th>
      <th class="zm-table-cell zm-table-header zm-align-center">Role</th>
      <th class="zm-table-cell zm-table-header zm-align-right">Location</th>
    </tr>
  </thead>
  <tbody class="zm-table-body">
    <tr class="zm-table-row">
      <td class="zm-table-cell zm-align-left">Alice</td>
      <td class="zm-table-cell zm-align-center">Engineer</td>
      <td class="zm-table-cell zm-align-right">New York</td>
    </tr>
    <tr class="zm-table-row">
      <td class="zm-table-cell zm-align-left">Bob</td>
      <td class="zm-table-cell zm-align-center">Designer</td>
      <td class="zm-table-cell zm-align-right">London</td>
    </tr>
  </tbody>
</table>
```

### 8.4 Inline Formatting in Cells

Table cells MAY contain inline formatting (bold, italic, code, links, inline classes). They MUST NOT contain block-level elements.

### 8.5 Escaping Pipes

Use `\|` to include a literal pipe character inside a table cell.

---

## 9. Code Blocks

### 9.1 Syntax

Code blocks are delimited by lines containing three or more backticks. An optional language identifier may follow the opening backticks.

````
```javascript
function greet(name) {
  return `Hello, ${name}!`;
}
```
````

Content inside the code block is rendered verbatim. No inline formatting or variable interpolation is performed.

### 9.2 HTML Output

```html
<pre class="zm-code-block"><code class="zm-code language-javascript">function greet(name) {
  return `Hello, ${name}!`;
}</code></pre>
```

When no language is specified:

```html
<pre class="zm-code-block"><code class="zm-code">plain text code block</code></pre>
```

### 9.3 Indented Code Blocks

Lines indented by four or more spaces are also treated as code blocks (for compatibility). The fenced backtick form is preferred.

---

## 10. Blockquotes

### 10.1 Syntax

Lines prefixed with `> ` (greater-than followed by a space) form a blockquote.

```
> This is a blockquote.
> It can span multiple lines.
>
> It can also contain multiple paragraphs.
```

### 10.2 HTML Output

```html
<blockquote class="zm-blockquote">
  <p class="zm-p">This is a blockquote. It can span multiple lines.</p>
  <p class="zm-p">It can also contain multiple paragraphs.</p>
</blockquote>
```

### 10.3 Nested Blockquotes

Blockquotes can be nested by using additional `>` prefixes:

```
> Outer quote
>> Nested quote
>>> Deeply nested
```

**HTML Output:**

```html
<blockquote class="zm-blockquote">
  <p class="zm-p">Outer quote</p>
  <blockquote class="zm-blockquote">
    <p class="zm-p">Nested quote</p>
    <blockquote class="zm-blockquote">
      <p class="zm-p">Deeply nested</p>
    </blockquote>
  </blockquote>
</blockquote>
```

### 10.4 Content in Blockquotes

Blockquotes MAY contain any block-level elements: paragraphs, headings, lists, code blocks, tables, and even directives.

---

## 11. Thematic Break

### 11.1 Syntax

A line containing exactly three hyphens (`---`) and nothing else, with blank lines before and after, produces a thematic break.

```
Content above the break.

---

Content below the break.
```

**Disambiguation:** When `---` appears at the very beginning of a file (line 1), it is interpreted as the opening delimiter of a frontmatter block, not as a thematic break. A `---` that appears on its own line within the body of the document, separated by blank lines from surrounding content, is always a thematic break.

### 11.2 HTML Output

```html
<hr class="zm-divider" />
```

---

## 12. Page Break

### 12.1 Syntax

A line containing exactly three equals signs (`===`) and nothing else produces a page break. This is a ZagMark-specific extension with no standard Markdown equivalent.

```
Content on page one.

===

Content on page two.
```

### 12.2 HTML Output

```html
<div class="zm-pagebreak"></div>
```

### 12.3 CSS

The page break class applies the following style:

```css
.zm-pagebreak {
  page-break-after: always;
  break-after: page;
}
```

This element has no visible rendering on screen. It takes effect only when the document is paginated (e.g., PDF output or print).

---

## 13. Block Directives

Block directives are a ZagMark-specific extension providing structured, named blocks for layout and semantic grouping. They are the primary mechanism for layouts and components that go beyond standard Markdown.

### 13.1 General Syntax

```
::: name.class(params)
content
:::
```

- **Opening fence:** A line beginning with `:::`, followed by a space and the directive specification.
- **Directive specification:** `name`, optionally followed by `.classname` and/or `(params)`.
- **Body:** One or more lines of content. The body MAY contain any block-level or inline-level ZagMark elements, including nested directives.
- **Closing fence:** A line containing exactly `:::` and nothing else.

### 13.2 Directive Name

The name identifies the directive type. It MUST consist of lowercase alphanumeric characters and hyphens. Built-in directive names are listed in Section 13.4.

### 13.3 Directive Class

An optional class, separated from the name by a dot (`.`), is added to the HTML element's `class` attribute. Multiple classes may be specified with additional dots: `name.class1.class2`.

### 13.4 Built-in Directives

#### 13.4.1 `section`

Groups content into a semantic section. The optional class is applied directly.

**Syntax:**

```
::: section.summary
## Professional Summary

Experienced software engineer with 10 years in full-stack development.
:::
```

**HTML Output:**

```html
<section class="zm-section summary">
  <h2 class="zm-heading zm-h2" id="professional-summary">Professional Summary</h2>
  <p class="zm-p">Experienced software engineer with 10 years in full-stack development.</p>
</section>
```

#### 13.4.2 `columns`

Creates a multi-column layout. The parameter `n` specifies the number of columns. Column content is separated by `|||` on its own line.

**Syntax:**

```
::: columns(2)
### Left Column

Content for the left column goes here.

|||

### Right Column

Content for the right column goes here.
:::
```

**HTML Output:**

```html
<div class="zm-columns zm-columns-2">
  <div class="zm-column">
    <h3 class="zm-heading zm-h3" id="left-column">Left Column</h3>
    <p class="zm-p">Content for the left column goes here.</p>
  </div>
  <div class="zm-column">
    <h3 class="zm-heading zm-h3" id="right-column">Right Column</h3>
    <p class="zm-p">Content for the right column goes here.</p>
  </div>
</div>
```

**CSS:**

```css
.zm-columns {
  display: grid;
  gap: 1rem;
}
.zm-columns-2 {
  grid-template-columns: repeat(2, 1fr);
}
.zm-columns-3 {
  grid-template-columns: repeat(3, 1fr);
}
```

The column count parameter is required and MUST be a positive integer. Processors SHOULD support values from 2 through 6.

#### 13.4.3 `contact`

Renders a horizontal contact information bar. Items are separated by `|` (pipe) on a single line.

**Syntax:**

```
::: contact
alice@example.com | (555) 123-4567 | New York, NY | [LinkedIn](https://linkedin.com/in/alice)
:::
```

**HTML Output:**

```html
<div class="zm-contact">
  <span class="zm-contact-item">alice@example.com</span>
  <span class="zm-contact-separator"></span>
  <span class="zm-contact-item">(555) 123-4567</span>
  <span class="zm-contact-separator"></span>
  <span class="zm-contact-item">New York, NY</span>
  <span class="zm-contact-separator"></span>
  <span class="zm-contact-item"><a class="zm-link" href="https://linkedin.com/in/alice">LinkedIn</a></span>
</div>
```

**CSS:**

```css
.zm-contact {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}
.zm-contact-separator::before {
  content: "\00b7"; /* middle dot */
}
```

Contact items MAY contain inline formatting (links, bold, etc.).

#### 13.4.4 `note`

Renders a callout or aside block. An optional class can indicate the note type (e.g., `note.warning`, `note.info`, `note.tip`).

**Syntax:**

```
::: note
This is an important note for the reader.
:::

::: note.warning
Proceed with caution when editing production data.
:::
```

**HTML Output:**

```html
<aside class="zm-note">
  <p class="zm-p">This is an important note for the reader.</p>
</aside>

<aside class="zm-note warning">
  <p class="zm-p">Proceed with caution when editing production data.</p>
</aside>
```

#### 13.4.5 `figure`

Wraps an image with a caption. The first image (`![...]()`) found inside the directive is the figure image. Any remaining text content becomes the caption.

**Syntax:**

```
::: figure
![Architecture diagram](arch.png)
The system architecture showing all three tiers.
:::
```

**HTML Output:**

```html
<figure class="zm-figure">
  <img class="zm-img" src="arch.png" alt="Architecture diagram" />
  <figcaption class="zm-figcaption">The system architecture showing all three tiers.</figcaption>
</figure>
```

#### 13.4.6 `center`

Centers all content within the block.

**Syntax:**

```
::: center
# Centered Heading

This paragraph is also centered.
:::
```

**HTML Output:**

```html
<div class="zm-center">
  <h1 class="zm-heading zm-h1" id="centered-heading">Centered Heading</h1>
  <p class="zm-p">This paragraph is also centered.</p>
</div>
```

**CSS:**

```css
.zm-center {
  text-align: center;
}
```

### 13.5 Nested Directives

Directives MAY be nested. The inner directive uses the same `:::` fencing; the processor matches fences by pairing each opening with the nearest subsequent closing.

```
::: section.experience
## Work Experience

::: columns(2)
### Company A

Senior Engineer, 2022-2026

|||

### Company B

Engineer, 2018-2022
:::

:::
```

### 13.6 Custom Classes on Directives

Any directive may have one or more dot-separated classes appended to its name:

```
::: section.highlight.bordered
Content with custom styling.
:::
```

**HTML Output:**

```html
<section class="zm-section highlight bordered">
  <p class="zm-p">Content with custom styling.</p>
</section>
```

---

## 14. Inline Class Application

### 14.1 Syntax

`[text]{.classname}` applies a CSS class to an inline span of text. This is a ZagMark-specific extension.

```
This has a [highlighted word]{.highlight} in it.
```

### 14.2 HTML Output

```html
<p class="zm-p">This has a <span class="highlight">highlighted word</span> in it.</p>
```

### 14.3 Multiple Classes

Multiple classes are separated by dots:

```
[Important]{.bold.red.uppercase}
```

**HTML Output:**

```html
<span class="bold red uppercase">Important</span>
```

### 14.4 Combining with Inline Formatting

Inline classes may wrap or be nested within other inline formatting:

```
**[critical]{.red}** information
```

**HTML Output:**

```html
<p class="zm-p"><strong class="zm-bold"><span class="red">critical</span></strong> information</p>
```

---

## 15. Footnotes

### 15.1 Syntax

Footnotes have two components: a **reference** in the body text and a **definition** elsewhere in the document.

**Reference:** `[^id]` where `id` is an alphanumeric identifier (letters, numbers, hyphens, underscores).

**Definition:** `[^id]: footnote text` placed on its own line. Multi-line definitions use indentation (two spaces) for continuation lines.

```
ZagMark extends Markdown with page-oriented features[^1].

The directive syntax draws inspiration from Pandoc's fenced divs[^pandoc-divs].

[^1]: See the full list of extensions in Section 12 through Section 16.
[^pandoc-divs]: Pandoc uses similar `:::` fencing but with different
  semantics and fewer built-in directive types.
```

### 15.2 HTML Output

At the reference site:

```html
<p class="zm-p">ZagMark extends Markdown with page-oriented features<sup class="zm-footnote-ref"><a href="#fn-1" id="fnref-1">1</a></sup>.</p>
```

At the bottom of the document (or at the location of the definitions, depending on processor configuration):

```html
<section class="zm-footnotes">
  <hr class="zm-divider" />
  <ol class="zm-footnote-list">
    <li class="zm-footnote" id="fn-1">
      <p class="zm-p">See the full list of extensions in Section 12 through Section 16. <a href="#fnref-1" class="zm-footnote-backref">&#8617;</a></p>
    </li>
    <li class="zm-footnote" id="fn-pandoc-divs">
      <p class="zm-p">Pandoc uses similar <code class="zm-code-inline">:::</code> fencing but with different semantics and fewer built-in directive types. <a href="#fnref-pandoc-divs" class="zm-footnote-backref">&#8617;</a></p>
    </li>
  </ol>
</section>
```

### 15.3 Ordering

Footnotes are numbered sequentially based on their order of first reference in the document body. The numbers displayed to the reader follow reference order, not definition order.

### 15.4 Placement

Footnote definitions MAY appear anywhere in the document. A conforming processor MUST collect all definitions and render them in a single footnotes section at the end of the document.

---

## 16. Variables

### 16.1 Syntax

`{{name}}` in the document body is replaced with the value of the corresponding frontmatter property. This is a ZagMark-specific extension.

```yaml
---
title: Quarterly Report
author: Jane Smith
date: 2026-03-08
client: Acme Corp
---
```

```
# {{title}}

Prepared by {{author}} on {{date}} for {{client}}.
```

### 16.2 Dot Notation

Nested frontmatter values are accessed with dot notation:

```yaml
---
page:
  size: letter
company:
  name: Zaghood LLC
  address: 123 Main Street
---
```

```
Page size: {{page.size}}
Company: {{company.name}}
```

### 16.3 Undefined Variables

If a variable reference does not match any frontmatter property, the processor SHOULD leave the `{{name}}` text in the output unchanged and MAY emit a warning.

### 16.4 Escaping

To output a literal `{{` without triggering variable interpolation, use a backslash: `\{{not a variable}}`.

### 16.5 Scope

Variables are resolved from the frontmatter of the current document only. There is no support for external variable sources in this version of the specification.

### 16.6 Code Block Exemption

Variable references inside code blocks (fenced or indented) and inline code spans MUST NOT be interpolated. They are rendered verbatim.

---

## 17. CSS Mapping Reference

Every ZagMark construct maps to semantic HTML with `zm-`-prefixed CSS classes. The following table provides the complete mapping.

### 17.1 Document Structure

| Construct       | HTML Element | CSS Class(es)                 |
|-----------------|--------------|-------------------------------|
| Document root   | `<article>`  | `zm-document`, `zm-theme-*`   |

### 17.2 Block Elements

| Construct        | HTML Element    | CSS Class(es)                                  |
|------------------|-----------------|------------------------------------------------|
| Heading 1        | `<h1>`          | `zm-heading zm-h1`                             |
| Heading 2        | `<h2>`          | `zm-heading zm-h2`                             |
| Heading 3        | `<h3>`          | `zm-heading zm-h3`                             |
| Heading 4        | `<h4>`          | `zm-heading zm-h4`                             |
| Heading 5        | `<h5>`          | `zm-heading zm-h5`                             |
| Heading 6        | `<h6>`          | `zm-heading zm-h6`                             |
| Paragraph        | `<p>`           | `zm-p`                                         |
| Unordered list   | `<ul>`          | `zm-list zm-list-unordered`                    |
| Ordered list     | `<ol>`          | `zm-list zm-list-ordered`                      |
| List item        | `<li>`          | `zm-list-item`                                 |
| Table            | `<table>`       | `zm-table`                                     |
| Table head       | `<thead>`       | `zm-table-head`                                |
| Table body       | `<tbody>`       | `zm-table-body`                                |
| Table row        | `<tr>`          | `zm-table-row`                                 |
| Table header cell| `<th>`          | `zm-table-cell zm-table-header zm-align-*`     |
| Table data cell  | `<td>`          | `zm-table-cell zm-align-*`                     |
| Code block       | `<pre>` + `<code>` | `zm-code-block` (pre), `zm-code language-*` (code) |
| Blockquote       | `<blockquote>`  | `zm-blockquote`                                |
| Thematic break   | `<hr>`          | `zm-divider`                                   |
| Page break       | `<div>`         | `zm-pagebreak`                                 |

### 17.3 Inline Elements

| Construct      | HTML Element | CSS Class(es)       |
|----------------|--------------|---------------------|
| Bold           | `<strong>`   | `zm-bold`           |
| Italic         | `<em>`       | `zm-italic`         |
| Strikethrough  | `<del>`      | `zm-strikethrough`  |
| Inline code    | `<code>`     | `zm-code-inline`    |
| Link           | `<a>`        | `zm-link`           |
| Image          | `<img>`      | `zm-img`            |
| Line break     | `<br>`       | (none)              |
| Inline class   | `<span>`     | (user-defined)      |

### 17.4 Directive Elements

| Directive   | HTML Element     | CSS Class(es)                    |
|-------------|------------------|----------------------------------|
| `section`   | `<section>`      | `zm-section` + user classes      |
| `columns`   | `<div>` (outer)  | `zm-columns zm-columns-N`        |
| (each column)| `<div>`         | `zm-column`                      |
| `contact`   | `<div>` (outer)  | `zm-contact`                     |
| (each item) | `<span>`         | `zm-contact-item`                |
| (separator) | `<span>`         | `zm-contact-separator`           |
| `note`      | `<aside>`        | `zm-note` + user classes         |
| `figure`    | `<figure>`       | `zm-figure` + user classes       |
| (caption)   | `<figcaption>`   | `zm-figcaption`                  |
| `center`    | `<div>`          | `zm-center`                      |

### 17.5 Footnote Elements

| Construct          | HTML Element | CSS Class(es)            |
|--------------------|--------------|--------------------------|
| Footnote reference | `<sup>` + `<a>` | `zm-footnote-ref`    |
| Footnotes section  | `<section>`  | `zm-footnotes`           |
| Footnote list      | `<ol>`       | `zm-footnote-list`       |
| Footnote item      | `<li>`       | `zm-footnote`            |
| Footnote backref   | `<a>`        | `zm-footnote-backref`    |

### 17.6 Alignment Classes

| Class             | Applies To    | Effect              |
|-------------------|---------------|----------------------|
| `zm-align-left`   | Table cells   | `text-align: left`   |
| `zm-align-center` | Table cells   | `text-align: center` |
| `zm-align-right`  | Table cells   | `text-align: right`  |

---

## Appendix A: Grammar Summary

This appendix provides a concise summary of all ZagMark syntax in one place.

### Block-Level Constructs

| Syntax                      | Construct         | Section |
|-----------------------------|-------------------|---------|
| `---` ... `---`             | Frontmatter       | 3       |
| `# ` through `###### `     | Headings          | 4       |
| Blank-line separated text   | Paragraphs        | 6       |
| `- ` or `* `               | Unordered list    | 7       |
| `1. `                      | Ordered list      | 7       |
| `\| ... \| ... \|`         | Table             | 8       |
| ` ``` `                    | Code block        | 9       |
| `> `                       | Blockquote        | 10      |
| `---`                      | Thematic break    | 11      |
| `===`                      | Page break        | 12      |
| `::: name` ... `:::`       | Block directive   | 13      |
| `\|\|\|`                   | Column separator  | 13.4.2  |
| `[^id]: text`              | Footnote def.     | 15      |

### Inline Constructs

| Syntax                   | Construct       | Section |
|--------------------------|-----------------|---------|
| `**text**`               | Bold            | 5.1     |
| `*text*`                 | Italic          | 5.2     |
| `***text***`             | Bold italic     | 5.3     |
| `~~text~~`               | Strikethrough   | 5.4     |
| `` `text` ``             | Inline code     | 5.5     |
| `[text](url)`            | Link            | 5.6     |
| `![alt](src)`            | Image           | 5.7     |
| `\` (end of line)        | Line break      | 6.2     |
| `[text]{.class}`         | Inline class    | 14      |
| `[^id]`                  | Footnote ref.   | 15      |
| `{{name}}`               | Variable        | 16      |

---

## Appendix B: Built-in Theme Classes

ZagMark defines three built-in themes. Each theme is applied as a class on the root `<article>` element.

| Theme     | Class              | Description                                          |
|-----------|--------------------|------------------------------------------------------|
| `classic` | `zm-theme-classic` | Traditional serif typography, conservative spacing    |
| `modern`  | `zm-theme-modern`  | Clean sans-serif typography, generous whitespace      |
| `minimal` | `zm-theme-minimal` | Stripped-down styling, minimal decoration             |

Theme stylesheets define values for all `zm-` prefixed classes. Custom themes may be provided via the `theme` frontmatter property (as a file path) or the `css` property (for supplemental overrides).

---

## Appendix C: Complete Example

The following is a complete ZagMark document demonstrating the major constructs:

````zm
---
title: Project Proposal
author: Jane Smith
date: 2026-03-08
theme: modern
page:
  size: letter
  orientation: portrait
  margins: 1in
header:
  right: "{{title}}"
footer:
  center: "Page {{page}} of {{pages}}"
---

::: center
# {{title}}

Prepared by **{{author}}** | {{date}}
:::

::: contact
jane@example.com | (555) 987-6543 | San Francisco, CA | [GitHub](https://github.com/janesmith)
:::

---

## Executive Summary

This proposal outlines the development of a [new platform]{.highlight}
for document authoring. The project will be completed in **three phases**
over the next *six months*.

## Technical Approach

::: columns(2)
### Phase 1: Core Parser

Build the ZagMark parser with support for all
block and inline constructs[^1].

- Frontmatter parsing
- Block directives
- Inline formatting

|||

### Phase 2: Renderer

Implement HTML + PDF output with full
CSS theming support.

1. HTML renderer
2. PDF via headless browser
3. Theme engine
:::

## Budget

| Category      | Estimate   |
|:--------------|----------:|
| Engineering   | $120,000  |
| Design        | $30,000   |
| Testing       | $20,000   |
| **Total**     | **$170,000** |

::: note.info
All estimates are subject to revision after the discovery phase.
:::

===

## Appendix

::: figure
![Timeline](timeline.png)
Project timeline showing all three phases and key milestones.
:::

> "The best way to predict the future is to invent it."
> -- Alan Kay

[^1]: See the ZagMark specification for the complete list of supported constructs.
````

---

**ZagMark Language Specification v0.1.0**
**Copyright 2026 Zaghood LLC. All rights reserved.**
