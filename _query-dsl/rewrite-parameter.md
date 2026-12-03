---
layout: default
title: Rewrite
nav_order: 85
---

# Rewrite parameter

Multi-term queries like `wildcard`, `prefix`, `regexp`, and `fuzzy` expand internally into sets of terms. The `rewrite` parameter allows you to control how these term expansions are executed and scored.

When a multi-term query expands into many terms (for example, `prefix: "error*"` matching hundreds of terms), they are internally converted into `term` queries. The resulting query can exceed the `indices.query.bool.max_clause_count` limit (default is `1024`), and the rewrite method affects how matching documents are scored and how much memory and time the query uses.

The `rewrite` parameter gives you control over how multi-term queries behave internally.

| Mode                        | Scores                                 | Performance | Notes                                         |
| --------------------------- | -------------------------------------- | ----------- | --------------------------------------------- |
| `constant_score_blended`    | Same score for all matches             | Best        | Default for `wildcard`, `prefix`, and `regexp` |
| `constant_score`            | Same score for all matches             | Best        | Ideal for filters                             |
| `scoring_boolean`           | Relevance-based                        | Moderate    | Full relevance scoring                        |
| `constant_score_boolean`    | Same score but with Boolean structure | Moderate    | Use with `must_not` or `minimum_should_match` |
| `top_terms_N`               | Relevance on top N terms               | Efficient   | Truncates expansion                           |
| `top_terms_boost_N`         | Static boosts                          | Fast        | Less accurate                                 |
| `top_terms_blended_freqs_N` | Blended score                          | Balanced    | Default for `fuzzy`, balances scoring and efficiency |


## Available rewrite methods

The following table summarizes the available rewrite methods.

| Rewrite method | Description |
|:---|:---|
| [`constant_score_blended`](#constant-score-blended) | (Default for `wildcard`, `prefix`, and `regexp` queries) Assigns the same score to every match. Combines the approaches of `constant_score` and `constant_score_boolean` based on how many documents each term matches. |
| [`constant_score`](#constant-score) | All expanded terms are evaluated together as a single unit, assigning the same score to every match. Matching documents are not scored individually, making it very efficient for filtering use cases. |
| [`scoring_boolean`](#scoring-boolean) | Breaks the query into a Boolean `should` clause with one term query per match. Each result is scored individually based on relevance. |
| [`constant_score_boolean`](#constant-score-boolean) | Similar to `scoring_boolean`, but all documents receive a fixed score regardless of term frequency. Maintains Boolean structure without relevance weighting. |
| [`top_terms_N`](#top-terms-n) | Restricts scoring and execution to at most N of the expanded terms. Reduces resource usage and prevents clause overload. |
| [`top_terms_boost_N`](#top-terms-boost-n) | Like `top_terms_N` but uses static boosting instead of full scoring. Offers performance improvements with simplified relevance. |
| [`top_terms_blended_freqs_N`](#top-terms-blended-frequencies-n) | (Default for `fuzzy` queries, where N is the `max_expansions` value) Chooses the top N matching terms and averages their document frequencies for scoring. Produces balanced scores without full term explosion. |

## Boolean-based rewrite limits

All Boolean-based rewrites, such as `scoring_boolean`, `constant_score_boolean`, and `top_terms_*`, are subject to the following dynamic [cluster settings for indexes]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/cluster-settings-for-indexes/#dynamic-settings):

```json
indices.query.bool.max_clause_count
```

This setting controls the maximum number of allowed Boolean `should` clauses (default is `1024`). If your query expands to a number of clauses greater than this limit, it is rejected with a `too_many_clauses` error returned as a HTTP 400 Bad Request response. Similarly, if your query _and all its children cumulatively_ expands to a total number of clauses greater than this limit, it is rejected with a `too_many_nested_clauses` error returned as a HTTP 400 Bad Request response.

For example, a wildcard, such as "error*", might expand to hundreds or thousands of matching terms, which could include "error", "errors", "error_log", "error404", and others. Each of these terms turns into a separate `term` query. If the number of terms exceeds the `indices.query.bool.max_clause_count` limit, the query fails:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "error*",
        "rewrite": "scoring_boolean"
      }
    }
  }
}
```
{% include copy-curl.html %}

The query is expanded internally as follows:

```json
{
  "bool": {
    "should": [
      { "term": { "message": "error" } },
      { "term": { "message": "errors" } },
      { "term": { "message": "error_log" } },
      { "term": { "message": "error404" } },
      ...
    ]
  }
}
```

## Constant score blended

The `constant_score_blended` rewrite method is the default for `wildcard`, `prefix`, and `regexp` queries. Like `constant_score`, it assigns every matching document a `_score` of `1.0`. It runs the terms that match the most documents as individual term queries and collects the matches for the remaining terms into a single bit array. Searching the terms that match the most documents separately lets OpenSearch skip documents and stop early when possible.

Starting with OpenSearch 3.0, `constant_score_blended` is the default rewrite method for `wildcard`, `prefix`, and `regexp` queries. In earlier versions, the default is `constant_score`.
{: .note}

The following example runs a `wildcard` query using the default rewrite method:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "warning*"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Constant score

The `constant_score` rewrite method wraps all expanded terms into a single query and skips the scoring phase entirely. It collects the documents that match any of the terms into a single [bit array](https://en.wikipedia.org/wiki/Bit_array), and every matching document receives a `_score` of `1.0`. Use this method for filtering.

The following example runs a `wildcard` query using the `constant_score` rewrite method to filter documents matching the pattern `warning*` in the `message` field:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "warning*",
        "rewrite": "constant_score"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Scoring Boolean

The `scoring_boolean` rewrite method breaks the expanded terms into separate `term` queries combined under a Boolean `should` clause. Each document is scored individually, so its score depends on which terms it matches and how often those terms occur. Because each term becomes a clause, this method is subject to the `indices.query.bool.max_clause_count` limit.

The following example uses a `scoring_boolean` rewrite configuration:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "warning*",
        "rewrite": "scoring_boolean"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Constant score Boolean

The `constant_score_boolean` rewrite method uses the same Boolean structure as `scoring_boolean` but disables scoring, making it useful when you need Boolean clause logic, such as a `must_not` clause, without relevance ranking. All matching documents receive the same score.

The following example query uses a `must_not` Boolean clause:

```json
GET /logs/_search
{
  "query": {
    "bool": {
      "must_not": {
        "wildcard": {
          "message": {
            "value": "error*",
            "rewrite": "constant_score_boolean"
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

This query is internally expanded as follows:

```json
{
  "bool": {
    "must_not": {
      "bool": {
        "should": [
          { "term": { "message": "error" } },
          { "term": { "message": "errors" } },
          { "term": { "message": "error_log" } },
          ...
        ]
      }
    }
  }
}
```

## Top terms N

The `top_terms_N` method is one of several rewrite options designed to balance scoring accuracy and performance when expanding multi-term queries. It selects at most N of the expanded terms, scores documents for those terms as `scoring_boolean` does, and ignores the remaining terms. For `fuzzy` queries, the selected terms are the ones closest to the search term. Use this method when you expect a large term expansion and want to limit the load.

The following query uses the `top_terms_2` rewrite method to score at most two of the terms that match the `warning*` pattern in the `message` field:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "warning*",
        "rewrite": "top_terms_2"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Top terms boost N

The `top_terms_boost_N` rewrite method selects the top N matching terms and scores each matching document using only the boost of the term it matches. Term frequency and document frequency don't affect the score, which makes the query faster and the scores predictable.

The following example uses a `top_terms_boost_2` rewrite parameter:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "warning*",
        "rewrite": "top_terms_boost_2"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Top terms blended frequencies N

The `top_terms_blended_freqs_N` rewrite method selects the top N matching terms and blends their document frequencies to produce more balanced relevance scores. Because all selected terms are scored using the same blended document frequency, rare terms, such as misspellings matched by a `fuzzy` query, don't score higher than common terms. This method balances scoring quality and performance.

The following example uses a `top_terms_blended_freqs_2` rewrite parameter:

```json
GET /logs/_search
{
  "query": {
    "wildcard": {
      "message": {
        "value": "warning*",
        "rewrite": "top_terms_blended_freqs_2"
      }
    }
  }
}
```
{% include copy-curl.html %}
