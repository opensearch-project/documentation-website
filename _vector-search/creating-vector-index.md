---
layout: default
title: Creating a vector index
nav_order: 20
redirect_from:
  - /vector-search/creating-a-vector-db/
  - /search-plugins/knn/knn-index/
---

# Creating a vector index

A vector index stores vectors in `knn_vector` fields so that you can run vector search on them. All vector indexes share the same core configuration. The remaining configuration depends on whether you ingest vectors that you generate yourself or let OpenSearch generate embeddings from your data during ingestion.

Before you start, review the options for generating embeddings to help you decide on the option suitable for your use case. For more information, see [Preparing vectors]({{site.url}}{{site.baseurl}}/vector-search/getting-started/vector-search-options/).
{: .tip}

## Basic vector index

To create a vector index, set the `index.knn` setting to `true` in the index `settings` and define a `knn_vector` field:

```json
PUT /test-index
{
  "settings": {
    "index.knn": true
  },
  "mappings": {
    "properties": {
      "my_vector": {
        "type": "knn_vector",
        "dimension": 3,
        "space_type": "l2",
        "compression_level": "32x",
        "method": {
          "name": "hnsw"
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The preceding request configures the following elements of a vector index:

1. The `index.knn` index setting enables k-nearest neighbors (k-NN) search for the index.
1. The `knn_vector` field stores the vector data. By default, a `knn_vector` field stores float vectors. To reduce storage, you can set the field's `data_type` to `half_float`, `byte`, or `binary`. For more information, see [k-NN vector]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/).
1. The `dimension` parameter must match the number of dimensions in the vectors that you ingest.
1. The optional `space_type` parameter specifies the distance metric for similarity comparisons, such as `l2` (Euclidean distance) or `cosinesimil`. For more information, see [Spaces]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-spaces/).
1. The optional `compression_level` parameter reduces the memory that the vectors use. For more information, see [Optimizing vector storage]({{site.url}}{{site.baseurl}}/vector-search/optimizing-storage/).
1. The optional `method` parameter specifies the indexing algorithm, such as HNSW or IVF. This is an advanced setting. For more information, see [Methods and engines]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-methods-engines/).

## Implementation options

Based on how you generate vectors, choose one of the following implementation options:

- [Store raw vectors or embeddings generated outside of OpenSearch](#storing-raw-vectors-or-embeddings-generated-outside-of-opensearch): Ingest pregenerated embeddings or raw vectors into your index for raw vector search.
- [Convert data to embeddings during ingestion](#converting-data-to-embeddings-during-ingestion): Ingest text that will be converted into vector embeddings in OpenSearch in order to perform semantic search using machine learning (ML) models.

The following table summarizes key index configuration differences for the supported use cases.

| Option | Vector field type | Ingest pipeline | Transformation | Use case |
| :--- | :--- | :--- | :--- | :--- |
| Store raw vectors or embeddings generated outside of OpenSearch | [`knn_vector`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/) | Not required | Direct ingestion | Raw vector search |
| Convert data to embeddings during ingestion | [`knn_vector`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/) | Required | Auto-generated vectors | AI search. Generating embeddings in OpenSearch reduces the data preprocessing that you need to perform. |

## Storing raw vectors or embeddings generated outside of OpenSearch

To ingest raw vectors into an index, configure a vector field (in this request, `my_vector`) and specify its `dimension`:

```json
PUT /my-raw-vector-index
{
  "settings": {
    "index.knn": true
  },
  "mappings": {
    "properties": {
      "my_vector": {
        "type": "knn_vector",
        "dimension": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

## Converting data to embeddings during ingestion

To automatically generate embeddings during ingestion, configure an [ingest pipeline]({{site.url}}{{site.baseurl}}/ingest-pipelines/) containing the model ID of the embedding model. For more information about configuring a model, see [Integrating ML models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/integrating-ml-models/).

Specify the `field_map` to define the source field for input text and the target field for storing embeddings. In this example, text from the `input_text` field is converted into embeddings and stored in `output_embedding`:

```json
PUT /_ingest/pipeline/auto-embed-pipeline
{
  "description": "AI search ingest pipeline that automatically converts text to embeddings",
  "processors": [
    {
      "text_embedding": {
        "model_id": "<model_id>",
        "field_map": {
          "input_text": "output_embedding"
        }
      }
    }
  ]
}
```
{% include copy-curl.html %}

For more information, see [Text embedding processor]({{site.url}}{{site.baseurl}}/ingest-pipelines/processors/text-embedding/).

When creating an index, specify the pipeline as the `default_pipeline`. Set the `dimension` parameter to the number of dimensions in the embeddings that the model generates. The following example uses a model that generates 768-dimensional embeddings:

```json
PUT /my-ai-search-index
{
  "settings": {
    "index.knn": true,
    "default_pipeline": "auto-embed-pipeline"
  },
  "mappings": {
    "properties": {
      "input_text": {
        "type": "text"
      },
      "output_embedding": {
        "type": "knn_vector",
        "dimension": 768
      }
    }
  }
}
```
{% include copy-curl.html %}

## Working with sparse vectors

OpenSearch also supports sparse vectors, which you store in `rank_features` or `sparse_vector` fields. For more information, see [Neural sparse search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-search/).

## Next steps

- [Ingesting data into a vector index]({{site.url}}{{site.baseurl}}/vector-search/ingesting-data/)
- [k-NN vector]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/)
- [Methods and engines]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-methods-engines/)