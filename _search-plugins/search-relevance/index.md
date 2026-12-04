---
layout: default
title: Optimizing search quality
nav_order: 75
has_children: true
has_toc: false
redirect_from:
  - /search-plugins/search-relevance/
---

# Optimizing search quality

_Search quality_ refers to how well search results match user intent and expectations. OpenSearch provides features and tools that help you measure, analyze, and improve the quality of your search results.

OpenSearch offers the following features to help you optimize search quality:

- [User Behavior Insights (UBI)]({{site.url}}{{site.baseurl}}/search-plugins/ubi/): Capture and analyze user behavior data to understand how users interact with search results and identify areas for improvement.
- [Search Relevance Workbench]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/using-search-relevance-workbench/): Compare search results, evaluate search quality against judgment lists, and find the best parameters for hybrid search.
- [Relevance agent]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/relevance-agent/): Diagnose and resolve search relevance issues through a natural language conversation in OpenSearch Dashboards. The relevance agent is an experimental feature.
- [Query rewriting]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/query-rewriting/): Transform user queries before they run, using template queries or the Querqy community plugin.
- [Learning to Rank (LTR)]({{site.url}}{{site.baseurl}}/search-plugins/ltr/): Use machine learning models trained on behavioral data to improve the ranking of search results.
- [Reranking search results]({{site.url}}{{site.baseurl}}/search-plugins/search-relevance/reranking-search-results/): Reorder search results using machine learning models or document fields.

## Search quality workflow

A typical workflow for improving search quality includes the following steps:

1. Collect user behavior and interaction data using UBI.
1. Analyze user behavior patterns to identify search quality issues.
1. Test different search approaches using Search Relevance Workbench.
1. Train LTR models using behavioral data to improve ranking.
1. Apply query rewriting to improve query understanding.
1. Apply reranking to further optimize results.
1. Continuously monitor and evaluate search quality.

## Related documentation

- [Reranking search results tutorials]({{site.url}}{{site.baseurl}}/tutorials/reranking/)
