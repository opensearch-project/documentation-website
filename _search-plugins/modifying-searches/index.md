---
layout: default
title: Modifying searches
nav_order: 60
has_children: true
has_toc: false
---

# Modifying searches

OpenSearch can transform search requests before they run and search responses before they are returned. Use these transformations to rewrite queries, rerank results, add machine learning (ML) inference, or reshape the response without changing your application code. Transformations are performed by _search processors_, which OpenSearch runs in the following ways:

- [Search pipelines](#search-pipelines): You define an ordered list of processors and apply it to search requests.
- [Automatic processing based on the request](#automatic-processing-based-on-the-request): OpenSearch adds processors to a search request when the request uses a feature that requires them.
- [Automatic processing based on index mappings](#automatic-processing-based-on-index-mappings): A plugin changes a search request based on the mappings of the indexes that the request targets.

## Search pipelines

A _search pipeline_ is a named, ordered list of search processors that you create and configure. You can apply a pipeline to an individual search request, define a temporary pipeline in the request body, or set a default pipeline for an index. Use search pipelines when you want to control the processors to run and their order and parameters.

For more information, see [Search pipelines]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/). For a list of the processors you can add to a pipeline, see [User-defined search processors]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-processors/).

## Automatic processing based on the request

Some search features require processing that OpenSearch performs on your behalf. When a search request uses one of these features, OpenSearch generates the required processor and runs it before or after any processors defined in the search pipeline. For example, when a request includes the `mmr` parameter, OpenSearch oversamples the results and reranks them using maximal marginal relevance (MMR). You enable these processors using a cluster setting but don't configure them in a pipeline.

For more information, see [Automatic processing based on the request]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/automatic-processing/).

## Automatic processing based on index mappings

Some plugins provide _index-aware search request processors_, which change a search request based on how each target index maps the fields in the request. Because these processors run after OpenSearch resolves aliases and wildcards to concrete indexes, they can make a different decision for each index in a multi-index search. For example, a plugin can rewrite a `match` query on a field that one index maps as a `semantic` field while leaving the query unchanged for other indexes. You don't configure these processors in a pipeline, and they run regardless of the search pipeline the request uses.

For more information, see [Automatic processing based on index mappings]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/automatic-processing-index-mappings/).
