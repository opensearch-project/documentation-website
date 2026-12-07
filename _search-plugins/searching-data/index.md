---
layout: default
title: Customizing search results
nav_order: 15
has_children: true
has_toc: false
redirect_from:
  - /opensearch/ux/
  - /search-plugins/searching-data/
  - /search-plugins/search-options/
---

# Customizing search results

OpenSearch provides fundamental search capabilities and options that form the foundation of most search applications. These features work with all search types, including keyword, vector, and AI search.

## Pagination

Use the following features to access results across large result sets:

- [Paginate results]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/paginate/): Separate search results into pages.
- [Point in Time]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/point-in-time/): Run different queries against a dataset that is fixed in time.

## Sort and filter

Use the following features to refine results:

- [Sort results]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/sort/): Sort results by one or more fields, the relevance score, or a script.
- [Filter results]({{site.url}}{{site.baseurl}}/search-plugins/filter-search/): Filter search results based on specific criteria.

## Result processing

Use the following features to control which data is returned and how it's organized:

- [Collapse results]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/collapse-search/): Group search results by a field value and return only the top document in each group.
- [Retrieve specific fields]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/retrieve-specific-fields/): Retrieve only the specific fields you need.
- [Retrieve inner hits]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/inner-hits/): Retrieve underlying hits in nested and parent-join objects.

## Result formatting

Use the following feature to customize how search results are presented:

- [Highlight query matches]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/highlight/): Highlight the parts of fields that match the query.

## Query enhancement

Use the following features to suggest search terms and corrections to users:

- [Autocomplete functionality]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/autocomplete/): Suggest phrases as the user types.
- [Did-you-mean functionality]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/did-you-mean/): Suggest corrections for misspelled words and phrases.
