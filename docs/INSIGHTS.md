# Insights: how a piece goes live

The weekly pieces live in `src/content/insights/`, one markdown file each. The file name is the address:
`we-build-ai-first-companies.md` is served at `/insights/we-build-ai-first-companies/`.

## The front matter

```yaml
title: We build AI-first companies. Here is what that means.   # 10 to 90 characters
description: One or two sentences for search results and link previews.   # 60 to 160 characters
date: 2026-12-10            # publication date
author: Daniel Guasco       # the byline
pillar: Thesis              # Thesis, Build log, Operator's ledger or Build list
draft: true                 # remove this line to publish
linkedin: https://www.linkedin.com/pulse/...   # optional, once it is posted there
```

The build refuses a file that breaks these rules.

## While a piece is a draft

`draft: true` keeps it off the site entirely: no page, no listing, no sitemap entry, nothing in `llms.txt`.
`npm run dev` shows drafts, for previewing at http://localhost:4321/insights/.

## Publishing a piece

1. Fill every `⚠ VERIFY` marker and any `[...]` placeholder. A test fails if a published piece still has one.
2. Any figure or company claim in the text must already be in `src/data/*.ts` with its source (CLAUDE.md).
3. Remove `draft: true`, open a pull request, and let CI go green.
4. Dan merges and deploys the tag, as for any change.
5. After posting it on LinkedIn, add the `linkedin:` address in a small follow-up pull request.

The first published piece also brings Insights into the menu and adds `sitemap-insights.xml` to the
sitemap index. Until then `/insights/` says nothing is published and asks search engines not to index it.
