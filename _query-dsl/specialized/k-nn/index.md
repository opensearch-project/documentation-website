---
layout: default
title: k-NN
parent: AI and vector search queries
has_children: true
nav_order: 15
redirect_from:
  - /query-dsl/specialized/k-nn/
---

# k-NN query

Use the `knn` query for running nearest neighbor searches on vector fields. You can also run k-NN queries using the [k-NN (gRPC) API]({{site.url}}{{site.baseurl}}/api-reference/grpc-apis/knn/).

## Request body fields

Provide a vector field in the `knn` query and specify additional request fields in the vector field object:

```json
"knn": {
  "<vector_field>": {
    "vector": [<vector_values>],
    "k": <k_value>,
    ...
  }
}
```

The top-level `vector_field` specifies the vector field against which to run a search query. The following table lists all supported request fields.

Field | Data type | Required/Optional | Description
:--- | :--- | :--- | :---
`vector` | Array of floats or bytes | Required | The query vector to use for vector search. The data type of the vector elements must match the data type of vectors indexed in the [`knn_vector` field]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/) searched.
`k` | Integer | Optional | The number of nearest neighbors to return. Valid values are in the [1, 10,000] range. Specify exactly one of `k`, `max_distance`, or `min_score`.
`max_distance` | Float | Optional | The maximum distance threshold for search results. Must be 0 or greater unless the field uses the `innerproduct` space type. Specify exactly one of `k`, `max_distance`, or `min_score`. For more information, see [Radial search]({{site.url}}{{site.baseurl}}/vector-search/specialized-operations/radial-search-knn/).
`min_score` | Float | Optional | The minimum score threshold for search results. Must be greater than 0. Must be 1 or less unless the field uses the `innerproduct` space type. Specify exactly one of `k`, `max_distance`, or `min_score`. For more information, see [Radial search]({{site.url}}{{site.baseurl}}/vector-search/specialized-operations/radial-search-knn/).
`filter` | Object | Optional | A filter to apply to the k-NN search. Filters can be used only with the `faiss` and `lucene` engines. For more information, see [Vector search with filters]({{site.url}}{{site.baseurl}}/vector-search/filter-search-knn/).
`method_parameters` | Object | Optional | Additional parameters for fine-tuning the search:<br>- `ef_search` (Integer): The number of vectors to examine (for the `hnsw` method)<br>- `nprobes` (Integer): The number of buckets to examine (for the `ivf` method). For more information, see [Specifying method parameters in the query](#specifying-method-parameters-in-the-query).
`rescore` | Object or Boolean | Optional | Parameters for configuring rescoring functionality:<br>- `oversample_factor` (Float): Controls how many candidate vectors are retrieved before rescoring. Valid values are in the `[1.0, 100.0]` range. Default is `false` for fields with `in_memory` mode (no rescoring) and enabled (with dynamic values) for fields with `on_disk` mode. In `on_disk` mode, the default `oversample_factor` is determined by the `compression_level`. For more information, see the [compression level table]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-memory-optimized/#rescoring-quantized-results-to-full-precision). To explicitly enable rescoring with the default `oversample_factor` of `1.0`, set `rescore` to `true`. For more information, see [Rescoring results](#rescoring-results).
`expand_nested_docs` | Boolean | Optional | When `true`, retrieves scores for all nested field documents within each parent document. Used with nested queries. For more information, see [Vector search with nested fields]({{site.url}}{{site.baseurl}}/vector-search/specialized-operations/nested-search-knn/).
`ignore_unmapped` | Boolean | Optional | If `true`, the query returns no results for indexes in which the vector field is not mapped. If `false`, the query fails on any index in which the vector field is not mapped. Default is `false`.
`boost` | Float | Optional | A multiplier applied to the relevance score of the query. Default is `1.0`.
`_name` | String | Optional | The name of the query for query tagging. For more information, see [Named queries]({{site.url}}{{site.baseurl}}/query-dsl/named-queries/).

## Example data

The examples on this page use the following index. The `my_vector` field stores two-dimensional vectors, and the `nested_field` field stores nested objects, each containing a three-dimensional vector and a color:

```json
PUT /my-vector-index
{
  "settings": {
    "index.knn": true
  },
  "mappings": {
    "properties": {
      "my_vector": {
        "type": "knn_vector",
        "dimension": 2,
        "space_type": "l2",
        "method": {
          "name": "hnsw",
          "engine": "faiss"
        }
      },
      "nested_field": {
        "type": "nested",
        "properties": {
          "my_vector": {
            "type": "knn_vector",
            "dimension": 3,
            "space_type": "l2",
            "method": {
              "name": "hnsw",
              "engine": "faiss"
            }
          },
          "color": {
            "type": "keyword"
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

Index the following documents:

```json
POST /my-vector-index/_bulk?refresh
{ "index": { "_id": "1" } }
{ "my_vector": [1.5, 2.5], "nested_field": [{ "my_vector": [1, 1, 1], "color": "blue" }, { "my_vector": [2, 2, 2], "color": "yellow" }, { "my_vector": [3, 3, 3], "color": "white" }] }
{ "index": { "_id": "2" } }
{ "my_vector": [2.5, 3.5], "nested_field": [{ "my_vector": [10, 10, 10], "color": "red" }, { "my_vector": [20, 20, 20], "color": "green" }] }
{ "index": { "_id": "3" } }
{ "my_vector": [3.5, 4.5], "nested_field": [{ "my_vector": [5, 5, 5], "color": "black" }] }
{ "index": { "_id": "4" } }
{ "my_vector": [5.5, 6.5] }
{ "index": { "_id": "5" } }
{ "my_vector": [7.0, 8.2] }
{ "index": { "_id": "6" } }
{ "my_vector": [7.6, 8.8] }
```
{% include copy-curl.html %}

## Example request

The following request returns the three nearest neighbors of the query vector:

```json
GET /my-vector-index/_search
{
  "_source": false,
  "query": {
    "knn": {
      "my_vector": {
        "vector": [1.5, 2.5],
        "k": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

For the `l2` space type, the score is calculated as `1 / (1 + d)`, where `d` is the squared Euclidean distance. Document 1 contains the query vector itself, so its score is `1.0`:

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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "my-vector-index",
        "_id": "1",
        "_score": 1.0
      },
      {
        "_index": "my-vector-index",
        "_id": "2",
        "_score": 0.33333334
      },
      {
        "_index": "my-vector-index",
        "_id": "3",
        "_score": 0.11111111
      }
    ]
  }
}
```
</details>

## Example request: Nested fields

The following request searches the vectors in the `nested_field` objects and returns the two documents containing the closest nested vectors. Because `expand_nested_docs` is `true`, the inner hits contain scores for all nested objects in each returned document:

```json
GET /my-vector-index/_search
{
  "_source": false,
  "query": {
    "nested": {
      "path": "nested_field",
      "query": {
        "knn": {
          "nested_field.my_vector": {
            "vector": [1, 1, 1],
            "k": 2,
            "expand_nested_docs": true
          }
        }
      },
      "inner_hits": {
        "_source": false,
        "fields": ["nested_field.color"]
      },
      "score_mode": "max"
    }
  }
}
```
{% include copy-curl.html %}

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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "my-vector-index",
        "_id": "1",
        "_score": 1.0,
        "inner_hits": {
          "nested_field": {
            "hits": {
              "total": {
                "value": 3,
                "relation": "eq"
              },
              "max_score": 1.0,
              "hits": [
                {
                  "_index": "my-vector-index",
                  "_id": "1",
                  "_nested": {
                    "field": "nested_field",
                    "offset": 0
                  },
                  "_score": 1.0,
                  "fields": {
                    "nested_field.color": [
                      "blue"
                    ]
                  }
                },
                {
                  "_index": "my-vector-index",
                  "_id": "1",
                  "_nested": {
                    "field": "nested_field",
                    "offset": 1
                  },
                  "_score": 0.25,
                  "fields": {
                    "nested_field.color": [
                      "yellow"
                    ]
                  }
                },
                {
                  "_index": "my-vector-index",
                  "_id": "1",
                  "_nested": {
                    "field": "nested_field",
                    "offset": 2
                  },
                  "_score": 0.07692308,
                  "fields": {
                    "nested_field.color": [
                      "white"
                    ]
                  }
                }
              ]
            }
          }
        }
      },
      {
        "_index": "my-vector-index",
        "_id": "3",
        "_score": 0.020408163,
        "inner_hits": {
          "nested_field": {
            "hits": {
              "total": {
                "value": 1,
                "relation": "eq"
              },
              "max_score": 0.020408163,
              "hits": [
                {
                  "_index": "my-vector-index",
                  "_id": "3",
                  "_nested": {
                    "field": "nested_field",
                    "offset": 0
                  },
                  "_score": 0.020408163,
                  "fields": {
                    "nested_field.color": [
                      "black"
                    ]
                  }
                }
              ]
            }
          }
        }
      }
    ]
  }
}
```
</details>

## Example request: Radial search with max_distance

The following example shows a radial search performed with `max_distance`. The request returns all documents whose vectors are within a squared Euclidean distance of `2` from the query vector:

```json
GET /my-vector-index/_search
{
  "_source": false,
  "query": {
    "knn": {
      "my_vector": {
        "vector": [7.1, 8.3],
        "max_distance": 2
      }
    }
  }
}
```
{% include copy-curl.html %}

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
    "max_score": 0.98039204,
    "hits": [
      {
        "_index": "my-vector-index",
        "_id": "5",
        "_score": 0.98039204
      },
      {
        "_index": "my-vector-index",
        "_id": "6",
        "_score": 0.6666667
      }
    ]
  }
}
```
</details>

## Example request: Radial search with min_score

The following example shows a radial search performed with `min_score`:

```json
GET /my-vector-index/_search
{
  "_source": false,
  "query": {
    "knn": {
      "my_vector": {
        "vector": [7.1, 8.3],
        "min_score": 0.95
      }
    }
  }
}
```
{% include copy-curl.html %}

Only document 5 has a score of at least `0.95`:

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
    "max_score": 0.98039204,
    "hits": [
      {
        "_index": "my-vector-index",
        "_id": "5",
        "_score": 0.98039204
      }
    ]
  }
}
```
</details>

## Specifying method parameters in the query

You can provide `method_parameters` in a search request:

```json
GET /my-vector-index/_search
{
  "_source": false,
  "size": 2,
  "query": {
    "knn": {
      "my_vector": {
        "vector": [2, 3],
        "k": 2,
        "method_parameters": {
          "ef_search": 100
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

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
    "max_score": 0.6666667,
    "hits": [
      {
        "_index": "my-vector-index",
        "_id": "1",
        "_score": 0.6666667
      },
      {
        "_index": "my-vector-index",
        "_id": "2",
        "_score": 0.6666667
      }
    ]
  }
}
```
</details>

These parameters are dependent on the combination of engine and method used to create the index. The following sections provide information about the supported `method_parameters`.

### ef_search

You can provide the `ef_search` parameter when searching an index created using the `hnsw` method. The `ef_search` parameter specifies the number of vectors to examine in order to find the top k nearest neighbors. Higher `ef_search` values improve recall at the cost of increased search latency. The value must be positive.

The following table provides information about the `ef_search` parameter for the supported engines.

Engine | Radial query support | Notes
:--- | :--- | :---
`faiss` | Yes | If `ef_search` is present in a query, it overrides the `index.knn.algo_param.ef_search` index setting.
`lucene` | No | When creating a search query, you must specify `k`. If you provide both `k` and `ef_search`, then the larger value is passed to the engine. If `ef_search` is larger than `k`, you can provide the `size` parameter to limit the final number of results to `k`.

<!-- vale off -->
### nprobes
<!-- vale on -->

You can provide the `nprobes` parameter when searching an index created using the `ivf` method. The `nprobes` parameter specifies the number of buckets to examine in order to find the top k nearest neighbors. Higher `nprobes` values improve recall at the cost of increased search latency. The value must be positive.

The following table provides information about the `nprobes` parameter for the supported engines.

Engine | Notes
:--- | :---
`faiss` | If `nprobes` is present in a query, it overrides the value provided when creating the index.

## Rescoring results

You can fine-tune search by providing the `ef_search` and `oversample_factor` parameters.

The `oversample_factor` parameter controls the factor by which the search oversamples the candidate vectors before ranking them. Using a higher oversample factor means that more candidates are considered before ranking, improving accuracy but also increasing search time. When selecting the `oversample_factor` value, consider the trade-off between accuracy and efficiency. For example, setting the `oversample_factor` to `2.0` doubles the number of candidates considered during the ranking phase, which may help achieve better results.

Rescoring applies to vector fields that store quantized vectors, such as fields that use [disk-based vector search]({{site.url}}{{site.baseurl}}/vector-search/optimizing-storage/disk-based-vector-search/). The following request creates an index containing a vector field in `on_disk` mode:

```json
PUT /my-disk-index
{
  "settings": {
    "index.knn": true
  },
  "mappings": {
    "properties": {
      "my_vector_field": {
        "type": "knn_vector",
        "dimension": 8,
        "space_type": "l2",
        "mode": "on_disk"
      }
    }
  }
}
```
{% include copy-curl.html %}

Index the following documents:

```json
POST /my-disk-index/_bulk?refresh
{ "index": { "_id": "1" } }
{ "my_vector_field": [1.5, 5.5, 1.5, 5.5, 1.5, 5.5, 1.5, 5.5] }
{ "index": { "_id": "2" } }
{ "my_vector_field": [2.5, 3.5, 2.5, 3.5, 2.5, 3.5, 2.5, 3.5] }
{ "index": { "_id": "3" } }
{ "my_vector_field": [3.5, 4.5, 3.5, 4.5, 3.5, 4.5, 3.5, 4.5] }
{ "index": { "_id": "4" } }
{ "my_vector_field": [5.5, 6.5, 5.5, 6.5, 5.5, 6.5, 5.5, 6.5] }
```
{% include copy-curl.html %}

The following request specifies the `ef_search` and `oversample_factor` parameters:

```json
GET /my-disk-index/_search
{
  "_source": false,
  "size": 2,
  "query": {
    "knn": {
      "my_vector_field": {
        "vector": [1.5, 5.5, 1.5, 5.5, 1.5, 5.5, 1.5, 5.5],
        "k": 10,
        "method_parameters": {
          "ef_search": 10
        },
        "rescore": {
          "oversample_factor": 10.0
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The scores in the response are calculated using the full-precision vectors:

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
      "value": 4,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "my-disk-index",
        "_id": "1",
        "_score": 1.0
      },
      {
        "_index": "my-disk-index",
        "_id": "2",
        "_score": 0.04761905
      }
    ]
  }
}
```
</details>

## Next steps

- [k-NN vector]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/)
- [Rescoring quantized results to full precision]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-memory-optimized/#rescoring-quantized-results-to-full-precision)
