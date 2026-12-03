---
layout: default
title: Wildcard
parent: Term-level queries
nav_order: 90
---

# Wildcard query

Use the `wildcard` query to search for terms that match a wildcard pattern. The pattern can contain the following wildcard operators.

Operator | Description
:--- | :---
`*` | Matches zero or more characters.
`?` | Matches any single character.

To match a literal `*` or `?` character, escape it with a backslash. In JSON, the backslash itself must be escaped, so the pattern `size\*l*` is written as `"size\\*l*"`.

The `wildcard` query does not analyze the pattern. On a `text` field, the pattern is matched against each token produced by the field's analyzer. If a `keyword` field has a [normalizer]({{site.url}}{{site.baseurl}}/analyzers/normalizers/), OpenSearch applies the normalizer to the pattern.

## Example

The following request runs a case-sensitive search for terms that start with `H` and end with `Y`:

```json
GET shakespeare/_search
{
  "query": {
    "wildcard": {
      "speaker": {
        "value": "H*Y",
        "case_insensitive": false
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the documents in which the speaker is `HENRY PERCY`:

```json
{
  "took": 3,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 46,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "79578",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 79579,
          "play_name": "Richard II",
          "speech_number": 5,
          "line_number": "2.3.24",
          "speaker": "HENRY PERCY",
          "text_entry": "I had thought, my lord, to have learnd his health of you."
        }
      }
    ]
  }
}
```

If you change `*` to `?`, the query returns no matches because `?` matches exactly one character. Similarly, the pattern `h*y` returns no matches unless you set `case_insensitive` to `true`.

If you don't need to specify any parameters other than the pattern, you can use the following shorter syntax:

```json
GET shakespeare/_search
{
  "query": {
    "wildcard": {
      "speaker": "H*Y"
    }
  }
}
```
{% include copy-curl.html %}

## Performance considerations

Wildcard queries can be slow because they need to iterate over many terms. Avoid beginning a pattern with `*` or `?` because OpenSearch must then check every term in the field, which can be very expensive in terms of both resources and time.

The [wildcard field type]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/wildcard/) builds an index that is specially designed to be efficient for wildcard and regular expression queries.

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter:

```json
GET _search
{
  "query": {
    "wildcard": {
      "<field>": {
        "value": "patt*rn",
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
`value` | String | The wildcard pattern used for matching terms in the field specified in `<field>`.
`boost` | Floating-point | A floating-point value that specifies the weight of this field toward the relevance score. Values above 1.0 increase the field's relevance. Values between 0.0 and 1.0 decrease the field's relevance. Default is 1.0.
`case_insensitive` | Boolean | If `true`, matches the pattern against the indexed field values regardless of letter case. Default is `false`.
`rewrite` | String | Determines how OpenSearch rewrites and scores multi-term queries. Valid values are `constant_score`, `constant_score_blended`, `scoring_boolean`, `constant_score_boolean`, `top_terms_N`, `top_terms_boost_N`, and `top_terms_blended_freqs_N`. For `keyword` and `text` fields, the default is `constant_score_blended`. For more information, see [Rewrite]({{site.url}}{{site.baseurl}}/query-dsl/rewrite-parameter/).
`_name` | String | The name of the query for query tagging. For more information, see [Named queries]({{site.url}}{{site.baseurl}}/query-dsl/named-queries/).

If [`search.allow_expensive_queries`]({{site.url}}{{site.baseurl}}/query-dsl/index/#expensive-queries) is set to `false`, then wildcard queries are not executed.
{: .important}
