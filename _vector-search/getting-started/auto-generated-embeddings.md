---
layout: default
title: Generating embeddings automatically
parent: Getting started
nav_order: 30
---

# Generating embeddings automatically

OpenSearch can generate vector embeddings for you. You configure an embedding model and an ingest pipeline, and OpenSearch converts text to vectors when you ingest documents and when you run queries.

## Prerequisites

For this simple setup, you'll use an OpenSearch-provided machine learning (ML) model and a cluster with no dedicated ML nodes. To ensure that this basic local setup works, send the following request to update ML-related cluster settings:

```json
PUT _cluster/settings
{
  "persistent": {
    "plugins.ml_commons.only_run_on_ml_node": "false",
    "plugins.ml_commons.native_memory_threshold": "99"
  }
}
```
{% include copy-curl.html %}

### Choose an ML model

Generating embeddings automatically requires a language model that converts text to embeddings both at ingestion time and at query time.

When selecting a model, you have the following options:

- Use a pretrained model provided by OpenSearch. For more information, see [OpenSearch-provided pretrained models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/pretrained-models/).

- Upload your own model to OpenSearch. For more information, see [Custom local models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/custom-local-models/).

- Connect to a foundation model hosted on an external platform. For more information, see [Connecting to remote models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/index/).

In this example, you'll use the `msmarco-distilbert-base-tas-b` model, a [DistilBERT](https://huggingface.co/docs/transformers/model_doc/distilbert)-based model from Hugging Face that is one of the [pretrained models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/pretrained-models/#sentence-transformers) available in OpenSearch. For more information, see [Integrating ML models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/integrating-ml-models/).

Take note of the dimensionality of the model because you'll need it when you create a vector index. The `msmarco-distilbert-base-tas-b` model generates 768-dimensional embeddings.
{: .important}

Text embedding models have a maximum input length, typically 512 tokens for BERT-based models. If a document exceeds this limit, the text is truncated, and the truncated content is not represented in the embedding. As a result, a search may not return a document if its relevant content was truncated. To avoid this, split long documents into shorter passages before generating embeddings. For more information, see [Text chunking]({{site.url}}{{site.baseurl}}/vector-search/ingesting-data/text-chunking/).
{: .warning}

## Step 1: Register and deploy the model

To register and deploy the model, send the following request:

```json
POST /_plugins/_ml/models/_register?deploy=true
{
  "name": "huggingface/sentence-transformers/msmarco-distilbert-base-tas-b",
  "version": "1.0.3",
  "model_format": "TORCH_SCRIPT"
}
```
{% include copy-curl.html %}

Registering a model is an asynchronous task. OpenSearch returns a task ID for this task:

```json
{
  "task_id": "LZfiPKIBK1VLdC00DBXK",
  "status": "CREATED"
}
```

To check the status of the task, use the [Get ML Task API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/tasks-apis/get-task/):

```json
GET /_plugins/_ml/tasks/LZfiPKIBK1VLdC00DBXK
```
{% include copy-curl.html %}

When the task completes, its `state` changes to `COMPLETED`, and the response contains the ID of the registered model:

```json
{
  "model_id": "MJfiPKIBK1VLdC00DhVE",
  "task_type": "REGISTER_MODEL",
  "function_name": "TEXT_EMBEDDING",
  "state": "COMPLETED",
  "worker_node": [
    "6It0uQ1AR06IDC4nMstPQw"
  ],
  "create_time": 1796317777096,
  "last_update_time": 1796317838118,
  "is_async": true
}
```

You'll need the model ID in the following steps.

The register task completes before the model finishes deploying. Before you continue, check the model state using the [Get Model API]({{site.url}}{{site.baseurl}}/ml-commons-plugin/api/model-apis/get-model/):

```json
GET /_plugins/_ml/models/MJfiPKIBK1VLdC00DhVE
```
{% include copy-curl.html %}

Continue to the next step after the `model_state` in the response changes from `DEPLOYING` to `DEPLOYED`. If you ingest documents before the model is deployed, the ingest request fails.

## Step 2: Create an ingest pipeline

Create an [ingest pipeline]({{site.url}}{{site.baseurl}}/api-reference/ingest-apis/index/) that contains a `text_embedding` processor. A processor transforms document fields before the documents are stored in an index. The `text_embedding` processor generates vector embeddings from text. In the processor, provide the `model_id` of the model you deployed in the previous step and a `field_map`. The `field_map` maps the field containing the text (`passage`) to the field in which to store the embeddings (`passage_embedding`):

```json
PUT /_ingest/pipeline/nlp-ingest-pipeline
{
  "description": "An NLP ingest pipeline",
  "processors": [
    {
      "text_embedding": {
        "model_id": "MJfiPKIBK1VLdC00DhVE",
        "field_map": {
          "passage": "passage_embedding"
        }
      }
    }
  ]
}
```
{% include copy-curl.html %}

## Step 3: Create a vector index

Create a vector index by setting `index.knn` to `true`. In the index, the `passage` field contains an image description, and the [`knn_vector`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-vector/) field named `passage_embedding` contains the vector embedding of the text. The vector field `dimension` must match the dimensionality of the model you deployed in Step 1. Set the `space_type` to the similarity function that the model is trained for. The `msmarco-distilbert-base-tas-b` model is trained for inner product similarity, so use `innerproduct`. Additionally, set the default ingest pipeline to the `nlp-ingest-pipeline` you created in the previous step:

```json
PUT /my-nlp-index
{
  "settings": {
    "index.knn": true,
    "default_pipeline": "nlp-ingest-pipeline"
  },
  "mappings": {
    "properties": {
      "passage_embedding": {
        "type": "knn_vector",
        "dimension": 768,
        "space_type": "innerproduct"
      },
      "passage": {
        "type": "text"
      }
    }
  }
}
```
{% include copy-curl.html %}

## Step 4: Ingest documents into the index

Ingest several sample documents into the index. The sample data is taken from the [Flickr image dataset](https://www.kaggle.com/datasets/hsankesara/flickr-image-dataset). Each document contains a `passage` field corresponding to the image description. When you ingest a document, the default ingest pipeline generates an embedding from the `passage` field and stores it in the `passage_embedding` field:

```json
PUT /my-nlp-index/_doc/1
{
  "passage": "A man who is riding a wild horse in the rodeo is very near to falling off ."
}
```
{% include copy-curl.html %}

```json
PUT /my-nlp-index/_doc/2
{
  "passage": "A rodeo cowboy , wearing a cowboy hat , is being thrown off of a wild white horse ."
}
```
{% include copy-curl.html %}

```json
PUT /my-nlp-index/_doc/3
{
  "passage": "People line the stands which advertise Freemont 's orthopedics , a cowboy rides a light brown bucking bronco ."
}
```
{% include copy-curl.html %}

## Step 5: Search the data

To run a semantic search, use a `neural` query. Provide the query text and the ID of the model you used at ingestion time so that OpenSearch generates the query embedding using the same model:

```json
GET /my-nlp-index/_search
{
  "_source": {
    "excludes": [
      "passage_embedding"
    ]
  },
  "query": {
    "neural": {
      "passage_embedding": {
        "query_text": "wild west",
        "model_id": "MJfiPKIBK1VLdC00DhVE",
        "k": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents:

```json
{
  "took": 200,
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
    "max_score": 90.61972,
    "hits": [
      {
        "_index": "my-nlp-index",
        "_id": "1",
        "_score": 90.61972,
        "_source": {
          "passage": "A man who is riding a wild horse in the rodeo is very near to falling off ."
        }
      },
      {
        "_index": "my-nlp-index",
        "_id": "2",
        "_score": 89.07708,
        "_source": {
          "passage": "A rodeo cowboy , wearing a cowboy hat , is being thrown off of a wild white horse ."
        }
      },
      {
        "_index": "my-nlp-index",
        "_id": "3",
        "_score": 85.137886,
        "_source": {
          "passage": "People line the stands which advertise Freemont 's orthopedics , a cowboy rides a light brown bucking bronco ."
        }
      }
    ]
  }
}
```

To deploy an externally hosted model in one step, you can use a [model deployment workflow template]({{site.url}}{{site.baseurl}}/vector-search/ai-search/workflows/workflow-templates/#model-deployment-templates). To create the ingest pipeline and index in one step, you can use the [semantic search workflow template]({{site.url}}{{site.baseurl}}/vector-search/ai-search/workflows/workflow-templates/#semantic-search).
{: .tip}

## Next steps

- See [Getting started with semantic and hybrid search]({{site.url}}{{site.baseurl}}/tutorials/vector-search/neural-search-tutorial/) to learn about configuring semantic and hybrid search.
- See [AI search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/) to learn about the supported types of AI search.