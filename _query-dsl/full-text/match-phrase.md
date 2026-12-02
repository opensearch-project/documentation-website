---
layout: default
title: Match phrase
parent: Full-text queries
nav_order: 20
---

# Match phrase query

Use the `match_phrase` query to match documents that contain an exact phrase in a specified order. To allow other words between the phrase terms or a different term order, set the `slop` parameter.

The `match_phrase` query creates a [phrase query](https://lucene.apache.org/core/{{site.lucene_version}}/core/org/apache/lucene/search/PhraseQuery.html) that matches a sequence of terms.

The following example shows a basic `match_phrase` query:

```json
GET _search
{
  "query": {
    "match_phrase": {
      "title": "the wind"
    }
  }
}
```
{% include copy-curl.html %}

To pass additional parameters, you can use the expanded syntax:

```json
GET _search
{
  "query": {
    "match_phrase": {
      "title": {
        "query": "the wind",
        "analyzer": "stop"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Example

Consider an index containing the following documents:

```json
PUT testindex/_doc/1
{
  "title": "The wind rises"
}
```
{% include copy-curl.html %}

```json
PUT testindex/_doc/2
{
  "title": "Gone with the wind"
  
}
```
{% include copy-curl.html %}

The following `match_phrase` query searches for the phrase `wind rises`, where the word `wind` is followed by the word `rises`:

```json
GET testindex/_search
{
  "query": {
    "match_phrase": {
      "title": "wind rises"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching document:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}


```json
{
  "took": 2,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.42264006,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.42264006,
        "_source": {
          "title": "The wind rises"
        }
      }
    ]
  }
}
```
</details>

## Analyzer

By default, when you run a query on a `text` field, OpenSearch analyzes the search text using the search analyzer mapped for the field. To use a different analyzer, specify it in the `analyzer` parameter. For example, the following query uses the `english` analyzer:

```json
GET testindex/_search
{
  "query": {
    "match_phrase": {
      "title": {
        "query": "the winds",
        "analyzer": "english"
      }
    }
  }
}
```
{% include copy-curl.html %}

The `english` analyzer removes the stopword `the` and performs stemming, producing the token `wind`. Both documents match this token and are returned in the results:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 2,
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
    "max_score": 0.08801731,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.08801731,
        "_source": {
          "title": "The wind rises"
        }
      },
      {
        "_index": "testindex",
        "_id": "2",
        "_score": 0.0782976,
        "_source": {
          "title": "Gone with the wind"
        }
      }
    ]
  }
}
```
</details>

## Slop

The `slop` parameter specifies how many positions the query terms can move and still match the phrase. Both other words between the query terms and a different term order count toward the slop. For example, in the following query, the search text is reordered compared to the document text:

```json
GET testindex/_search
{
  "query": {
    "match_phrase": {
      "title": {
        "query": "wind rises the",
        "slop": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

The query still returns the matching document:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 2,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.20012248,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.20012248,
        "_source": {
          "title": "The wind rises"
        }
      }
    ]
  }
}
```
</details>

Swapping two adjacent terms requires a slop of 2. For example, the query `rises wind` matches document 1 only if the `slop` parameter is set to `2` or greater.

## Empty query

If the analyzer removes all tokens from the query string, the `zero_terms_query` parameter determines whether the query matches all documents or none. For more information, see [Empty query]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match/#empty-query).

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter:

```json
GET _search
{
  "query": {
    "match_phrase": {
      "<field>": {
        "query": "text to search for",
        ... 
      }
    }
  }
}
```

The `<field>` accepts the following parameters. All parameters except `query` are optional.

Parameter | Data type | Description
:--- | :--- | :---
`query` | String | The query string to use for search. Required.
`analyzer` | String | The [analyzer]({{site.url}}{{site.baseurl}}/analyzers/index/) used to tokenize the query string text. Default is the search analyzer mapped for the `<field>`. If no analyzer is mapped for the `<field>`, the default analyzer for the index is used.
`boost` | Floating-point | Boosts the clause by the given multiplier. Useful for weighing clauses in compound queries. Values in the [0, 1) range decrease relevance, and values greater than 1 increase relevance. Default is `1`.
`slop` | Non-negative integer | The maximum number of positions that the query terms can move to match the phrase. Other words between the query terms and a different term order both count toward the slop. For example, swapping two adjacent terms requires a slop of 2. Default is `0`, which requires the terms to appear next to each other in the query order.
`zero_terms_query` | String | In some cases, the analyzer removes all terms from a query string. For example, the `stop` analyzer removes all terms from the string `an but this`. In those cases, `zero_terms_query` specifies whether to match no documents (`none`) or all documents (`all`). Valid values are `none` and `all`. Default is `none`.