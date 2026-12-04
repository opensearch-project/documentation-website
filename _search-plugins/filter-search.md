---
layout: default
title: Filter results
parent: Customizing search results
nav_order: 36
---

# Filter search results

Filters narrow search results to documents that match exact criteria, such as a product category or brand. Filters don't affect relevance scores. For more information, see [Query and filter context]({{site.url}}{{site.baseurl}}/query-dsl/query-filter-context/).

The location in which you apply a filter determines whether the filter affects search hits, aggregations, or both:

- A `filter` clause in a Boolean query filters both search hits and aggregations.
- A `post_filter` filters search hits but not aggregations.
- A `filter` aggregation filters the documents in one aggregation without changing the others.

The examples on this page use an `electronics` index. To follow along, create the index:

```json
PUT /electronics
{
  "mappings": {
    "properties": {
      "brand": { "type": "keyword" },
      "category": { "type": "keyword" },
      "price": { "type": "float" },
      "features": { "type": "keyword" }
    }
  }
}
```
{% include copy-curl.html %}

Add documents to the index:

```json
POST /_bulk?refresh
{ "index": { "_index": "electronics", "_id": "1" } }
{ "brand": "BrandA", "category": "Smartphone", "price": 699.99, "features": ["5G", "Dual Camera"] }
{ "index": { "_index": "electronics", "_id": "2" } }
{ "brand": "BrandA", "category": "Laptop", "price": 1199.99, "features": ["Touchscreen", "16GB RAM"] }
{ "index": { "_index": "electronics", "_id": "3" } }
{ "brand": "BrandB", "category": "Smartphone", "price": 799.99, "features": ["5G", "Triple Camera"] }
{ "index": { "_index": "electronics", "_id": "4" } }
{ "brand": "BrandC", "category": "Smartphone", "price": 349.99, "features": ["Dual Camera"] }
{ "index": { "_index": "electronics", "_id": "5" } }
{ "brand": "BrandA", "category": "Smartphone", "price": 1099.99, "features": ["5G", "Triple Camera"] }
```
{% include copy-curl.html %}

## Filtering search hits and aggregations

To filter both search hits and aggregations, add the filters to the `filter` clause of a `bool` query. For example, when a shopper searches for smartphones from `BrandA`, the following request returns only `BrandA` smartphones:

```json
GET /electronics/_search
{
  "query": {
    "bool": {
      "filter": [
        { "term": { "brand": "BrandA" }},
        { "term": { "category": "Smartphone" }}
      ]
    }
  }
}
```
{% include copy-curl.html %}

The response contains the two `BrandA` smartphones. Because the documents are matched in filter context, their `_score` is `0.0`:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 1,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 0.0,
    "hits": [
      {
        "_index": "electronics",
        "_id": "1",
        "_score": 0.0,
        "_source": {
          "brand": "BrandA",
          "category": "Smartphone",
          "price": 699.99,
          "features": [
            "5G",
            "Dual Camera"
          ]
        }
      },
      {
        "_index": "electronics",
        "_id": "5",
        "_score": 0.0,
        "_source": {
          "brand": "BrandA",
          "category": "Smartphone",
          "price": 1099.99,
          "features": [
            "5G",
            "Triple Camera"
          ]
        }
      }
    ]
  }
}
```
</details>

## Filtering search hits only

To filter search hits without changing aggregation results, use `post_filter`. OpenSearch applies `post_filter` after it calculates aggregations. Use this approach for faceted navigation, in which a shopper selects one brand but still needs to see the other brands they can select.

The following request returns only `BrandA` smartphones in the search hits, while the `brands` aggregation counts smartphones from all brands:

```json
GET /electronics/_search
{
  "query": {
    "bool": {
      "filter": { "term": { "category": "Smartphone" }}
    }
  },
  "aggs": {
    "brands": {
      "terms": { "field": "brand" }
    }
  },
  "post_filter": {
    "term": { "brand": "BrandA" }
  }
}
```
{% include copy-curl.html %}

The response contains two `BrandA` smartphones in the search hits and all three brands in the `brands` aggregation:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 1,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 0.0,
    "hits": [
      {
        "_index": "electronics",
        "_id": "1",
        "_score": 0.0,
        "_source": {
          "brand": "BrandA",
          "category": "Smartphone",
          "price": 699.99,
          "features": [
            "5G",
            "Dual Camera"
          ]
        }
      },
      {
        "_index": "electronics",
        "_id": "5",
        "_score": 0.0,
        "_source": {
          "brand": "BrandA",
          "category": "Smartphone",
          "price": 1099.99,
          "features": [
            "5G",
            "Triple Camera"
          ]
        }
      }
    ]
  },
  "aggregations": {
    "brands": {
      "doc_count_error_upper_bound": 0,
      "sum_other_doc_count": 0,
      "buckets": [
        {
          "key": "BrandA",
          "doc_count": 2
        },
        {
          "key": "BrandB",
          "doc_count": 1
        },
        {
          "key": "BrandC",
          "doc_count": 1
        }
      ]
    }
  }
}
```
</details>

To keep facet options visible while users apply filters, combine `post_filter` with filter aggregations. For more information, see [Maintaining facet options during filtering]({{site.url}}{{site.baseurl}}/tutorials/faceted-search/#maintaining-facet-options-during-filtering).

## Filtering a single aggregation

To filter the documents in one aggregation without affecting the search hits or other aggregations, use a [`filter` aggregation]({{site.url}}{{site.baseurl}}/aggregations/bucket/filter/) and nest the aggregation in it.

The following request calculates smartphone price ranges twice. The `price_ranges` aggregation counts all smartphones, and the `price_ranges` subaggregation of the `brand_a` aggregation counts only `BrandA` smartphones:

```json
GET /electronics/_search
{
  "size": 0,
  "query": {
    "bool": {
      "filter": { "term": { "category": "Smartphone" }}
    }
  },
  "aggs": {
    "price_ranges": {
      "range": {
        "field": "price",
        "ranges": [
          { "to": 500 },
          { "from": 500, "to": 1000 },
          { "from": 1000 }
        ]
      }
    },
    "brand_a": {
      "filter": {
        "term": { "brand": "BrandA" }
      },
      "aggs": {
        "price_ranges": {
          "range": {
            "field": "price",
            "ranges": [
              { "to": 500 },
              { "from": 500, "to": 1000 },
              { "from": 1000 }
            ]
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains price ranges for all four smartphones in `price_ranges` and for the two `BrandA` smartphones in `brand_a`:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 1,
  "timed_out": false,
  "terminated_early": true,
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
    "hits": []
  },
  "aggregations": {
    "price_ranges": {
      "buckets": [
        {
          "key": "*-500.0",
          "to": 500.0,
          "doc_count": 1
        },
        {
          "key": "500.0-1000.0",
          "from": 500.0,
          "to": 1000.0,
          "doc_count": 2
        },
        {
          "key": "1000.0-*",
          "from": 1000.0,
          "doc_count": 1
        }
      ]
    },
    "brand_a": {
      "doc_count": 2,
      "price_ranges": {
        "buckets": [
          {
            "key": "*-500.0",
            "to": 500.0,
            "doc_count": 0
          },
          {
            "key": "500.0-1000.0",
            "from": 500.0,
            "to": 1000.0,
            "doc_count": 1
          },
          {
            "key": "1000.0-*",
            "from": 1000.0,
            "doc_count": 1
          }
        ]
      }
    }
  }
}
```
</details>
