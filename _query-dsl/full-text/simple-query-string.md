---
layout: default
title: Simple query string
parent: Full-text queries
nav_order: 70
---

# Simple query string query

A `simple_query_string` query parses the query string using a [simple syntax](#simple-query-string-syntax) that supports operators such as `+`, `|`, and `-`. The simple query string query has a less strict syntax than the [query string query]({{site.url}}{{site.baseurl}}/query-dsl/full-text/query-string/) because it discards any invalid portions of the string and does not return errors for invalid syntax. This makes it suitable for search box applications.

The query splits the query string into terms based on the operators. After parsing, the query analyzes each term independently and then returns matching documents.

The following example uses the `testindex` index, which contains documents with a `title` field. To create this index, follow the steps in [Query string query]({{site.url}}{{site.baseurl}}/query-dsl/full-text/query-string/#query-string-syntax). The query searches the `title` field for the phrase `rises wind` with a slop of 2, which also matches the words in reverse order, or for terms within an edit distance of 1 from `ctiy`:

```json
GET testindex/_search
{
  "query": {
    "simple_query_string": {
      "query": "\"rises wind\"~2 | ctiy~1",
      "fields": ["title"]
    }
  }
}
```
{% include copy-curl.html %}

The response contains document 3 (`Windy city`), which matches the fuzzy term, and document 1 (`The wind rises`), which matches the phrase:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 11,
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
    "max_score": 0.38716945,
    "hits": [
      {
        "_index": "testindex",
        "_id": "3",
        "_score": 0.38716945,
        "_source": {
          "title": "Windy city"
        }
      },
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 0.31539845,
        "_source": {
          "title": "The wind rises"
        }
      }
    ]
  }
}
```
</details>

## Simple query string syntax

A query string consists of _terms_ and _operators_. A term is a single word (for example, in the query `wind rises`, the terms are `wind` and `rises`). If several terms are surrounded by quotation marks, they are treated as one phrase where words are matched in the order they appear (for example, `"wind rises"`). Operators such as `+`, `|`, and `-` specify the Boolean logic used to interpret text in the query string. 

The simple query string syntax does not support field names in the query string. To specify the fields to search, use the `fields` parameter.

## Operators

Simple query string syntax supports the following operators.

Operator | Description
:--- | :---
`+` | Acts as the `AND` operator.
`|` | Acts as the `OR` operator.
`*` | When used at the end of a term, signifies a prefix query.
`"` | Wraps several terms into a phrase (for example, `"wind rises"`).
`(`, `)` | Wrap a clause for precedence (for example, `wind + (rises | rising)`).
`~n` | When used after a term (for example, `wnid~2`), sets the edit distance (`fuzziness`) for matching. If you don't specify `n`, the edit distance is `2`. For more information, see [Fuzziness]({{site.url}}{{site.baseurl}}/query-dsl/fuzziness/). When used after a phrase, sets the `slop`, which is the maximum number of positions allowed between matching words.
`-` | Negates the term.

All of the preceding operators are reserved characters. To refer to them as raw characters and not operators, escape any of them with a backslash. When sending a JSON request, use `\\` to escape reserved characters (because the backslash character is itself reserved, you must escape the backslash with another backslash).

The words `AND`, `OR`, and `NOT` are not operators in the simple query string syntax. The query treats them as search terms.
{: .note}

## Default operator

The default operator is `OR` (unless you set the `default_operator` to `AND`). The default operator dictates the overall query behavior. For example, consider an index containing the following documents:

```json
PUT /customers/_doc/1
{
  "first_name":"Amber",
  "last_name":"Duke",
  "address":"880 Holmes Lane"
}
```
{% include copy-curl.html %}

```json
PUT /customers/_doc/2
{
  "first_name":"Hattie",
  "last_name":"Bond",
  "address":"671 Bristol Street"
}
```
{% include copy-curl.html %}

```json
PUT /customers/_doc/3
{
  "first_name":"Nanette",
  "last_name":"Bates",
  "address":"789 Madison St"
}
```
{% include copy-curl.html %}

```json
PUT /customers/_doc/4
{
  "first_name":"Dale",
  "last_name":"Amber",
  "address":"467 Hutchinson Court"
}
```
{% include copy-curl.html %}

The following query attempts to find documents for which the address contains the words `street` or `st` and does not contain the word `madison`:

```json
GET /customers/_search
{
  "query": {
    "simple_query_string": {
      "fields": [ "address" ],
      "query": "street st -madison"
    }
  }
}
```
{% include copy-curl.html %}

However, the results include not only the expected document, but all four documents:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 4,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 4,
      "relation": "eq"
    },
    "max_score": 1.5472603,
    "hits": [
      {
        "_index": "customers",
        "_id": "2",
        "_score": 1.5472603,
        "_source": {
          "first_name": "Hattie",
          "last_name": "Bond",
          "address": "671 Bristol Street"
        }
      },
      {
        "_index": "customers",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "first_name": "Amber",
          "last_name": "Duke",
          "address": "880 Holmes Lane"
        }
      },
      {
        "_index": "customers",
        "_id": "4",
        "_score": 1.0,
        "_source": {
          "first_name": "Dale",
          "last_name": "Amber",
          "address": "467 Hutchinson Court"
        }
      },
      {
        "_index": "customers",
        "_id": "3",
        "_score": 0.54726034,
        "_source": {
          "first_name": "Nanette",
          "last_name": "Bates",
          "address": "789 Madison St"
        }
      }
    ]
  }
}
```
</details>

Because the default operator is `OR`, this query includes documents that contain the words `street` or `st` (documents 2 and 3) and documents that do not contain the word `madison` (documents 1 and 4).

To express the query intent correctly, precede `-madison` with `+`:

```json
GET /customers/_search
{
  "query": {
    "simple_query_string": {
      "fields": [ "address" ],
      "query": "street st +-madison"
    }
  }
}
```
{% include copy-curl.html %}

The response contains document 2:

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
    "max_score": 1.5472603,
    "hits": [
      {
        "_index": "customers",
        "_id": "2",
        "_score": 1.5472603,
        "_source": {
          "first_name": "Hattie",
          "last_name": "Bond",
          "address": "671 Bristol Street"
        }
      }
    ]
  }
}
```
</details>

Alternatively, specify `AND` as the default operator and use disjunction for the words `street` and `st`:

```json
GET /customers/_search
{
  "query": {
    "simple_query_string": {
      "fields": [ "address" ],
      "query": "st|street -madison",
      "default_operator": "AND"
    }
  }
}
```
{% include copy-curl.html %}

The preceding query returns document 2:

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
    "max_score": 1.5472603,
    "hits": [
      {
        "_index": "customers",
        "_id": "2",
        "_score": 1.5472603,
        "_source": {
          "first_name": "Hattie",
          "last_name": "Bond",
          "address": "671 Bristol Street"
        }
      }
    ]
  }
}
```
</details>

## Limit operators

To limit the supported operators for the simple query string parser, include the operators that you want to support, separated by `|`, in the `flags` parameter. For example, the following query enables only `OR`, `AND`, and `FUZZY` operators:

```json
GET /customers/_search
{
  "query": {
    "simple_query_string": {
      "fields": [ "address" ],
      "query": "bristol | madison +stre~2",
      "flags": "OR|AND|FUZZY"
    }
  }
}
```
{% include copy-curl.html %}

The query matches documents that contain `bristol` or `madison` and contain a term within an edit distance of 2 from `stre` (`street` or `st`):

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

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
      "value": 2,
      "relation": "eq"
    },
    "max_score": 0.82089055,
    "hits": [
      {
        "_index": "customers",
        "_id": "2",
        "_score": 0.82089055,
        "_source": {
          "first_name": "Hattie",
          "last_name": "Bond",
          "address": "671 Bristol Street"
        }
      },
      {
        "_index": "customers",
        "_id": "3",
        "_score": 0.54726034,
        "_source": {
          "first_name": "Nanette",
          "last_name": "Bates",
          "address": "789 Madison St"
        }
      }
    ]
  }
}
```
</details>

If you remove `FUZZY` from the `flags` parameter, the query treats `~` as a regular character. The analyzer splits `stre~2` into the terms `stre` and `2`, and the query returns no documents.

The following table lists all available operator flags.

Flag | Description
:--- | :--- 
`ALL` (default) | Enables all operators. 
`AND` | Enables the `+` (`AND`) operator. 
`ESCAPE` | Enables the `\` as an escape character. 
`FUZZY` | Enables the `~n` operator after a word, where `n` is an integer denoting the allowed edit distance for matching.
`NEAR` | Enables the `~n` operator after a phrase, where `n` is the maximum number of positions allowed between matching tokens. Same as `SLOP`. 
`NONE` | Disables all operators. 
`NOT` | Enables the `-` (`NOT`) operator. 
`OR` | Enables the `|` (`OR`) operator. 
`PHRASE` | Enables the `"` (quotation marks) for phrase search. 
`PRECEDENCE` | Enables the `(` and `)` (parentheses) operators for operator precedence. 
`PREFIX` | Enables the `*` (prefix) operator. 
`SLOP` | Enables the `~n` operator after a phrase, where `n` is the maximum number of positions allowed between matching tokens. Same as `NEAR`. 
`WHITESPACE` | Enables white space characters as characters on which the text is split. 

## Wildcard expressions

You can specify wildcard expressions using the `*` special character, which replaces zero or more characters. For example, the following query searches in all fields that end with `name`:

```json
GET /customers/_search
{
  "query": {
    "simple_query_string" : {
      "query":    "Amber Bond",
      "fields": [ "*name" ] 
    }
  }
}
```
{% include copy-curl.html %}

The query searches the `first_name` and `last_name` fields. The response contains documents 1 and 4, which contain `Amber`, and document 2, which contains `Bond`:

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
      "value": 3,
      "relation": "eq"
    },
    "max_score": 0.54726034,
    "hits": [
      {
        "_index": "customers",
        "_id": "1",
        "_score": 0.54726034,
        "_source": {
          "first_name": "Amber",
          "last_name": "Duke",
          "address": "880 Holmes Lane"
        }
      },
      {
        "_index": "customers",
        "_id": "2",
        "_score": 0.54726034,
        "_source": {
          "first_name": "Hattie",
          "last_name": "Bond",
          "address": "671 Bristol Street"
        }
      },
      {
        "_index": "customers",
        "_id": "4",
        "_score": 0.54726034,
        "_source": {
          "first_name": "Dale",
          "last_name": "Amber",
          "address": "467 Hutchinson Court"
        }
      }
    ]
  }
}
```
</details>

## Boosting

Use the caret (`^`) boost operator to boost the relevance score of a field by a multiplier. Values in the [0, 1) range decrease relevance, and values greater than 1 increase relevance. Default is `1`. 

For example, the following query searches the `first_name` and `last_name` fields and boosts matches from the `first_name` field by a factor of 2:

```json
GET /customers/_search
{
  "query": {
    "simple_query_string" : {
      "query":    "Amber",
      "fields": [ "first_name^2", "last_name" ] 
    }
  }
}
```
{% include copy-curl.html %}

Document 1, which contains `Amber` in the `first_name` field, has a higher relevance score than document 4, which contains `Amber` in the `last_name` field:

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
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.0945207,
    "hits": [
      {
        "_index": "customers",
        "_id": "1",
        "_score": 1.0945207,
        "_source": {
          "first_name": "Amber",
          "last_name": "Duke",
          "address": "880 Holmes Lane"
        }
      },
      {
        "_index": "customers",
        "_id": "4",
        "_score": 0.54726034,
        "_source": {
          "first_name": "Dale",
          "last_name": "Amber",
          "address": "467 Hutchinson Court"
        }
      }
    ]
  }
}
```
</details>

## Multi-position tokens

For multi-position tokens, simple query string creates a [match phrase query]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-phrase/). Thus, if you specify `ml, machine learning` as synonyms and search for `ml`, OpenSearch searches for `ml OR "machine learning"`. 

Alternatively, you can match multi-position tokens using conjunctions. If you set `auto_generate_synonyms_phrase_query` to `false`, OpenSearch searches for `ml OR (machine AND learning)`. 

For example, the following query searches for the text `ml models` and specifies not to auto-generate a match phrase query for each synonym. The query assumes that the search analyzer for the `title` field contains a [`synonym_graph` token filter]({{site.url}}{{site.baseurl}}/analyzers/token-filters/synonym-graph/) that defines `ml, machine learning` as synonyms:

```json
GET /testindex/_search
{
  "query": {
    "simple_query_string": {
      "fields": ["title"],
      "query": "ml models",
      "auto_generate_synonyms_phrase_query": false
    }
  }
}
```
{% include copy-curl.html %}

For this query, OpenSearch creates the following Boolean query: `(ml OR (machine AND learning)) models`.

## Parameters

The following table lists the top-level parameters that `simple_query_string` query supports. All parameters except `query` are optional.

Parameter | Data type | Description
:--- | :--- | :---
`query`| String | The text that may contain expressions in the [simple query string syntax](#simple-query-string-syntax) to use for search. Required.
`analyze_wildcard` | Boolean | Specifies whether OpenSearch should attempt to analyze wildcard terms. Default is `false`.
`analyzer` | String | The [analyzer]({{site.url}}{{site.baseurl}}/analyzers/) used to tokenize the query string text. Default is the search analyzer mapped for each searched field. If no analyzer is mapped, the index's default analyzer is used.
`auto_generate_synonyms_phrase_query` | Boolean | Specifies whether to create [match phrase queries]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-phrase/) automatically for multi-term synonyms. Default is `true`.
`boost` | Float | Boosts the clause by the given multiplier. Useful for weighing clauses in compound queries. Values in the [0, 1) range decrease relevance, and values greater than 1 increase relevance. Default is `1`.
`default_operator`| String | If the query string contains multiple search terms, whether all terms need to match (`AND`) or only one term needs to match (`OR`) for a document to be considered a match. Valid values are:<br>- `OR`: The string `to be` is interpreted as `to OR be`<br>- `AND`: The string `to be` is interpreted as `to AND be`<br> Default is `OR`.
`fields` | Array of strings | The list of fields to search (for example, `"fields": ["title^4", "description"]`). Supports wildcards. You can boost relevance for matches in specific fields using the caret (`^`) notation. If unspecified, the query defaults to the `index.query.default_field` index setting, which defaults to `["*"]` (all fields eligible for term queries are included, while metadata fields are filtered out). The maximum number of fields that can be searched at once is defined by the `indices.query.bool.max_clause_count` setting, which defaults to `1024`.
`flags` | String | A `|`-delimited string of [flags](#limit-operators) to enable (for example, `AND|OR|NOT`). Default is `ALL`. 
`fuzzy_max_expansions` | Positive integer | The maximum number of terms to which the query can expand. Fuzzy queries "expand to" a number of matching terms that are within the distance specified after the `~` operator. Then OpenSearch tries to match those terms. Default is `50`.
`fuzzy_prefix_length`| Integer | The number of beginning characters left unchanged for fuzzy matching. Default is `0`. 
`fuzzy_transpositions` | Boolean | Setting `fuzzy_transpositions` to `true` (default) adds swaps of adjacent characters to the insert, delete, and substitute operations of fuzzy matching. For example, the distance between `wind` and `wnid` is 1 if `fuzzy_transpositions` is true (swap "n" and "i") and 2 if it is false (delete "n", insert "n"). If `fuzzy_transpositions` is false, `rewind` and `wnid` have the same distance (2) from `wind`, despite the more human-centric opinion that `wnid` is an obvious typo. The default is a good choice for most use cases.
`lenient` | Boolean | Setting `lenient` to `true` ignores data type mismatches between the query and the document field. For example, a query string of `"8.2"` could match a field of type `float`. Default is `false`. If the query searches all fields (`*`), default is `true`.
`minimum_should_match` | Positive or negative integer, positive or negative percentage, combination | If the query string contains multiple search terms and you use the `OR` operator, the number of terms that need to match for the document to be considered a match. For example, if `minimum_should_match` is 2, `wind often rising` does not match `The Wind Rises.` If `minimum_should_match` is `1`, it matches. For more information, see [Minimum should match]({{site.url}}{{site.baseurl}}/query-dsl/minimum-should-match/).
`quote_field_suffix` | String | This option supports searching for exact matches (surrounded with quotation marks) using a different analysis method than non-exact matches use. For example, if `quote_field_suffix` is `.exact` and you search for `\"lightly\"` in the `title` field, OpenSearch searches for the word `lightly` in the `title.exact` field. This second field might use a different type (for example, `keyword` rather than `text`) or a different analyzer.
