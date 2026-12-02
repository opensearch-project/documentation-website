---
layout: default
title: Full-text queries
has_children: true
has_toc: false
nav_order: 30
redirect_from:
  - /opensearch/query-dsl/full-text/
  - /opensearch/query-dsl/full-text/index/
  - /query-dsl/query-dsl/full-text/
  - /query-dsl/full-text/
---

# Full-text queries

Full-text queries search [`text`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/) fields, such as titles, descriptions, and message bodies. Before searching, a full-text query [analyzes]({{site.url}}{{site.baseurl}}/analyzers/) the query string using the search analyzer of the field being queried. The analyzer splits the string into terms and normalizes them in the same way as the field's text was normalized at index time. For example, the default `standard` analyzer converts terms to lowercase, so a query for `Wind` matches a document that contains `wind`. Other analyzers can also remove stopwords or reduce words to their root form.

To search for exact values, such as IDs, keywords, or numbers, use [term-level queries]({{site.url}}{{site.baseurl}}/query-dsl/term/index/). For a comparison of the two query types, see [Term-level and full-text queries compared]({{site.url}}{{site.baseurl}}/query-dsl/term-vs-full-text/).

## Example

Index the following two documents into a `movies` index:

```json
PUT movies/_doc/1
{
  "title": "The Wind Rises"
}
```
{% include copy-curl.html %}

```json
PUT movies/_doc/2
{
  "title": "Gone with the Wind"
}
```
{% include copy-curl.html %}

The `standard` analyzer indexes the title `The Wind Rises` as the lowercase terms `the`, `wind`, and `rises`. The following `match` query analyzes the query string `wind rises` in the same way and searches for documents containing either term:

```json
GET movies/_search
{
  "query": {
    "match": {
      "title": "wind rises"
    }
  }
}
```
{% include copy-curl.html %}

Both documents contain the term `wind`, so both are returned. Document 1 contains both terms and receives a higher relevance score:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 1,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 0.4226401,
    "hits": [
      {
        "_index": "movies",
        "_id": "1",
        "_score": 0.4226401,
        "_source": {
          "title": "The Wind Rises"
        }
      },
      {
        "_index": "movies",
        "_id": "2",
        "_score": 0.0782976,
        "_source": {
          "title": "Gone with the Wind"
        }
      }
    ]
  }
}
```
</details>

A [`term`]({{site.url}}{{site.baseurl}}/query-dsl/term/term/) query for `Wind` returns no results for the same index because term-level queries do not analyze the query string, and the index contains only the lowercase term `wind`.

## Full-text query types

Most full-text queries accept optional parameters that change how terms are matched and scored. Start with a basic query, check the results against representative documents, and then add parameters one at a time.

The following table lists all full-text query types.

Query type | Description
:--- | :---
[`match`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match/) | The standard query for full-text search on a single field. Matches documents that contain any of the analyzed terms, or all of them if you set the `operator` parameter to `and`. Supports fuzzy matching.
[`match_phrase`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-phrase/) | Matches documents that contain the analyzed terms in the specified order. The `slop` parameter sets how far apart the terms can be.
[`match_phrase_prefix`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-phrase-prefix/) | Similar to the `match_phrase` query but treats the last term as a prefix.
[`match_bool_prefix`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-bool-prefix/) | Creates a [Boolean query]({{site.url}}{{site.baseurl}}/query-dsl/compound/bool/) that matches the terms in any position, treating the last term as a prefix.
[`multi_match`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/multi-match/) | Runs a `match`, `match_phrase`, `match_phrase_prefix`, or `match_bool_prefix` query on multiple fields and combines the per-field scores.
[`combined_fields`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/combined-fields/) | Searches multiple text fields as if they were a single field and scores the results using BM25F.
[`simple_query_string`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/simple-query-string/) | Parses a query string that uses a simple operator syntax. Discards invalid parts of the query string without returning an error.
[`query_string`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/query-string/) | Parses a query string that uses a strict syntax for Boolean conditions, wildcards, and searches across multiple fields.
[`intervals`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/intervals/) | Matches documents based on the order and proximity of matching terms, using rules that you can combine.
