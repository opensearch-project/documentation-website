---
layout: default
title: Hybrid
parent: Compound queries
nav_order: 70
---

# Hybrid query

Use a hybrid query to combine relevance scores from multiple queries into one score for a given document. A hybrid query contains a list of one or more queries and independently calculates document scores at the shard level for each subquery. The subquery rewriting is performed at the coordinating node level in order to avoid duplicate computations.

To normalize and combine the subquery scores, either attach a [search pipeline]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/index/) that contains a [normalization processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/normalization-processor/) or [score ranker processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/score-ranker-processor/) to the request, or add a `fusion` parameter to the query. For more information, see [Fusion mode]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/).

For a step-by-step guide to hybrid search, see [Hybrid search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/index/). For a complete example that uses an embedding model, see [Getting started with semantic and hybrid search]({{site.url}}{{site.baseurl}}/tutorials/vector-search/neural-search-tutorial/).

## Parameters

The following table lists all top-level parameters supported by `hybrid` queries.

Parameter | Description
:--- | :---
`queries` | An array of one or more query clauses that are used to match documents. A document must match at least one query clause in order to be returned in the results. The documents' relevance scores from all query clauses are combined into one score, either by applying a [search pipeline]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/index/) or by specifying the `fusion` parameter. The maximum number of query clauses is 5. Required.
`weights` | An array of numbers that weight the query clauses when their scores are combined, one for each query clause, in the same order as the `queries` array. Each weight must be in the 0.0--1.0 range, and the weights must sum to `1.0`, within a tolerance of `0.01`. Applies both to queries that use a search pipeline and to queries in fusion mode. Optional. If not provided, all query clauses are weighted equally. For more information, see [Weighting subqueries](#weighting-subqueries).
`filter` | A filter to apply to all the subqueries of the hybrid query. The filter must be a single query object. To apply multiple filter conditions, combine them in a [Boolean query]({{site.url}}{{site.baseurl}}/query-dsl/compound/bool/). For more information, see [Hybrid search with pre-filtering]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/pre-filtering/).
`pagination_depth` | The maximum number of search results that each subquery returns from each shard. This bounds the set of documents that the search pipeline normalizes and combines, so it affects both the depth to which you can paginate and the resulting order. Valid values are integers from `1` to the value of [`index.max_result_window`]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/index-settings/) (10000 by default). Required if `from` is greater than `0`. If not provided, each subquery returns up to `size` results from each shard. For more information, see [Paginating hybrid query results]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/pagination/). In fusion mode, this parameter is optional for any value of `from`. If you specify it without `fusion.window_size`, it raises the number of results that each subquery contributes to fusion. For more information, see [Candidate window size]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/#candidate-window-size).
`fusion` | Runs the query in fusion mode, in which OpenSearch normalizes and combines the subquery scores on the coordinating node. Contains the `normalization`, `combination`, `window_size`, and `source` parameters. A hybrid query that specifies `fusion` does not require a search pipeline. Optional. For more information, see [Fusion mode]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/).

The `hybrid` query does not accept the `boost` parameter. To change the contribution of each subquery, use `weights`.

## Example

The following examples combine a lexical `match` query and a [k-NN query]({{site.url}}{{site.baseurl}}/query-dsl/specialized/k-nn/index/) on the same index. To keep the examples self-contained, the vectors are three-dimensional and specified directly in the documents and the query. In a production application, an embedding model generates the vectors, and you can use a [`neural` query]({{site.url}}{{site.baseurl}}/query-dsl/specialized/neural/) to generate the query vector from text.

Create an index containing a text field and a vector field:

```json
PUT /tech-articles
{
  "settings": {
    "index.knn": true
  },
  "mappings": {
    "properties": {
      "title": { "type": "text" },
      "description": { "type": "text" },
      "category": { "type": "keyword" },
      "popularity": { "type": "integer" },
      "embedding": {
        "type": "knn_vector",
        "dimension": 3,
        "space_type": "l2"
      }
    }
  }
}
```
{% include copy-curl.html %}

Index the following documents:

```json
POST /tech-articles/_bulk?refresh
{ "index": { "_id": "1" } }
{ "title": "Building a search engine", "description": "A guide to modern search engine architecture", "category": "guide", "popularity": 120, "embedding": [0.9, 0.2, 0.1] }
{ "index": { "_id": "2" } }
{ "title": "Introduction to search", "description": "Learn about search engine basics", "category": "tutorial", "popularity": 300, "embedding": [0.8, 0.3, 0.2] }
{ "index": { "_id": "3" } }
{ "title": "Database engine tuning", "description": "How to optimize your search queries", "category": "guide", "popularity": 80, "embedding": [0.3, 0.8, 0.4] }
{ "index": { "_id": "4" } }
{ "title": "Vector databases explained", "description": "How vector similarity powers semantic retrieval", "category": "tutorial", "popularity": 210, "embedding": [0.7, 0.4, 0.6] }
{ "index": { "_id": "5" } }
{ "title": "Caring for cast iron pans", "description": "Seasoning and cleaning tips", "category": "guide", "popularity": 45, "embedding": [0.1, 0.1, 0.9] }
```
{% include copy-curl.html %}

Create a search pipeline containing a normalization processor that normalizes the subquery scores using the `min_max` technique and combines them using the `arithmetic_mean` technique:

```json
PUT /_search/pipeline/hybrid-search-pipeline
{
  "description": "Post-processor for hybrid search",
  "phase_results_processors": [
    {
      "normalization-processor": {
        "normalization": {
          "technique": "min_max"
        },
        "combination": {
          "technique": "arithmetic_mean"
        }
      }
    }
  ]
}
```
{% include copy-curl.html %}

Search the index using a hybrid query and the search pipeline:

```json
GET /tech-articles/_search?search_pipeline=hybrid-search-pipeline
{
  "_source": {
    "excludes": ["embedding"]
  },
  "query": {
    "hybrid": {
      "queries": [
        {
          "match": {
            "title": "search engine"
          }
        },
        {
          "knn": {
            "embedding": {
              "vector": [0.85, 0.25, 0.15],
              "k": 3
            }
          }
        }
      ]
    }
  }
}
```
{% include copy-curl.html %}

The `match` query matches documents 1, 2, and 3, and the `knn` query returns documents 1, 2, and 4. Document 1 has the highest score in both subqueries, so its combined score is `1.0`. Documents 3 and 4 have the lowest score in the only subquery that each matches, so the normalized score of each is close to `0`:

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
      "value": 4,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "tech-articles",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "popularity": 120,
          "description": "A guide to modern search engine architecture",
          "title": "Building a search engine",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "2",
        "_score": 0.5005,
        "_source": {
          "popularity": 300,
          "description": "Learn about search engine basics",
          "title": "Introduction to search",
          "category": "tutorial"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "3",
        "_score": 0.0005,
        "_source": {
          "popularity": 80,
          "description": "How to optimize your search queries",
          "title": "Database engine tuning",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "4",
        "_score": 0.0005,
        "_source": {
          "popularity": 210,
          "description": "How vector similarity powers semantic retrieval",
          "title": "Vector databases explained",
          "category": "tutorial"
        }
      }
    ]
  }
}
```
</details>

## Weighting subqueries
**Introduced 3.10**
{: .label .label-purple }

By default, all query clauses contribute equally to the combined score. To weight them differently, add a `weights` array to the top-level `hybrid` query, containing one weight for each query clause, in the same order as the `queries` array. Each weight must be in the 0.0--1.0 range, and the weights must add to `1.0`.

If the query uses a search pipeline, the pipeline must contain a normalization processor or a score ranker processor, and only the top-level `hybrid` query in the request's `query` field can specify `weights`. A `hybrid` query elsewhere in the request, such as in a `post_filter`, cannot specify `weights`. If the pipeline contains neither processor, add one or run the query in fusion mode.

You can specify weights in the following locations.

Location | Effect
:--- | :---
`weights` in the `hybrid` query (recommended) | Applies to this request only, using a search pipeline or in fusion mode. Overrides the pipeline's weights.
`combination.parameters.weights` in the pipeline's [normalization processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/normalization-processor/) or [score ranker processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/score-ranker-processor/) | Applies to every request that uses the pipeline.
`combination.parameters.weights` in the `fusion` object | Fusion mode only. Has the same effect as `weights` in the `hybrid` query. Specify either this parameter or `weights` in the `hybrid` query.

The following request uses the search pipeline created in the [preceding example](#example) and assigns a weight of `0.3` to the `match` query and `0.7` to the `knn` query:

```json
GET /tech-articles/_search?search_pipeline=hybrid-search-pipeline
{
  "_source": {
    "excludes": ["embedding"]
  },
  "query": {
    "hybrid": {
      "weights": [0.3, 0.7],
      "queries": [
        {
          "match": {
            "title": "search engine"
          }
        },
        {
          "knn": {
            "embedding": {
              "vector": [0.85, 0.25, 0.15],
              "k": 3
            }
          }
        }
      ]
    }
  }
}
```
{% include copy-curl.html %}

Because the `knn` query has the greater weight, document 2, which is close to the query vector, scores higher than in the unweighted query:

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
      "value": 4,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "tech-articles",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "popularity": 120,
          "description": "A guide to modern search engine architecture",
          "title": "Building a search engine",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "2",
        "_score": 0.7003,
        "_source": {
          "popularity": 300,
          "description": "Learn about search engine basics",
          "title": "Introduction to search",
          "category": "tutorial"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "4",
        "_score": 0.00070000003,
        "_source": {
          "popularity": 210,
          "description": "How vector similarity powers semantic retrieval",
          "title": "Vector databases explained",
          "category": "tutorial"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "3",
        "_score": 0.0003,
        "_source": {
          "popularity": 80,
          "description": "How to optimize your search queries",
          "title": "Database engine tuning",
          "category": "guide"
        }
      }
    ]
  }
}
```
</details>

The weights apply to the `arithmetic_mean`, `geometric_mean`, `harmonic_mean`, and `rrf` combination techniques in the same way as the processor's own `weights` parameter. For fusion mode examples, see [Weighting subqueries]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/#weighting-subqueries).

When `explain` is set to `true`, the explanation lists the applied weights for the `arithmetic_mean`, `geometric_mean`, and `harmonic_mean` techniques. For more information, see [Hybrid search explain]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/explain/).

## Rescoring hybrid queries
**Introduced 2.18**
{: .label .label-purple }

You can use the [`rescore`]({{site.url}}{{site.baseurl}}/query-dsl/rescore/) parameter with hybrid queries. The stage at which rescoring is applied depends on whether the query uses a search pipeline or runs in fusion mode.

With standard queries, each shard applies the rescore query to its top results after the query runs, and the coordinating node merges the rescored results. With hybrid queries that use a search pipeline, rescoring is applied at the **shard level** to each subquery's results **independently**, before the normalization and combination pipeline runs. With hybrid queries in [fusion mode]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/#rescoring), rescoring is applied to the combined ranking after normalization and combination, as it is for standard queries.

The processing order for hybrid queries that use a search pipeline with rescoring is as follows:

1. Each subquery in the hybrid query runs on the shard, producing separate result sets.
2. The rescore query is applied to each subquery's results independently.
3. The rescored results are sent to the coordinating node.
4. The search pipeline (normalization processor or score ranker processor) normalizes and combines the rescored subquery scores.

When using rescoring with hybrid queries that use a search pipeline, note the following considerations:

- The `window_size` applies to the results of each subquery individually.
- You cannot use explicit sorting with rescoring. If you combine sorting with a rescore query in a hybrid search, OpenSearch returns an error.
- Rescoring is compatible with all score-based and rank-based normalization and combination techniques supported by the [normalization processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/normalization-processor/) and [score ranker processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/score-ranker-processor/).

The following example uses a `match_phrase` rescore query to boost documents containing the phrase "search engine" in the `title` field within a hybrid search that combines keyword matches across two fields:

```json
GET /tech-articles/_search?search_pipeline=hybrid-search-pipeline
{
  "_source": {
    "excludes": ["embedding"]
  },
  "query": {
    "hybrid": {
      "queries": [
        {
          "match": {
            "title": "search engine"
          }
        },
        {
          "match": {
            "description": "search engine"
          }
        }
      ]
    }
  },
  "rescore": {
    "window_size": 50,
    "query": {
      "rescore_query": {
        "match_phrase": {
          "title": {
            "query": "search engine",
            "slop": 2
          }
        }
      },
      "query_weight": 0.7,
      "rescore_query_weight": 1.2
    }
  }
}
```
{% include copy-curl.html %}

The response contains documents whose scores reflect both the initial hybrid query matching and the rescore boost:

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
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "tech-articles",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "popularity": 120,
          "description": "A guide to modern search engine architecture",
          "title": "Building a search engine",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "2",
        "_score": 0.13210388,
        "_source": {
          "popularity": 300,
          "description": "Learn about search engine basics",
          "title": "Introduction to search",
          "category": "tutorial"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "3",
        "_score": 0.001,
        "_source": {
          "popularity": 80,
          "description": "How to optimize your search queries",
          "title": "Database engine tuning",
          "category": "guide"
        }
      }
    ]
  }
}
```
</details>

Document 1 ranks highest because its `title` field contains the phrase "search engine", so the rescore query boosts its score in both subqueries. The `title` fields of documents 2 and 3 each contain only one of the terms, so these documents receive no boost. Because the rescore query is applied independently to each subquery's results at the shard level before normalization, the phrase boost increases the distance between document 1 and the other documents before the scores are normalized.

## Filtering results by minimum score

The [`min_score`]({{site.url}}{{site.baseurl}}/api-reference/search-apis/search/#request-body) parameter is applied to the combined score, after score normalization and combination. You can use `min_score` only when sorting by `_score` or when no explicit sort order is specified. If you use `min_score` with any other sort criteria, OpenSearch returns an error.

The following request returns only documents whose combined score is at least `0.3`:

```json
GET /tech-articles/_search?search_pipeline=hybrid-search-pipeline
{
  "_source": {
    "excludes": ["embedding"]
  },
  "query": {
    "hybrid": {
      "queries": [
        {
          "match": {
            "title": "search engine"
          }
        },
        {
          "match": {
            "description": "search engine"
          }
        }
      ]
    }
  },
  "min_score": 0.3
}
```
{% include copy-curl.html %}

Document 3 matches both subqueries, but its combined score is less than `0.3`, so it is excluded from the results:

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
    "max_score": 0.89740664,
    "hits": [
      {
        "_index": "tech-articles",
        "_id": "1",
        "_score": 0.89740664,
        "_source": {
          "popularity": 120,
          "description": "A guide to modern search engine architecture",
          "title": "Building a search engine",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "2",
        "_score": 0.5005,
        "_source": {
          "popularity": 300,
          "description": "Learn about search engine basics",
          "title": "Introduction to search",
          "category": "tutorial"
        }
      }
    ]
  }
}
```
</details>

## Searching indexes with many shards

You can use hybrid queries on indexes with more than 512 shards. OpenSearch automatically disables batched reduction to ensure proper score normalization across all shards. No configuration is required. Memory usage on the coordinating node may be higher for indexes with a large number of shards. The `_msearch` endpoint does not handle batched reduction automatically. For multi-search requests with hybrid queries across many shards, use the `_search` endpoint with index patterns or aliases.

## Limitations

The limitations in this section apply to a hybrid query that uses a search pipeline. For a hybrid query in [fusion mode]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/#nesting-a-hybrid-query), which can be nested inside other queries, see [Nesting a hybrid query]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/fusion-mode/#nesting-a-hybrid-query).

A hybrid query that uses a search pipeline must be the top-level query in a search request. It cannot be nested inside other compound or wrapper queries such as `function_score`, `constant_score`, `script_score`, or `boosting`. This restriction also applies to multilevel nesting, for example, a `bool` query containing a `function_score` query that itself contains a `hybrid` query. Nesting a hybrid query inside these wrapper queries may produce a runtime error or silently bypass the normalization pipeline.

A hybrid query that uses a search pipeline uses a specialized scoring mechanism that is incompatible with wrapper queries. Wrapper queries use a different internal scorer that bypasses the hybrid query's per-subquery score collection, which the normalization and combination pipeline requires.

A hybrid query uses a specialized scoring mechanism that is incompatible with wrapper queries. Wrapper queries use a different internal scorer that bypasses the hybrid query's per-subquery score collection, which the normalization and combination pipeline requires.

To apply score-boosting functions to hybrid search results, replace the `hybrid` query with a `bool` query and move your subqueries into `should` clauses.

For example, the following query is unsupported and returns an error:

```json
GET /tech-articles/_search?search_pipeline=hybrid-search-pipeline
{
  "query": {
    "function_score": {
      "query": {
        "hybrid": {
          "queries": [
            { "match": { "title": "search engine" } },
            { "term": { "category": "guide" } }
          ]
        }
      },
      "functions": [{ "field_value_factor": { "field": "popularity" } }]
    }
  }
}
```

Use the following equivalent query:

```json
GET /tech-articles/_search
{
  "_source": {
    "excludes": ["embedding"]
  },
  "query": {
    "function_score": {
      "query": {
        "bool": {
          "should": [
            { "match": { "title": "search engine" } },
            { "term": { "category": "guide" } }
          ]
        }
      },
      "functions": [{ "field_value_factor": { "field": "popularity" } }]
    }
  }
}
```
{% include copy-curl.html %}

In the response, the scores of the `should` clauses are summed and multiplied by each document's `popularity` value:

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
      "value": 4,
      "relation": "eq"
    },
    "max_score": 211.35327,
    "hits": [
      {
        "_index": "tech-articles",
        "_id": "1",
        "_score": 211.35327,
        "_source": {
          "popularity": 120,
          "description": "A guide to modern search engine architecture",
          "title": "Building a search engine",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "2",
        "_score": 128.11737,
        "_source": {
          "popularity": 300,
          "description": "Learn about search engine basics",
          "title": "Introduction to search",
          "category": "tutorial"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "3",
        "_score": 114.16463,
        "_source": {
          "popularity": 80,
          "description": "How to optimize your search queries",
          "title": "Database engine tuning",
          "category": "guide"
        }
      },
      {
        "_index": "tech-articles",
        "_id": "5",
        "_score": 45.0,
        "_source": {
          "popularity": 45,
          "description": "Seasoning and cleaning tips",
          "title": "Caring for cast iron pans",
          "category": "guide"
        }
      }
    ]
  }
}
```
</details>

When you use a `bool` query containing `should` clauses in place of a `hybrid` query, the search pipeline's normalization and combination processors are not applied. The scores of the matching subqueries are added together, as in any Boolean query, and the `function_score` functions are then applied to the combined score.
{: .note}
