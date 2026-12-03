---
layout: default
title: Vector search basics
parent: Getting started
nav_order: 10
---

# Vector search basics

_Vector search_, also known as _similarity search_ or _nearest neighbor search_, is a technique for finding items that are most similar to a given input. Use cases include semantic search to understand user intent, recommendations (for example, an "other songs you might like" feature in a music application), image recognition, and fraud detection. For more background information about vector search, see [Nearest neighbor search](https://en.wikipedia.org/wiki/Nearest_neighbor_search).

## Vector embeddings

Unlike traditional search methods that rely on exact keyword matches, vector search uses _vector embeddings_---numerical representations of data such as text, images, or audio. These embeddings are stored as multi-dimensional vectors, capturing deeper patterns and similarities in meaning, context, or structure. For example, a large language model (LLM) can create vector embeddings from input text, as shown in the following image.

![Generating embeddings from text]({{site.url}}{{site.baseurl}}/images/vector-search/embeddings.png)

## Similarity search

A vector embedding is a vector in a high-dimensional space. Its position and orientation capture meaningful relationships between objects. Vector search finds the most similar results by comparing a query vector to stored vectors and returning the closest matches. OpenSearch uses the [k-nearest neighbors (k-NN) algorithm](https://en.wikipedia.org/wiki/K-nearest_neighbors_algorithm) to identify the most similar vectors, measuring similarity as the distance between vectors in this high-dimensional space.

In the following image, the vectors for `Wild West` and `Broncos` are closer to each other, while both are far from `Basketball`, reflecting their semantic differences.

![Similarity search]({{site.url}}{{site.baseurl}}/images/vector-search/vector-similarity.jpg){: width="400px"}

To learn more about the types of vector search that OpenSearch supports, see [Vector search techniques]({{site.url}}{{site.baseurl}}/vector-search/vector-search-techniques/).

## Calculating similarity

Vector similarity measures how close two vectors are in a multi-dimensional space, which OpenSearch uses to find nearest neighbors and rank results by relevance. OpenSearch supports the following distance metrics (_spaces_) for calculating vector similarity.

| Space type | Distance metric | Description |
| :--- | :--- | :--- |
| `l1` | L1 (Manhattan distance) | Sums the absolute differences between vector components. |
| `l2` | L2 (Euclidean distance) | Calculates the square root of the sum of squared differences, so it is sensitive to vector magnitude. |
| `linf` | L∞ (Chebyshev distance) | Uses only the maximum absolute difference between corresponding vector elements. |
| `cosinesimil` | Cosine similarity | Measures the angle between vectors, so it depends on vector direction but not magnitude. |
| `innerproduct` | Inner product | Calculates the dot product of the vectors. |
| `hamming` | Hamming distance | Counts the bits that differ between two binary vectors (`knn_vector` fields with a `binary` data type). |
| `hammingbit` | Hamming distance | Counts the bits that differ between values stored in `binary` or `long` fields. Available only for [exact search using a scoring script]({{site.url}}{{site.baseurl}}/vector-search/vector-search-techniques/knn-score-script/). |

For more information about distance metrics, see [Spaces]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/knn-spaces/).

## Next steps

- [Preparing vectors]({{site.url}}{{site.baseurl}}/vector-search/getting-started/vector-search-options/)