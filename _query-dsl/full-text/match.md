---
layout: default
title: Match
parent: Full-text queries
nav_order: 10
---

# Match query

Use the `match` query for full-text search on a specific document field. If you run a `match` query on a [`text`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/) field, the `match` query [analyzes]({{site.url}}{{site.baseurl}}/analyzers/index/) the provided search string and returns documents that match any of the string's terms. If you run a `match` query on an exact-value field, it returns documents that match the exact value. To search exact-value fields, use a [`term`]({{site.url}}{{site.baseurl}}/query-dsl/term/term/) query in a filter context, which does not calculate relevance scores. For more information, see [Query and filter context]({{site.url}}{{site.baseurl}}/query-dsl/query-filter-context/).

The following example shows a basic `match` query for the word `wind` in the `title`:

```json
GET _search
{
  "query": {
    "match": {
      "title": "wind"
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
    "match": {
      "title": {
        "query": "wind",
        "analyzer": "stop"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Examples

The examples on this page use an index containing the following documents:

```json
PUT testindex/_doc/1
{
  "title": "Let the wind rise"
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

```json
PUT testindex/_doc/3
{
  "title": "Rise is gone"
}
```
{% include copy-curl.html %}

## Operator

When you run a `match` query on a `text` field, OpenSearch analyzes the query string using the analyzer specified in the `analyzer` parameter. It then combines the resulting tokens into a Boolean query using the operator specified in the `operator` parameter. The default operator is `OR`, so the query `wind rise` is changed into `wind OR rise`. In this example, this query returns documents 1--3 because each document has a term that matches the query. To require all terms to match, set the `operator` parameter to `and`:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "wind rise",
        "operator": "and"
      }
    }
  }
}
```
{% include copy-curl.html %}

The query is constructed as `wind AND rise` and returns document 1 as the matching document:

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
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.41195536,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.41195536,
        "_source": {
          "title": "Let the wind rise"
        }
      }
    ]
  }
}
```

</details>

### Minimum should match

You can control the minimum number of terms that a document must match to be returned in the results by specifying the [`minimum_should_match`]({{site.url}}{{site.baseurl}}/query-dsl/minimum-should-match/) parameter:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "wind rise",
        "operator": "or",
        "minimum_should_match": 2
      }
    }
  }
}
```
{% include copy-curl.html %}

Now documents are required to match both terms, so only document 1 is returned (this is equivalent to the `and` operator):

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
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.41195536,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.41195536,
        "_source": {
          "title": "Let the wind rise"
        }
      }
    ]
  }
}
```
</details>

## Analyzer

Because in this example you didn't explicitly specify the analyzer, the default `standard` analyzer is used. The default analyzer does not perform stemming, so with the `and` operator, the query `the wind rises` returns no results because the token `rises` does not match the token `rise`. To change the search analyzer, specify it in the `analyzer` field. For example, the following query uses the `english` analyzer:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "the wind rises",
        "operator": "and",
        "analyzer": "english"
      }
    }
  }
}
```
{% include copy-curl.html %}

The `english` analyzer removes the stopword `the` and performs stemming, producing the tokens `wind` and `rise`. Both tokens are in document 1, so it is returned in the results:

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
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.41195536,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.41195536,
        "_source": {
          "title": "Let the wind rise"
        }
      }
    ]
  }
}
```
</details>

## Empty query

In some cases, an analyzer might remove all tokens from a query. For example, the `english` analyzer removes stop words, so in a query `and OR or`, all tokens are removed. To check the analyzer behavior, you can use the [Analyze API]({{site.url}}{{site.baseurl}}/api-reference/analyze-apis/#apply-a-built-in-analyzer):

```json
GET testindex/_analyze
{
  "analyzer" : "english",
  "text" : "and OR or"
}
```
{% include copy-curl.html %}

The response contains no tokens:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "tokens": []
}
```
</details>

The `zero_terms_query` parameter specifies which documents to return when the analyzer removes all tokens. Set it to `all` to return all documents in the index or to `none` (default) to return no documents:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "and OR or",
        "analyzer" : "english",
        "zero_terms_query": "all"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains all documents in the index:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 0,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "title": "Let the wind rise"
        }
      },
      {
        "_index": "testindex",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "title": "Gone with the wind"
        }
      },
      {
        "_index": "testindex",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "title": "Rise is gone"
        }
      }
    ]
  }
}
```
</details>

## Fuzziness

By default, the `fuzziness` parameter is not set, so query terms must match the indexed terms exactly. To account for typos, set the `fuzziness` parameter in the query. For information about the supported values, see [Fuzziness]({{site.url}}{{site.baseurl}}/query-dsl/fuzziness/).

The `AUTO` value, which sets the number of allowed edits based on the term length, works best in most cases:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "wnid",
        "fuzziness": "AUTO"
      }
    }
  }
}
```
{% include copy-curl.html %}

The token `wnid` matches `wind` and the query returns documents 1 and 2:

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
    "max_score": 0.15448327,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.15448327,
        "_source": {
          "title": "Let the wind rise"
        }
      },
      {
        "_index": "testindex",
        "_id": "2",
        "_score": 0.15448327,
        "_source": {
          "title": "Gone with the wind"
        }
      }
    ]
  }
}
```
</details>

### Prefix length

Misspellings rarely occur at the beginning of words. The `prefix_length` parameter specifies the number of leading characters that must match exactly. Fuzzy matching applies only to the remaining characters. For example, the following query requires the first two characters to match:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "wnid",
        "fuzziness": "AUTO",
        "prefix_length": 2
      }
    }
  }
}
```
{% include copy-curl.html %}

The preceding query returns no results because the first two characters of `wnid` and `wind` differ. If you set the `prefix_length` parameter to `1`, documents 1 and 2 are returned because the first letter of the token `wnid` is not misspelled.

### Transpositions

In the preceding example, the word `wnid` contained a transposition (`in` was changed to `ni`). By default, fuzzy matching counts a transposition as one edit. To count a transposition as two edits, set the `fuzzy_transpositions` parameter to `false`:

```json
GET testindex/_search
{
  "query": {
    "match": {
      "title": {
        "query": "wnid",
        "fuzziness": "AUTO",
        "fuzzy_transpositions": false
      }
    }
  }
}
```
{% include copy-curl.html %}

The query returns no results because `wnid` is now two edits away from `wind`, and the `AUTO` setting allows only one edit for a four-character term.

### Fuzziness and synonyms

Fuzzy matching is not applied to query terms that have synonyms or to any other terms for which the analyzer produces several tokens at the same position. OpenSearch combines these tokens into a synonym query, which blends their term frequencies and does not support fuzzy expansion. For an example, see [Synonyms](#synonyms).

## Synonyms

If the search analyzer of a field contains a [`synonym_graph`]({{site.url}}{{site.baseurl}}/analyzers/token-filters/synonym-graph/) token filter, the `match` query expands query terms into their synonyms. For multi-term synonyms, the `auto_generate_synonyms_phrase_query` parameter determines whether the terms of the synonym must appear together as a phrase.

The following request creates a `furniture` index whose `name` field uses a search analyzer containing two synonym rules: `sofa, couch` and the multi-term synonym `sleeper, sofa bed`:

```json
PUT furniture
{
  "settings": {
    "analysis": {
      "filter": {
        "furniture_synonyms": {
          "type": "synonym_graph",
          "synonyms": [
            "sofa, couch",
            "sleeper, sofa bed"
          ]
        }
      },
      "analyzer": {
        "synonym_search": {
          "tokenizer": "standard",
          "filter": [ "lowercase", "furniture_synonyms" ]
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "name": {
        "type": "text",
        "search_analyzer": "synonym_search"
      }
    }
  }
}
```
{% include copy-curl.html %}

Index the following documents:

```json
POST furniture/_bulk?refresh
{ "index": { "_id": "1" } }
{ "name": "Leather sofas" }
{ "index": { "_id": "2" } }
{ "name": "Velvet couch" }
{ "index": { "_id": "3" } }
{ "name": "Convertible sofa bed" }
{ "index": { "_id": "4" } }
{ "name": "Bed frame" }
{ "index": { "_id": "5" } }
{ "name": "Bed with sofa cushions" }
```
{% include copy-curl.html %}

By default, the `auto_generate_synonyms_phrase_query` parameter is `true`, so a search for `sleeper` matches `sleeper` or the phrase `"sofa bed"` and returns only document 3. To match the terms of a multi-term synonym in any position, set the `auto_generate_synonyms_phrase_query` parameter to `false`:

```json
GET furniture/_search
{
  "query": {
    "match": {
      "name": {
        "query": "sleeper",
        "auto_generate_synonyms_phrase_query": false
      }
    }
  }
}
```
{% include copy-curl.html %}

The query is rewritten as `sleeper OR (sofa AND bed)`, so it returns document 3 and document 5, which contains both `sofa` and `bed` but not as a phrase:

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
    "max_score": 0.60487,
    "hits": [
      {
        "_index": "furniture",
        "_id": "3",
        "_score": 0.60487,
        "_source": {
          "name": "Convertible sofa bed"
        }
      },
      {
        "_index": "furniture",
        "_id": "5",
        "_score": 0.5268781,
        "_source": {
          "name": "Bed with sofa cushions"
        }
      }
    ]
  }
}
```
</details>

To see how OpenSearch rewrites a query, use the [Validate Query API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/validate/) with the `explain` parameter. For the preceding query, the explanation is `((+name:sofa +name:bed) name:sleeper)`.

Because `sofa` has a synonym, a fuzzy search for `sofa` does not match the plural `sofas` in document 1, even though `sofas` is within one edit of `sofa`:

```json
GET furniture/_validate/query?explain
{
  "query": {
    "match": {
      "name": {
        "query": "sofa",
        "fuzziness": "AUTO"
      }
    }
  }
}
```
{% include copy-curl.html %}

The explanation shows a synonym query for `sofa` and `couch` with no fuzzy expansion:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "_shards": {
    "total": 1,
    "successful": 1,
    "failed": 0
  },
  "valid": true,
  "explanations": [
    {
      "index": "furniture",
      "valid": true,
      "explanation": "Synonym(name:couch name:sofa)"
    }
  ]
}
```
</details>

Fuzziness still applies to the other terms in the query. For example, in the query `leathr sofa`, the term `leathr` is expanded to the fuzzy query `leathr~2`, while `sofa` is expanded only to its synonyms.

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter:

```json
GET _search
{
  "query": {
    "match": {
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
`auto_generate_synonyms_phrase_query` | Boolean | Specifies whether to create a [match phrase query]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-phrase/) automatically for multi-term synonyms. For example, if you specify `ba,batting average` as synonyms and search for `ba`, OpenSearch searches for `ba OR "batting average"` (if this option is `true`) or `ba OR (batting AND average)` (if this option is `false`). Default is `true`.
`analyzer` | String | The [analyzer]({{site.url}}{{site.baseurl}}/analyzers/index/) used to tokenize the query string text. Default is the search analyzer mapped for the `<field>`. If no analyzer is mapped for the `<field>`, the default analyzer for the index is used.
`boost` | Floating-point | Boosts the clause by the given multiplier. Useful for weighing clauses in compound queries. Values in the [0, 1) range decrease relevance, and values greater than 1 increase relevance. Default is `1`.
`fuzziness` | String | The maximum number of edits allowed when matching each term, specified as `0`, `1`, `2`, `AUTO`, or `AUTO:<low>,<high>`. If not specified, terms must match exactly. For more information, see [Fuzziness]({{site.url}}{{site.baseurl}}/query-dsl/fuzziness/).
`fuzzy_rewrite` | String | Determines how OpenSearch rewrites the fuzzy query. Valid values are `constant_score`, `scoring_boolean`, `constant_score_boolean`, `top_terms_N`, `top_terms_boost_N`, and `top_terms_blended_freqs_N`. If the `fuzziness` parameter is set to a value other than `0`, the default is `top_terms_blended_freqs_<max_expansions>`, where `<max_expansions>` is the value of the `max_expansions` parameter. For more information, see [Rewrite parameter]({{site.url}}{{site.baseurl}}/query-dsl/rewrite-parameter/).
`fuzzy_transpositions` | Boolean | If `true`, a swap of two adjacent characters counts as one edit, in addition to the insert, delete, and substitute operations of the `fuzziness` parameter. For example, the distance between `wind` and `wnid` is 1 if `fuzzy_transpositions` is `true` (swap `n` and `i`) and 2 if it is `false` (delete `n`, insert `n`). Default is `true`.
`lenient` | Boolean | If `true`, a query string that cannot be converted to the field type, such as text for a numeric field, does not cause an error, and the query matches no documents in that field. For example, a query string of `eight` for a `float` field returns an error unless `lenient` is `true`. Default is `false`.
`max_expansions` | Positive integer | The maximum number of terms to which each fuzzy query term can expand. A fuzzy query expands each query term to the indexed terms that are within the distance specified in the `fuzziness` parameter and then searches for those terms. Default is `50`.
`minimum_should_match` | Positive or negative integer, positive or negative percentage, combination | If the query string contains multiple search terms and you use the `or` operator, the number of terms that need to match for the document to be considered a match. For example, if `minimum_should_match` is 2, `wind often rising` does not match `The Wind Rises.` If `minimum_should_match` is `1`, it matches. For details, see [Minimum should match]({{site.url}}{{site.baseurl}}/query-dsl/minimum-should-match/).
`operator` | String | If the query string contains multiple search terms, whether all terms need to match (`AND`) or only one term needs to match (`OR`) for a document to be considered a match. Valid values are:<br>- `OR`: The string `to be` is interpreted as `to OR be`<br>- `AND`: The string `to be` is interpreted as `to AND be`<br> Default is `OR`.
`prefix_length` | Non-negative integer | The number of leading characters that are not considered in fuzziness. Default is `0`.
`zero_terms_query` | String | In some cases, the analyzer removes all terms from a query string. For example, the `stop` analyzer removes all terms from the string `an but this`. In those cases, `zero_terms_query` specifies whether to match no documents (`none`) or all documents (`all`). Valid values are `none` and `all`. Default is `none`.
