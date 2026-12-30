---
layout: default
title: Search pipelines
nav_order: 10
parent: Modifying searches
has_children: true
has_toc: false
redirect_from:
  - /search-plugins/search-pipelines/
---

# Search pipelines

You can use _search pipelines_ to build new or reuse existing result rerankers, query rewriters, and other components that operate on queries or results. Search pipelines make it easier for you to process search queries and search results within OpenSearch. Moving some of your application functionality into an OpenSearch search pipeline reduces the overall complexity of your application. As part of a search pipeline, you specify a list of search processors that perform modular tasks. You can then add or reorder these processors to customize search results for your application.

When defined, a search pipeline is an ordered list of search processors that is integrated into OpenSearch. The pipeline shown in the following diagram intercepts a query, performs processing on the query, sends it to OpenSearch, intercepts the results, performs processing on the results, and returns them to the calling application.

![Search processor diagram]({{site.url}}{{site.baseurl}}/images/search-pipelines.png)

Both request and response processing for the pipeline are performed on the coordinating node, so there is no shard-level processing.
{: .note}

## Search processors

Search processors are classified by the execution phase in which they run:

- [Search request processors]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-processors/#search-request-processors): A _search request processor_ intercepts a search request (the query and the metadata passed in the request), performs an operation with or on the search request, and submits the search request to the index.
- [Search response processors]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-processors/#search-response-processors): A _search response processor_ intercepts a search response and search request (the query, results, and metadata passed in the request), performs an operation with or on the search response, and returns the search response.
- [Search phase results processors]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-processors/#search-phase-results-processors): A _search phase results processor_ runs between search phases at the coordinating node level. It intercepts the results retrieved from one search phase and transforms them before passing them to the next search phase.

## Example

To create a search pipeline, send a request to the search pipeline endpoint and specify an ordered list of processors. The processors run in the order in which they are listed:

```json
PUT /_search/pipeline/my_pipeline
{
  "request_processors": [
    {
      "filter_query" : {
        "tag" : "tag1",
        "description" : "This processor returns only publicly visible documents",
        "query" : {
          "term": {
            "visibility": "public"
          }
        }
      }
    }
  ],
  "response_processors": [
    {
      "rename_field": {
        "field": "message",
        "target_field": "notification"
      }
    }
  ]
}
```
{% include copy-curl.html %}

For more information about creating and updating a search pipeline, see [Creating a search pipeline]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/creating-search-pipeline/).

To use a pipeline with a query, specify the pipeline name in the `search_pipeline` query parameter:

```json
GET /my-index/_search?search_pipeline=my_pipeline
```
{% include copy-curl.html %}

You can also use a temporary pipeline in a request or set a default pipeline for an index. For more information, see [Using a search pipeline]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/using-search-pipeline/).

For information about retrieving the details of an existing search pipeline, see [Retrieving search pipelines]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/retrieving-search-pipeline/).

For information about troubleshooting search pipelines, see [Debugging a search pipeline]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/debugging-search-pipeline/).

For information about deleting a search pipeline, see [Deleting search pipelines]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/deleting-search-pipeline/).

## User-defined and system-generated processors

The processors that you configure in a search pipeline, as in the preceding [example](#example), are called _user-defined processors_. For a list of all user-defined processors, see [User-defined search processors]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-processors/).

OpenSearch can also create processors automatically when a search request uses certain features. These system-generated processors run before or after the user-defined processors in the pipeline. For more information, see [Automatic processing based on the request]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/automatic-processing/).

Plugins can also provide index-aware search request processors, which run after the pipeline's request processors and change the request based on the mappings of the target indexes. For more information, see [Automatic processing based on index mappings]({{site.url}}{{site.baseurl}}/search-plugins/modifying-searches/automatic-processing-index-mappings/).

## Search pipeline metrics

For information about retrieving search pipeline statistics, see [Search pipeline metrics]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/search-pipeline-metrics/).