---
layout: default
title: Neural sparse search
parent: AI search
nav_order: 50
has_children: true
redirect_from:
  - /search-plugins/neural-sparse-search/
  - /search-plugins/sparse-search/
---

# Neural sparse search
Introduced 2.11
{: .label .label-purple }

Neural sparse search uses sparse embedding models to represent text as sparse vectors. A sparse vector is a list of `token: weight` pairs, in which each token is a term from the model's vocabulary and each weight represents the importance of that term in the text. OpenSearch stores sparse vectors in a [`rank_features`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/rank/) field and searches them using an inverted index, the same data structure used for BM25 keyword search. As a result, neural sparse search uses less memory and CPU than [semantic search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/semantic-search/), which stores dense vectors and runs k-NN search.

To further improve search relevance, you can combine neural sparse search with semantic search using a [hybrid query]({{site.url}}{{site.baseurl}}/query-dsl/compound/hybrid/). For more information, see [Hybrid search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/).

## Configuring neural sparse search

You can configure neural sparse search in one of the following ways:

- Generate sparse vector embeddings automatically. Configure an ingest pipeline that generates sparse vector embeddings from document text at ingestion time. At search time, provide plain text, which OpenSearch converts into a sparse vector. For setup steps, see [Generating sparse vector embeddings automatically]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-with-pipelines/).
- Ingest raw sparse vectors and search using sparse vectors directly. For setup steps, see [Neural sparse search using raw vectors]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-with-raw-vectors/).

To use your own sparse encoding or tokenizer model at search time, see [Using custom configurations for neural sparse search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-custom/).

To split long text into passages before generating embeddings, use the `text_chunking` ingest processor. For more information, see [Text chunking]({{site.url}}{{site.baseurl}}/vector-search/ingesting-data/text-chunking/).

## Accelerating neural sparse search

To reduce search latency, create a search pipeline containing a `neural_sparse_two_phase_processor`. The processor splits the query tokens into high-weight and low-weight tokens. OpenSearch first scores documents using the high-weight tokens and selects the top documents. Then OpenSearch rescores these top documents using the low-weight tokens.

To create a search pipeline containing a two-phase processor, send the following request:

```json
PUT /_search/pipeline/two_phase_search_pipeline
{
  "request_processors": [
    {
      "neural_sparse_two_phase_processor": {
        "tag": "neural-sparse",
        "description": "Creates a two-phase processor for neural sparse search."
      }
    }
  ]
}
```
{% include copy-curl.html %}

Then set the pipeline as the default search pipeline for your index:

```json
PUT /my-nlp-index/_settings 
{
  "index.search.default_pipeline" : "two_phase_search_pipeline"
}
```
{% include copy-curl.html %}

The two-phase processor works with `rank_features` fields only. OpenSearch rejects a search that applies the processor to a `sparse_vector` field, which is the field type used by neural sparse ANN search. For information about the processor parameters, see [Neural sparse query two-phase processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/neural-sparse-query-two-phase-processor/).

## Neural sparse ANN search
**Introduced 3.3**
{: .label .label-purple }

Neural sparse approximate nearest neighbor (ANN) search stores sparse vectors in a `sparse_vector` field and uses approximate search to reduce query latency on large datasets while maintaining high recall (greater than 0.9). For more information, see [Neural sparse ANN search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-ann/).

You can choose between two engines for a `sparse_vector` field: the Lucene engine, which is the default, and the native engine. You select the engine in the field mapping, and the query syntax is the same for both. For more information, see [Engines]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-ann/#engines).

## Further reading

- Learn more about how sparse encoding models work and explore OpenSearch neural sparse search benchmarks in [Improving document retrieval with sparse semantic encoders](https://opensearch.org/blog/improving-document-retrieval-with-sparse-semantic-encoders/).
- Learn the fundamentals of neural sparse search and its efficiency in [A deep dive into faster semantic sparse retrieval in OpenSearch 2.12](https://opensearch.org/blog/A-deep-dive-into-faster-semantic-sparse-retrieval-in-OS-2.12/).
- To learn how to build AI search applications, see the [vector search tutorials]({{site.url}}{{site.baseurl}}/tutorials/vector-search/).
