---
layout: default
title: Query DSL
nav_order: 2
has_children: true
nav_exclude: true
has_toc: false
permalink: /query-dsl/
redirect_from:
  - /opensearch/query-dsl/
  - /opensearch/query-dsl/index/
  - /docs/opensearch/query-dsl/
  - /query-dsl/query-dsl/
  - /query-dsl/index/
---

{%- comment -%}The `/docs/opensearch/query-dsl/` redirect is specifically to support the UI links in OpenSearch Dashboards 1.0.0.{%- endcomment -%}

# Query DSL

OpenSearch provides a search language called *query domain-specific language (DSL)* that you can use to search your data. Query DSL is a flexible language with a JSON interface.

To search using query DSL, specify a query in the `query` field of the [Search API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/search/) request body. One of the simplest searches in OpenSearch uses the `match_all` query, which matches all documents in an index:

```json
GET testindex/_search
{
  "query": {
    "match_all": {}
  }
}
```
{% include copy-curl.html %}

The response contains all documents in the index, each with a relevance score of `1.0`:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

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
      "value": 4,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "testindex",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "title": "The wind rises"
        }
      },
      {
        "_index": "testindex",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "title": "Gone with the wind",
          "description": "A 1939 American epic historical film"
        }
      },
      {
        "_index": "testindex",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "title": "Windy city"
        }
      },
      {
        "_index": "testindex",
        "_id": "4",
        "_score": 1.0,
        "_source": {
          "article title": "Wind turbines"
        }
      }
    ]
  }
}
```
</details>

A query can consist of many query clauses. You can combine query clauses to produce complex queries. Each query clause runs in either a query context, which calculates a relevance score, or a filter context, which only determines whether a document matches. For more information, see [Query and filter context]({{site.url}}{{site.baseurl}}/query-dsl/query-filter-context/).

## Query types

Broadly, you can classify queries into two categories:

- _Leaf queries_ search for a specified value in a certain field or fields. You can use leaf queries on their own.
- _Compound queries_ serve as wrappers for multiple leaf or compound clauses, either to combine their results or to change how they match and score documents.

The following table lists the query categories.

Category | Description
:--- | :---
[Full-text queries]({{site.url}}{{site.baseurl}}/query-dsl/full-text/index/) | Search analyzed text fields. Full-text queries analyze the query string using the same analyzer that was used when the field was indexed, unless you specify a different search analyzer.
[Term-level queries]({{site.url}}{{site.baseurl}}/query-dsl/term/index/) | Search for documents containing an exact term, such as an ID or value range. Term-level queries do not analyze search terms.
[Compound queries]({{site.url}}{{site.baseurl}}/query-dsl/compound/index/) | Combine or modify other queries. Compound queries include the Boolean, boosting, constant score, disjunction max, function score, and hybrid queries.
[AI and vector search queries]({{site.url}}{{site.baseurl}}/query-dsl/ai-vector-search/) | Search vector embeddings or use machine learning models to process the query. These include the k-NN, neural, neural sparse, and agentic queries.
[Specialized queries]({{site.url}}{{site.baseurl}}/query-dsl/specialized/index/) | Perform scoring, filtering, and utility operations, such as `distance_feature`, `more_like_this`, `percolate`, `rank_feature`, `script`, `script_score`, and `wrapper` queries.
[Geographic and xy queries]({{site.url}}{{site.baseurl}}/query-dsl/geo-and-xy/index/) | Search documents that include geographic data, or points and shapes in a two-dimensional coordinate system.
[Joining queries]({{site.url}}{{site.baseurl}}/query-dsl/joining/) | Search nested fields or return parent and child documents that match a specific query. Joining queries include the `nested`, `has_child`, `has_parent`, and `parent_id` queries.
[Span queries]({{site.url}}{{site.baseurl}}/query-dsl/span/) | Perform precise positional searches. Span queries are low-level queries that control the order and proximity of the specified query terms.

## Special characters in text fields

The standard analyzer splits text at word boundaries defined by the Unicode standard, so a [`text`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/) field value that contains special characters, such as a hyphen, is not indexed as a single value. For example, the standard analyzer splits `User-1` into the tokens `user` and `1`. As a result, a full-text query for one value can match documents that contain a different value. This can lead to unintentional filtering of documents and potentially compromise control over their access.

For example, consider an index in which the `user.id` field is mapped as `text` and contains the values `User-1` and `User-2` in two documents. The following query searches for `User-1`:

```json
GET users/_search
{
  "query": {
    "match": {
      "user.id": "User-1"
    }
  }
}
```
{% include copy-curl.html %}

Both documents match because they both contain the `user` token:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 6,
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
    "max_score": 0.3979403,
    "hits": [
      {
        "_index": "users",
        "_id": "1",
        "_score": 0.3979403,
        "_source": {
          "user": {
            "id": "User-1"
          }
        }
      },
      {
        "_index": "users",
        "_id": "2",
        "_score": 0.082873434,
        "_source": {
          "user": {
            "id": "User-2"
          }
        }
      }
    ]
  }
}
```
</details>

To match the exact value, use a custom analyzer or map the field as `keyword`. For more information, see [Keyword field type]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/keyword/). For a list of characters that are treated as word boundaries, see [Word Boundaries](https://unicode.org/reports/tr29/#Word_Boundaries).

## Expensive queries

Expensive queries can consume a lot of memory and lead to a decline in cluster performance. The following queries may be resource consuming:

- [`fuzzy`]({{site.url}}{{site.baseurl}}/query-dsl/term/fuzzy/) queries
- [`prefix`]({{site.url}}{{site.baseurl}}/query-dsl/term/prefix/) queries
- [`range`]({{site.url}}{{site.baseurl}}/query-dsl/term/range/) queries on [`text`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/) and [`keyword`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/keyword/) fields
- [`regexp`]({{site.url}}{{site.baseurl}}/query-dsl/term/regexp/) queries
- [`wildcard`]({{site.url}}{{site.baseurl}}/query-dsl/term/wildcard/) queries
- [`query_string`]({{site.url}}{{site.baseurl}}/query-dsl/full-text/query-string/) queries that are internally transformed into prefix queries
- [Joining queries]({{site.url}}{{site.baseurl}}/query-dsl/joining/) (`nested`, `has_child`, `has_parent`, and `parent_id`)
- [`percolate`]({{site.url}}{{site.baseurl}}/query-dsl/specialized/percolate/) queries
- [`script`]({{site.url}}{{site.baseurl}}/query-dsl/specialized/script/) and [`script_score`]({{site.url}}{{site.baseurl}}/query-dsl/specialized/script-score/) queries
- Queries on [derived fields]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/derived/)
- [`geo_shape`]({{site.url}}{{site.baseurl}}/query-dsl/geo-and-xy/geoshape/) queries on geoshape fields that store shapes in a prefix tree

To disallow expensive queries, set the `search.allow_expensive_queries` cluster setting to `false`:

```json
PUT _cluster/settings
{
  "persistent": {
    "search.allow_expensive_queries": false
  }
}
```
{% include copy-curl.html %}

When this setting is `false`, OpenSearch rejects expensive queries. For more information about this setting, see [Search settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/search-settings/).

To track expensive queries, enable [shard slow logs]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/logs/#shard-slow-logs).
{: .tip}
