---
layout: default
title: Term
parent: Term-level queries
nav_order: 10
---

# Term query

Use the `term` query to search for an exact term in a field. A document matches only if the field contains the term exactly as you specify it, including letter case, spaces, and punctuation.

For example, the following query searches for the line with the line ID `61809`:

```json
GET shakespeare/_search
{
  "query": {
    "term": {
      "line_id": {
        "value": "61809"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching document:

```json
{
  "took": 9,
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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "61808",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 61809,
          "play_name": "Merchant of Venice",
          "speech_number": 33,
          "line_number": "1.3.115",
          "speaker": "SHYLOCK",
          "text_entry": "Go to, then; you come to me, and you say"
        }
      }
    ]
  }
}
```

If you don't need to specify any parameters other than the term, you can use the following shorter syntax:

```json
GET shakespeare/_search
{
  "query": {
    "term": {
      "line_id": "61809"
    }
  }
}
```
{% include copy-curl.html %}

## Searching text fields

When a document is indexed, the values of `text` fields are [analyzed]({{site.url}}{{site.baseurl}}/analyzers/index/). Analysis typically splits the text into tokens, lowercases them, and removes punctuation. The `term` query does not analyze the search term, so a `term` query for the original text of a `text` field often returns no results. To search `text` fields, use a [`match`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match/) query, which analyzes the query text in the same way as the field. For more information, see [Term-level and full-text queries compared]({{site.url}}{{site.baseurl}}/query-dsl/term-vs-full-text/).

## Relevance scores

By default, a `term` query on a `keyword` field assigns the same relevance score, `1.0`, to every matching document. To score matches on a `keyword` field using the index similarity algorithm, set the `use_similarity` mapping parameter of the field to `true`. For more information, see [The use_similarity parameter]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/keyword/#the-use_similarity-parameter).

## Case-insensitive search

To match a term regardless of letter case, set the `case_insensitive` parameter to `true`. For example, the following query matches documents in which the `speaker` field is `HAMLET` even though the search term is lowercase:

```json
GET shakespeare/_search
{
  "query": {
    "term": {
      "speaker": {
        "value": "hamlet",
        "case_insensitive": true
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents despite the difference in case:

```json
{
  "took": 176,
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

Without `case_insensitive`, the same query returns no results.

If you frequently search a field without regard to case, consider adding a [normalizer]({{site.url}}{{site.baseurl}}/analyzers/normalizers/) containing a `lowercase` filter to the field mapping. The normalizer lowercases both the indexed values and the search terms, so a regular `term` query matches regardless of case.
{: .tip}

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter:

```json
GET _search
{
  "query": {
    "term": {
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
`value` | String, number, Boolean, or date | The term to search for in the field specified in `<field>`. A document is returned in the results only if its field value exactly matches the term, with the correct spacing and capitalization.
`boost` | Floating-point | A floating-point value that specifies the weight of this field toward the relevance score. Values above 1.0 increase the field's relevance. Values between 0.0 and 1.0 decrease the field's relevance. Default is 1.0.
`case_insensitive` | Boolean | If `true`, matches the value against the indexed field values regardless of letter case. Default is `false`.
`_name` | String | The name of the query for query tagging. For more information, see [Named queries]({{site.url}}{{site.baseurl}}/query-dsl/named-queries/).
