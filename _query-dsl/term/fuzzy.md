---
layout: default
title: Fuzzy
parent: Term-level queries
nav_order: 80
---

# Fuzzy query

A fuzzy query searches for documents containing terms that are similar to the search term within the maximum allowed [Damerau–Levenshtein distance](https://en.wikipedia.org/wiki/Damerau%E2%80%93Levenshtein_distance). The Damerau–Levenshtein distance measures the number of one-character changes needed to change one term to another term. These changes include:

- Replacements: **c**at to **b**at
- Insertions: cat to cat**s**
- Deletions: **c**at to at
- Transpositions: **ca**t to **ac**t

A fuzzy query creates a list of all possible expansions of the search term that fall within the Damerau-Levenshtein distance. You can specify the maximum number of such expansions in the `max_expansions` parameter. The query then searches for documents that match any of the expansions. If you set the `transpositions` parameter to `false`, then your search uses the classic [Levenshtein distance](https://en.wikipedia.org/wiki/Levenshtein_distance), in which a transposition counts as two edits.

The `fuzziness` parameter sets the maximum edit distance. By default, `fuzziness` is `AUTO`, which sets the number of allowed edits based on the length of the search term: terms of 0--2 characters must match exactly, terms of 3--5 characters allow 1 edit, and terms of 6 or more characters allow 2 edits. For more information, see [Fuzziness]({{site.url}}{{site.baseurl}}/query-dsl/fuzziness/).

The fuzzy query does not analyze the search term. If the field has a [normalizer]({{site.url}}{{site.baseurl}}/analyzers/normalizers/), OpenSearch applies the normalizer to the search term before expanding it.

## Example: Using the default fuzziness

The following query searches for the speaker `HALET` (misspelled `HAMLET`). The maximum edit distance is not specified, so the default `AUTO` edit distance is used. Because `HALET` contains 5 characters, `AUTO` allows 1 edit, which is enough to insert the missing `M`:

```json
GET shakespeare/_search
{
  "query": {
    "fuzzy": {
      "speaker": {
        "value": "HALET"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains all documents in which `HAMLET` is the speaker:

```json
{
  "took": 15,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 1582,
      "relation": "eq"
    },
    "max_score": 1.5469434,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "32700",
        "_score": 1.5469434,
        "_source": {
          "type": "line",
          "line_id": 32701,
          "play_name": "Hamlet",
          "speech_number": 9,
          "line_number": "1.2.66",
          "speaker": "HAMLET",
          "text_entry": "[Aside]  A little more than kin, and less than kind."
        }
      }
    ]
  }
}
```

If you don't need to specify any parameters other than the search term, you can use the following shorter syntax:

```json
GET shakespeare/_search
{
  "query": {
    "fuzzy": {
      "speaker": "HALET"
    }
  }
}
```
{% include copy-curl.html %}

## Example: Using advanced parameters

The following query searches for `HALET` with a maximum edit distance of 2 and assigns the same score to all matching documents:

```json
GET shakespeare/_search
{
  "query": {
    "fuzzy": {
      "speaker": {
        "value": "HALET",
        "fuzziness": "2",
        "max_expansions": 40,
        "prefix_length": 0,
        "transpositions": true,
        "rewrite": "constant_score"
      }
    }
  }
}
```
{% include copy-curl.html %}

With 2 edits allowed, the query matches both `HAMLET` and `HELEN`, so the response contains more documents than the previous example. Because `rewrite` is set to `constant_score`, all matching documents have a score of `1.0`:

```json
{
  "took": 18,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 1606,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "32700",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 32701,
          "play_name": "Hamlet",
          "speech_number": 9,
          "line_number": "1.2.66",
          "speaker": "HAMLET",
          "text_entry": "[Aside]  A little more than kin, and less than kind."
        }
      }
    ]
  }
}
```

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter:

```json
GET _search
{
  "query": {
    "fuzzy": {
      "<field>": {
        "value": "sample",
        ...
      }
    }
  }
}
```
{% include copy-curl.html %}

The `<field>` accepts the following parameters. All parameters except `value` are optional.

Parameter | Data type | Description
:--- | :--- | :---
`value` | String | The term to search for in the field specified in `<field>`.
`boost` | Floating-point | A floating-point value that specifies the weight of this field toward the relevance score. Values above 1.0 increase the field's relevance. Values between 0.0 and 1.0 decrease the field's relevance. Default is 1.0.
`fuzziness` | String | The maximum number of edits allowed when matching the term, specified as `0`, `1`, `2`, `AUTO`, or `AUTO:<low>,<high>`. Default is `AUTO`. For more information, see [Fuzziness]({{site.url}}{{site.baseurl}}/query-dsl/fuzziness/).
`max_expansions` | Positive integer | The maximum number of terms to which the query can expand. Fuzzy queries expand to a number of matching terms that are within the distance specified in `fuzziness`. Then OpenSearch tries to match those terms. Default is `50`.
`prefix_length` | Non-negative integer | The number of leading characters that must match exactly and are not considered in fuzziness. Default is `0`.
`rewrite` | String | Determines how OpenSearch rewrites and scores multi-term queries. Valid values are `constant_score`, `constant_score_blended`, `scoring_boolean`, `constant_score_boolean`, `top_terms_N`, `top_terms_boost_N`, and `top_terms_blended_freqs_N`. Default is `top_terms_blended_freqs_N`, where `N` is the `max_expansions` value. For more information, see [Rewrite]({{site.url}}{{site.baseurl}}/query-dsl/rewrite-parameter/).
`transpositions` | Boolean | Specifies whether to allow transpositions of two adjacent characters (`ab` to `ba`) as edits. Default is `true`.
`_name` | String | The name of the query for query tagging. For more information, see [Named queries]({{site.url}}{{site.baseurl}}/query-dsl/named-queries/).

Specifying a large value in `max_expansions` can lead to poor performance, especially if `prefix_length` is set to `0`, because of the large number of variations of the word that OpenSearch tries to match.
{: .warning}

If [`search.allow_expensive_queries`]({{site.url}}{{site.baseurl}}/query-dsl/index/#expensive-queries) is set to `false`, then fuzzy queries are not executed.
{: .important}
