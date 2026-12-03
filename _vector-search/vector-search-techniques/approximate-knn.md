---
layout: default
title: Approximate k-NN search
nav_order: 15
parent: Vector search techniques
has_children: false
has_math: true
redirect_from:
  - /search-plugins/knn/approximate-knn/ 
---

# Approximate k-NN search

Exact k-nearest neighbors (k-NN) search compares the query vector to every vector in the index. This produces exact results but scales poorly for large datasets of high-dimensional vectors. Approximate k-NN search organizes vectors into index structures, such as graphs or clusters, so that a search examines only a fraction of the vectors. This approach sacrifices some accuracy for much lower search latency.

Approximate k-NN search in OpenSearch uses approximate nearest neighbor (ANN) algorithms from the [Faiss](https://github.com/facebookresearch/faiss) and [Lucene](https://lucene.apache.org/) libraries. Of the three k-NN search methods that OpenSearch provides, approximate k-NN search scales best for large datasets and is the preferred method when a dataset reaches hundreds of thousands of vectors.

The [`opensearch-jvector` plugin]({{site.url}}{{site.baseurl}}/install-and-configure/additional-plugins/opensearch-jvector/) provides an additional `jvector` engine for approximate k-NN search that implements DiskANN-style indexing in pure Java. The engine supports thread-safe concurrent ingestion, incremental index updates without full graph rebuilds, and native product quantization (PQ). Consider `jvector` when your dataset grows continuously or when it is larger than available memory and you need high recall at a high compression ratio.

For information about the algorithms OpenSearch supports, see [Methods and engines]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-methods-engines/).
{: .note}

For the Faiss engine, OpenSearch builds a native library index of the vectors for each `knn_vector` field and Lucene segment pair during indexing. During search, OpenSearch uses these native library indexes to find the k-nearest neighbors of the query vector. To learn more about Lucene segments, see the [Apache Lucene documentation](https://lucene.apache.org/core/{{site.lucene_version}}/core/org/apache/lucene/codecs/lucene104/package-summary.html#package-description). Native library indexes are loaded into native memory during search and managed by a cache. To preload native library indexes into memory, use the [Warmup API]({{site.url}}{{site.baseurl}}/vector-search/api/knn#warmup-operation). To see which native library indexes are loaded into memory, use the [Stats API]({{site.url}}{{site.baseurl}}/vector-search/api/knn#stats).

You can filter approximate k-NN search results. With efficient k-NN filtering, the Faiss and Lucene engines apply the filter during the vector search, so the search returns `k` results if at least `k` documents match the filter. For more information, see [Filtering data]({{site.url}}{{site.baseurl}}/vector-search/filter-search-knn/).

## Getting started with approximate k-NN search

To use approximate k-NN search, first create a vector index with the `index.knn` setting set to `true`. This setting tells OpenSearch to create native library indexes for the index.

Next, add one or more fields of the `knn_vector` data type. The following request creates an index containing two `knn_vector` fields that use the `faiss` engine:

```json
PUT my-knn-index-1
{
  "settings": {
    "index": {
      "knn": true,
      "knn.algo_param.ef_search": 100
    }
  },
  "mappings": {
    "properties": {
        "my_vector1": {
          "type": "knn_vector",
          "dimension": 2,
          "space_type": "l2",
          "method": {
            "name": "hnsw",
            "engine": "faiss",
            "parameters": {
              "ef_construction": 128,
              "m": 24
            }
          }
        },
        "my_vector2": {
          "type": "knn_vector",
          "dimension": 4,
          "space_type": "innerproduct",
          "method": {
            "name": "hnsw",
            "engine": "faiss",
            "parameters": {
              "ef_construction": 256,
              "m": 48
            }
          }
        }
    }
  }
}
```
{% include copy-curl.html %}

In the preceding example, both `knn_vector` fields are configured using method definitions. Additionally, `knn_vector` fields can be configured using models. For more information, see [k-NN vector]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/).

A `knn_vector` field supports vectors of up to 16,000 dimensions for the Faiss and Lucene engines. You set the number of dimensions in the `dimension` mapping parameter.

In OpenSearch, codecs handle the storage and retrieval of indexes. OpenSearch uses a custom codec to write vector data to native library indexes so that the underlying k-NN search library can read it.
{: .tip }

After you create the index, add data to it:

```json
POST _bulk
{ "index": { "_index": "my-knn-index-1", "_id": "1" } }
{ "my_vector1": [1.5, 2.5], "price": 12.2 }
{ "index": { "_index": "my-knn-index-1", "_id": "2" } }
{ "my_vector1": [2.5, 3.5], "price": 7.1 }
{ "index": { "_index": "my-knn-index-1", "_id": "3" } }
{ "my_vector1": [3.5, 4.5], "price": 12.9 }
{ "index": { "_index": "my-knn-index-1", "_id": "4" } }
{ "my_vector1": [5.5, 6.5], "price": 1.2 }
{ "index": { "_index": "my-knn-index-1", "_id": "5" } }
{ "my_vector1": [4.5, 5.5], "price": 3.7 }
{ "index": { "_index": "my-knn-index-1", "_id": "6" } }
{ "my_vector2": [1.5, 5.5, 4.5, 6.4], "price": 10.3 }
{ "index": { "_index": "my-knn-index-1", "_id": "7" } }
{ "my_vector2": [2.5, 3.5, 5.6, 6.7], "price": 5.5 }
{ "index": { "_index": "my-knn-index-1", "_id": "8" } }
{ "my_vector2": [4.5, 5.5, 6.7, 3.7], "price": 4.4 }
{ "index": { "_index": "my-knn-index-1", "_id": "9" } }
{ "my_vector2": [1.5, 5.5, 4.5, 6.4], "price": 8.9 }
```
{% include copy-curl.html %}

To run an ANN search on the data, use a `knn` query:

```json
GET my-knn-index-1/_search
{
  "size": 2,
  "query": {
    "knn": {
      "my_vector2": {
        "vector": [2, 3, 5, 6],
        "k": 2
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the two documents whose `my_vector2` values are closest to the query vector:

```json
{
  "took": 36,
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
    "max_score": 84.7,
    "hits": [
      {
        "_index": "my-knn-index-1",
        "_id": "7",
        "_score": 84.7,
        "_source": {
          "my_vector2": [2.5, 3.5, 5.6, 6.7],
          "price": 5.5
        }
      },
      {
        "_index": "my-knn-index-1",
        "_id": "8",
        "_score": 82.2,
        "_source": {
          "my_vector2": [4.5, 5.5, 6.7, 3.7],
          "price": 4.4
        }
      }
    ]
  }
}
```

## Number of returned results

In the preceding query, `k` is the number of neighbors that the search of each graph returns. The `size` parameter specifies the final number of results that the query returns.

For the Faiss engine, `k` is the maximum number of documents returned for each segment of a shard. For the Lucene engine, `k` is the number of documents returned for each shard. The maximum value of `k` is 10,000.

For both engines, each shard returns up to `size` results to the coordinating node, so the coordinating node receives up to `size * number of shards` results. After the coordinating node consolidates the results received from all shards, the query returns the top `size` results.

The following table provides examples of the number of results returned by various engines in several scenarios. For these examples, assume that the number of documents contained in the segments and shards is sufficient to return the number of results specified in the table.

`size` 	| `k` | Number of primary shards | 	Number of segments per shard | Number of returned results, Faiss | Number of returned results, Lucene
:--- | :--- | :--- | :--- | :--- | :---
10 |	1 |	1 |	4 |	4 | 1
10 | 10 |	1 |	4 |	10 | 10
10 |	1 |	2 |	4 |	8 | 2

The number of results returned by Faiss differs from the number of results returned by Lucene only when `k` is smaller than `size`. If `k` and `size` are equal, both engines return the same number of results.

To return all documents within a distance or score threshold, specify `max_distance` or `min_score` instead of `k`. For more information, see [Radial search]({{site.url}}{{site.baseurl}}/vector-search/specialized-operations/radial-search-knn/).

## Building a vector index from a model

Some algorithms, such as IVF, require a trained native library index. Training every new segment would be expensive, so OpenSearch trains a *model* once and uses it to initialize the native library index of each new segment. To create a model, call the [Train API]({{site.url}}{{site.baseurl}}/vector-search/api/knn#train-a-model) and pass in the source of the training data and the method definition of the model. After training completes, OpenSearch stores the model in a k-NN model system index. During indexing, OpenSearch reads the model from that index to initialize the segments.

To train a model, you first need an index containing training data. Training data can come from any `knn_vector` field that has a dimension matching the dimension of the model you want to create. Training data can be the same as the data you plan to index or come from a separate dataset. To create a training index, send the following request:

```json
PUT /train-index
{
  "settings": {
    "number_of_shards": 3,
    "number_of_replicas": 0
  },
  "mappings": {
    "properties": {
      "train-field": {
        "type": "knn_vector",
        "dimension": 4
      }
    }
  }
}
```
{% include copy-curl.html %}

Notice that `index.knn` is not set in the index settings. This ensures that you do not create native library indexes for this index.

Add data to the training index:

```json
POST _bulk
{ "index": { "_index": "train-index", "_id": "1" } }
{ "train-field": [1.5, 5.5, 4.5, 6.4]}
{ "index": { "_index": "train-index", "_id": "2" } }
{ "train-field": [2.5, 3.5, 5.6, 6.7]}
{ "index": { "_index": "train-index", "_id": "3" } }
{ "train-field": [4.5, 5.5, 6.7, 3.7]}
{ "index": { "_index": "train-index", "_id": "4" } }
{ "train-field": [1.5, 5.5, 4.5, 6.4]}
```
{% include copy-curl.html %}

After indexing the training data, call the Train API:

```json
POST /_plugins/_knn/models/my-model/_train
{
  "training_index": "train-index",
  "training_field": "train-field",
  "dimension": 4,
  "description": "My model description",
  "method": {
    "name": "ivf",
    "engine": "faiss",
    "parameters": {
      "encoder": {
        "name": "pq",
        "parameters": {
          "code_size": 2,
          "m": 2
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the model ID:

```json
{
  "model_id": "my-model"
}
```

This example trains successfully on four vectors only because it uses the default `nlist` of `4` and a `code_size` of `2`, which requires at least 2<sup>2</sup> = 4 training vectors. If you omit `code_size` or increase it, you need more training data. For example, omitting `code_size` requires more than 1,000 training vectors. For more information about the method parameters and the minimum number of training vectors, see [IVF training requirements]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-methods-engines/#ivf-training-requirements).

The Train API returns as soon as the training job starts. To check the job status, use the [Get Model API]({{site.url}}{{site.baseurl}}/vector-search/api/knn#get-a-model):

```json
GET /_plugins/_knn/models/my-model?filter_path=state
```
{% include copy-curl.html %}

While the model is being trained, the response contains the `training` state:

```json
{
  "state": "training"
}
```

After training completes, the model state changes to `created`. You can then create an index that uses the model to initialize its native library indexes:

```json
PUT /target-index
{
  "settings": {
    "number_of_shards": 3,
    "number_of_replicas": 1,
    "index.knn": true
  },
  "mappings": {
    "properties": {
      "target-field": {
        "type": "knn_vector",
        "model_id": "my-model"
      }
    }
  }
}
```
{% include copy-curl.html %}

Finally, add the documents that you want to search to the index:

```json
POST _bulk
{ "index": { "_index": "target-index", "_id": "1" } }
{ "target-field": [1.5, 5.5, 4.5, 6.4]}
{ "index": { "_index": "target-index", "_id": "2" } }
{ "target-field": [2.5, 3.5, 5.6, 6.7]}
{ "index": { "_index": "target-index", "_id": "3" } }
{ "target-field": [4.5, 5.5, 6.7, 3.7]}
{ "index": { "_index": "target-index", "_id": "4" } }
{ "target-field": [1.5, 5.5, 4.5, 6.4]}
```
{% include copy-curl.html %}

You can search the `target-field` field in the same way as any other `knn_vector` field.

The IVF method divides the vectors into `nlist` lists (default `4`) and, at search time, examines only `nprobes` lists in each shard. Because `nprobes` defaults to `1`, a search might return fewer than `k` results. To examine more lists, set `nprobes` in the `method_parameters` of the query. The following request examines all four lists in each shard:

```json
GET /target-index/_search
{
  "query": {
    "knn": {
      "target-field": {
        "vector": [2.5, 3.5, 5.6, 6.7],
        "k": 2,
        "method_parameters": {
          "nprobes": 4
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains three results, which is more than `k`:

```json
{
  "took": 20,
  "timed_out": false,
  "_shards": {
    "total": 3,
    "successful": 3,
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
        "_index": "target-index",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "target-field": [2.5, 3.5, 5.6, 6.7]
        }
      },
      {
        "_index": "target-index",
        "_id": "4",
        "_score": 0.1369863,
        "_source": {
          "target-field": [1.5, 5.5, 4.5, 6.4]
        }
      },
      {
        "_index": "target-index",
        "_id": "1",
        "_score": 0.1369863,
        "_source": {
          "target-field": [1.5, 5.5, 4.5, 6.4]
        }
      }
    ]
  }
}
```

The number of results exceeds `k` because `k` limits the results of each segment separately, and the coordinating node merges the results from all shards. For more information, see [Number of returned results](#number-of-returned-results).

Without `method_parameters`, the same query examines one list in each shard and returns only one result. For more information, see [Specifying method parameters in the query]({{site.url}}{{site.baseurl}}/query-dsl/specialized/k-nn/#specifying-method-parameters-in-the-query).
