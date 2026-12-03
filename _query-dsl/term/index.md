---
layout: default
title: Term-level queries
has_children: true
has_toc: false
nav_order: 40
redirect_from:
  - /opensearch/query-dsl/term/
  - /query-dsl/term/
---

# Term-level queries

Term-level queries match the exact values stored in a field. OpenSearch does not analyze the search term in a term-level query, which makes these queries suited for structured data such as IDs, product codes, prices, dates, and tags.

Use term-level queries on `keyword`, numeric, date, and other structured fields. To search analyzed `text` fields, use a [full-text query]({{site.url}}{{site.baseurl}}/query-dsl/full-text/index/). A `text` field stores the tokens produced by its analyzer, so a term-level query for the original text often returns no results. For more information, see [Term-level and full-text queries compared]({{site.url}}{{site.baseurl}}/query-dsl/term-vs-full-text/).

If a `keyword` field has a [normalizer]({{site.url}}{{site.baseurl}}/analyzers/normalizers/), OpenSearch applies the normalizer to the search term before matching. For example, if the field uses a `lowercase` normalizer, a `term` query for `DARK BLUE` matches the indexed value `Dark Blue`.
{: .note}

Most term-level queries assign the same relevance score to every matching document, so the order of the results does not reflect how closely each document matches.

## Term-level query types

The following table lists all term-level query types.

Query type | Description
:--- | :---
[`term`]({{site.url}}{{site.baseurl}}/query-dsl/term/term/) | Searches for documents containing an exact term in a specific field.
[`terms`]({{site.url}}{{site.baseurl}}/query-dsl/term/terms/) | Searches for documents containing one or more terms in a specific field.
[`terms_set`]({{site.url}}{{site.baseurl}}/query-dsl/term/terms-set/) | Searches for documents that match a minimum number of terms in a specific field.
[`ids`]({{site.url}}{{site.baseurl}}/query-dsl/term/ids/) | Searches for documents by document ID.
[`range`]({{site.url}}{{site.baseurl}}/query-dsl/term/range/) | Searches for documents with field values in a specific range.
[`prefix`]({{site.url}}{{site.baseurl}}/query-dsl/term/prefix/) | Searches for documents containing terms that begin with a specific prefix.
[`exists`]({{site.url}}{{site.baseurl}}/query-dsl/term/exists/) | Searches for documents with any indexed value in a specific field.
[`fuzzy`]({{site.url}}{{site.baseurl}}/query-dsl/term/fuzzy/) | Searches for documents containing terms that are similar to the search term within the maximum allowed [Damerau–Levenshtein distance](https://en.wikipedia.org/wiki/Damerau%E2%80%93Levenshtein_distance). The Damerau–Levenshtein distance measures the number of one-character changes needed to change one term to another term.
[`wildcard`]({{site.url}}{{site.baseurl}}/query-dsl/term/wildcard/) | Searches for documents containing terms that match a wildcard pattern.
[`regexp`]({{site.url}}{{site.baseurl}}/query-dsl/term/regexp/) | Searches for documents containing terms that match a regular expression.
