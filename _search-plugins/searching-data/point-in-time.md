---
layout: default
title: Point in Time
parent: Customizing search results
nav_order: 20
redirect_from:
  - /opensearch/point-in-time/
  - /search-plugins/point-in-time/
---

# Point in Time

Point in Time (PIT) lets you run different queries against a dataset that is fixed in time.

Normally, if you run a query on an index multiple times, the same query may return different results because documents are continually indexed, updated, and deleted. If you need to run a query against the same data, you can preserve the state of that data by creating a PIT. The main use of the PIT feature is to couple it with the `search_after` functionality for deep pagination of search results.

## Paginating search results

Besides the PIT functionality, there are three ways to [paginate search results]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/paginate/) in OpenSearch: using the scroll operation, specifying `from` and `size` parameters for your search, and using the `search_after` parameter. However, all three have limitations:

- The scroll search results are frozen at the moment of the request, but they are bound to a particular query. Additionally, scroll can only move forward in the search, so if a request for a page fails, the subsequent request skips that page and returns the following one.
- If you specify the `from` and `size` parameters for your search, the search results are not frozen in time, so they may be inconsistent because of documents being indexed or deleted. The `from` and `size` parameters are not recommended for deep pagination because every page request requires processing of all results and filtering them for the requested page.
- The `search_after` search results are not frozen in time, so they may be inconsistent because of concurrent document indexing or deletion.

The PIT functionality does not have the limitations of other pagination methods, because PIT search is not bound to a query, and it supports consistent pagination going forward and backward. If you have looked at page one of your results and are now on page two, you will see the same page one if you go back.

## PIT search

PIT search has the same capabilities as regular search, except PIT search acts on an older dataset, while a regular search acts on a live dataset. PIT search is not bound to a query, so you can run different queries on the same dataset, which is frozen in time.

You can use the [Create PIT API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/#create-a-pit) to create a PIT. When you create a PIT for a set of indexes, OpenSearch locks a set of segments for those indexes, freezing them in time. On a lower level, none of the resources required for this PIT are modified or deleted. If the segments that are part of a PIT are merged, OpenSearch retains a copy of those segments until the PIT expires, as specified by the `keep_alive` parameter.

The create PIT operation returns a PIT ID, which you can use to run multiple queries on the frozen dataset. Even though the indexes continue to ingest data and modify or delete documents, the PIT references the data that has not changed since the PIT creation. A search with a PIT ID runs on the indexes for which the PIT was created, so don't specify indexes in the search request path. OpenSearch rejects a PIT search that specifies indexes. A search with a PIT ID produces exactly the same result when you run it multiple times.

In case of a cluster or node failure, all PIT data is lost.
{: .note}

### PIT in SQL

The [SQL plugin]({{site.url}}{{site.baseurl}}/sql-and-ppl/) uses PIT internally to paginate SQL query results. For more information, see [Paginating results]({{site.url}}{{site.baseurl}}/sql-and-ppl/sql-and-ppl-api/#paginating-results).

## Pagination with PIT and search_after

When you run a query with a PIT ID, you can use the `search_after` parameter to retrieve the next page of results. This gives you control over the order of documents in the pages of results.

For example, create an index of customer orders. Map the `order_id` field as `keyword` so that you can sort by it:

```json
PUT /customer-orders
{
  "mappings": {
    "properties": {
      "order_id": { "type": "keyword" },
      "customer_id": { "type": "keyword" },
      "status": { "type": "keyword" },
      "total": { "type": "double" },
      "@timestamp": { "type": "date" }
    }
  }
}
```
{% include copy-curl.html %}

Index five orders. Two of the orders have the same timestamp:

```json
POST /_bulk
{ "index": { "_index": "customer-orders" } }
{ "order_id": "ord-1001", "customer_id": "c-17", "status": "shipped", "total": 42.50, "@timestamp": "2026-11-02T09:15:00Z" }
{ "index": { "_index": "customer-orders" } }
{ "order_id": "ord-1002", "customer_id": "c-17", "status": "shipped", "total": 18.00, "@timestamp": "2026-11-03T14:40:00Z" }
{ "index": { "_index": "customer-orders" } }
{ "order_id": "ord-1003", "customer_id": "c-22", "status": "shipped", "total": 73.25, "@timestamp": "2026-11-03T14:40:00Z" }
{ "index": { "_index": "customer-orders" } }
{ "order_id": "ord-1004", "customer_id": "c-31", "status": "pending", "total": 9.99, "@timestamp": "2026-11-04T08:05:00Z" }
{ "index": { "_index": "customer-orders" } }
{ "order_id": "ord-1005", "customer_id": "c-22", "status": "shipped", "total": 120.00, "@timestamp": "2026-11-05T17:30:00Z" }
```
{% include copy-curl.html %}

Create a PIT for the index that you want to search. The `keep_alive` query parameter specifies how long the PIT is kept:

```json
POST /customer-orders/_search/point_in_time?keep_alive=10m
```
{% include copy-curl.html %}

The response contains the PIT ID:

```json
{
  "pit_id": "p5y9QQEPY3VzdG9tZXItb3JkZXJzFkdyU2hvdkJIU0VpVWU5N3doNkdBQXcAFjZJdDB1UTFBUjA2SURDNG5Nc3RQUXcAAAAAAAAAEPIWUnhUcXRiZEJUdi1GaWNqUGFrZXpDZwEWR3JTaG92QkhTRWlVZTk3d2g2R0FBdwAA",
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "creation_time": 1796392047847
}
```

Run a search query using the PIT ID. Specify a `sort` array, and include a field that contains a unique value for each document as the last sort field so that documents with the same timestamp are returned in a consistent order. The following request returns the first page of shipped orders, sorted by timestamp:

```json
GET /_search
{
  "size": 2,
  "query": {
    "term": {
      "status": "shipped"
    }
  },
  "pit": {
    "id": "p5y9QQEPY3VzdG9tZXItb3JkZXJzFkdyU2hvdkJIU0VpVWU5N3doNkdBQXcAFjZJdDB1UTFBUjA2SURDNG5Nc3RQUXcAAAAAAAAAEPIWUnhUcXRiZEJUdi1GaWNqUGFrZXpDZwEWR3JTaG92QkhTRWlVZTk3d2g2R0FBdwAA",
    "keep_alive": "10m"
  },
  "sort": [
    { "@timestamp": { "order": "asc" } },
    { "order_id": { "order": "asc" } }
  ]
}
```
{% include copy-curl.html %}

The response contains the PIT ID and the `sort` values of each document:

```json
{
  "pit_id": "p5y9QQEPY3VzdG9tZXItb3JkZXJzFkdyU2hvdkJIU0VpVWU5N3doNkdBQXcAFjZJdDB1UTFBUjA2SURDNG5Nc3RQUXcAAAAAAAAAEPIWUnhUcXRiZEJUdi1GaWNqUGFrZXpDZwEWR3JTaG92QkhTRWlVZTk3d2g2R0FBdwAA",
  "took": 63,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 4,
      "relation": "eq"
    },
    "max_score": null,
    "hits": [
      {
        "_index": "customer-orders",
        "_id": "4kZKQaIBplciwjEnqwiH",
        "_score": null,
        "_source": {
          "order_id": "ord-1001",
          "customer_id": "c-17",
          "status": "shipped",
          "total": 42.50,
          "@timestamp": "2026-11-02T09:15:00Z"
        },
        "sort": [
          1793610900000,
          "ord-1001"
        ]
      },
      {
        "_index": "customer-orders",
        "_id": "40ZKQaIBplciwjEnqwiH",
        "_score": null,
        "_source": {
          "order_id": "ord-1002",
          "customer_id": "c-17",
          "status": "shipped",
          "total": 18.00,
          "@timestamp": "2026-11-03T14:40:00Z"
        },
        "sort": [
          1793716800000,
          "ord-1002"
        ]
      }
    ]
  }
}
```

To get the next page, run the same query with the last document's sort values in the `search_after` parameter, keeping the same `sort` and `pit.id`. Always use the PIT ID from the latest response. You can use the optional `keep_alive` parameter to extend the PIT time:

```json
GET /_search
{
  "size": 2,
  "query": {
    "term": {
      "status": "shipped"
    }
  },
  "pit": {
    "id": "p5y9QQEPY3VzdG9tZXItb3JkZXJzFkdyU2hvdkJIU0VpVWU5N3doNkdBQXcAFjZJdDB1UTFBUjA2SURDNG5Nc3RQUXcAAAAAAAAAEPIWUnhUcXRiZEJUdi1GaWNqUGFrZXpDZwEWR3JTaG92QkhTRWlVZTk3d2g2R0FBdwAA",
    "keep_alive": "10m"
  },
  "sort": [
    { "@timestamp": { "order": "asc" } },
    { "order_id": { "order": "asc" } }
  ],
  "search_after": [1793716800000, "ord-1002"]
}
```
{% include copy-curl.html %}

The response contains the next two orders, `ord-1003` and `ord-1005`. Continue requesting pages until a response contains an empty `hits.hits` array. When you no longer need the PIT, delete it to release its resources. For more information, see [Delete PITs]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/#delete-pits).

### Using `_shard_doc` as a tiebreaker
**Introduced 3.3**
{: .label .label-purple }

If your documents don't contain a field that has a unique value for each document, use the special `_shard_doc` sort field as the last sort field. The `_shard_doc` field sorts documents by their shard and their position within the shard, so it has a unique value for every document in the PIT. You can use `_shard_doc` only in a search that uses a PIT, and you can specify it only once in the `sort` array:

```json
GET /_search
{
  "size": 2,
  "query": {
    "term": {
      "status": "shipped"
    }
  },
  "pit": {
    "id": "p5y9QQEPY3VzdG9tZXItb3JkZXJzFkdyU2hvdkJIU0VpVWU5N3doNkdBQXcAFjZJdDB1UTFBUjA2SURDNG5Nc3RQUXcAAAAAAAAAEPIWUnhUcXRiZEJUdi1GaWNqUGFrZXpDZwEWR3JTaG92QkhTRWlVZTk3d2g2R0FBdwAA",
    "keep_alive": "10m"
  },
  "sort": [
    { "@timestamp": { "order": "asc" } },
    { "_shard_doc": "asc" }
  ]
}
```
{% include copy-curl.html %}

The last value in the `sort` array of each hit is the `_shard_doc` value. Pass it in the `search_after` array to get the next page, in the same way as any other sort value.

## Search slicing

Using `search_after` with PIT for pagination gives you control over ordering of the results. If you don't need results in any specific order, or if you want the ability to jump from a page to a non-consecutive page, you can use search slicing. Search slicing splits a PIT search into multiple slices that can be consumed independently by a client application.

For example, a PIT search that matches 1,000,000 documents can be split into 2 slices of about 500,000 documents each, which two threads in your client application can read in parallel. Each thread pages through its own slice using `search_after`. All slices use the same PIT ID.

To use search slicing, specify the following parameters in the `slice` object:

- `slice.max` is the number of slices into which to split the search. It cannot exceed the `index.max_slices_per_pit` index setting (default `1024`).
- `slice.id` is the ID of the slice you are requesting, from `0` to `slice.max` - 1.

OpenSearch assigns each document to a slice based on its shard and document ID, so slices contain roughly, but not exactly, the same number of documents.

The following request returns the first of two slices:

```json
GET /_search
{
  "slice": {
    "id": 0,
    "max": 2
  },
  "query": {
    "term": {
      "status": "shipped"
    }
  },
  "pit": {
    "id": "p5y9QQEPY3VzdG9tZXItb3JkZXJzFkdyU2hvdkJIU0VpVWU5N3doNkdBQXcAFjZJdDB1UTFBUjA2SURDNG5Nc3RQUXcAAAAAAAAAEPIWUnhUcXRiZEJUdi1GaWNqUGFrZXpDZwEWR3JTaG92QkhTRWlVZTk3d2g2R0FBdwAA"
  }
}
```
{% include copy-curl.html %}

Each request returns one slice. To request the second slice, send the same request with `slice.id` set to `1`.

Each slice is paginated like any other search. Paging through a slice using `from` and `size` is limited by the `index.max_result_window` index setting (default `10000`): the sum of `from` and `size` cannot exceed this value. As a result, the number of documents that you can read using `from` and `size` across all slices is limited to the number of slices multiplied by `index.max_result_window`. To read more documents from a slice, add a `sort` to the request and paginate using `search_after`, as described in [Pagination with PIT and `search_after`](#pagination-with-pit-and-search_after). For more information about index settings, see [Index settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/index-settings/).

## API

The following table lists all [Point in Time API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/) functions.

Function | API | Description
:--- | :--- | :---
[Create PIT]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/#create-a-pit) | `POST /<target_indexes>/_search/point_in_time?keep_alive=1h` | Creates a PIT.
[List PIT]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/#list-all-pits) | `GET /_search/point_in_time/_all` | Lists all PITs.
[Delete PIT]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/#delete-pits) | `DELETE /_search/point_in_time`<br> `DELETE /_search/point_in_time/_all` | Deletes a PIT or all PITs.
[CAT PIT segments]({{site.url}}{{site.baseurl}}/api-reference/cat/cat-pit-segments/) | `GET /_cat/pit_segments/_all` | Provides information about the disk utilization of a PIT by describing its Lucene segments.

For required permissions, see [Security model]({{site.url}}{{site.baseurl}}/api-reference/search-apis/point-in-time-api/#security-model).

## PIT settings

The following settings control PITs. Both settings are dynamic.

Setting | Description | Default
:--- | :--- | :---
`point_in_time.max_keep_alive` | The maximum value for the `keep_alive` parameter. | `24h`
`search.max_open_pit_context` | The maximum number of open PIT contexts for each node. | `300`
