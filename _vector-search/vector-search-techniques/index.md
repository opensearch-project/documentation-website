---
layout: default
title: Vector search techniques
nav_order: 15
has_children: true
has_toc: false
redirect_from:
  - /search-plugins/knn/
  - /search-plugins/knn/index/ 
  - /vector-search/vector-search-techniques/     
---

# Vector search techniques

OpenSearch implements vector search as *k-nearest neighbors*, or *k-NN*, search. k-NN search finds the k neighbors closest to a query point across an index of vectors. To determine the neighbors, you can specify the space (the distance function) used to measure the distance between points.

OpenSearch supports the following methods for obtaining the k-nearest neighbors from an index of vectors:

- [Approximate search]({{site.url}}{{site.baseurl}}/vector-search/vector-search-techniques/approximate-knn/) (approximate k-NN, or ANN): Returns approximate nearest neighbors to the query vector. Approximate search algorithms trade some indexing speed and search accuracy for lower latency, a smaller memory footprint, and better scalability. For most use cases, approximate search is the best option.

- Exact search: A brute-force, exact k-NN search of vector fields. OpenSearch supports the following types of exact search:
  - [Exact search with a scoring script]({{site.url}}{{site.baseurl}}/vector-search/vector-search-techniques/knn-score-script/): Using a scoring script, you can apply a filter to an index before running the nearest neighbor search.
  - [Painless extensions]({{site.url}}{{site.baseurl}}/vector-search/vector-search-techniques/painless-functions/): Adds the distance functions as Painless extensions that you can use in more complex combinations. You can use this method to perform a brute-force, exact vector search of an index, which also supports pre-filtering.

In general, you should choose the ANN method for larger datasets because it scales significantly better. For smaller datasets, where you may want to apply a filter, you should choose the scoring script approach. If you have a more complex use case in which you need to use a distance function as part of the scoring method, you should use the Painless scripting approach.

## Approximate search

OpenSearch supports multiple backend algorithms (_methods_) and libraries for implementing these algorithms (_engines_). If you don't specify a method or engine in the field mapping, OpenSearch selects them based on the field's compression level. For more information, see [Methods and engines]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-methods-engines/).

The [`opensearch-jvector` plugin]({{site.url}}{{site.baseurl}}/install-and-configure/additional-plugins/opensearch-jvector/) provides an additional `jvector` engine with the `disk_ann` method. The plugin isn't part of any OpenSearch distribution and can't be installed alongside `opensearch-knn`.

## Using sparse vectors

_Neural sparse search_ uses sparse embedding models and inverted indexes, so its search latency is similar to that of BM25 and it requires less memory and CPU than dense vector search. A sparse embedding is a list of token-weight pairs, which OpenSearch stores in a `rank_features` or `sparse_vector` field. This approach combines the efficiency of lexical search with the semantic understanding of neural networks. OpenSearch supports both automatic embedding generation through ingest pipelines and direct sparse vector ingestion. For more information, see [Neural sparse search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/neural-sparse-search/).

## Combining multiple search techniques

_Hybrid search_ combines multiple search techniques, such as keyword search and vector-based semantic search, in one query. A search pipeline normalizes the scores returned by each subquery and combines them into a single ranked list of results. This approach is useful for queries in which both semantic understanding and exact matching are important. Hybrid queries also support post-filtering and aggregations. For more information, see [Hybrid search]({{site.url}}{{site.baseurl}}/vector-search/ai-search/hybrid-search/).
