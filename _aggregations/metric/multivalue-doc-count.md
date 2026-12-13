---
layout: default
title: Multivalue doc count
parent: Metric aggregations
nav_order: 75
---

# Multivalue doc count aggregation
Introduced 3.8
{: .label .label-purple }

The `multivalue_doc_count` aggregation is a single-value metric aggregation that counts the number of documents that contain two or more values for a specific field.

Unlike the [`value_count`]({{site.url}}{{site.baseurl}}/aggregations/metric/value-count/) aggregation, which counts individual values, the `multivalue_doc_count` aggregation counts each qualifying document only once, regardless of how many values it contains.

This aggregation is useful for identifying documents with multivalued fields, such as products assigned to multiple categories.

## Parameters

The `multivalue_doc_count` aggregation takes the following parameters.

| Parameter | Data type | Description |
| :--- | :--- | :--- |
| `field` | String | The field to which to count values. |
| `script` | Object | A script that generates values to count. Can be used instead of or with `field`. |
| `missing` | Number or String | The default value assigned to documents missing the target field. |

## Example

Consider a `products` index that contains the following documents, where `categories` is a `keyword` field.

| Document ID | `categories` |
| :--- | :--- |
| 1 | `["Electronics", "Computers"]` |
| 2 | `["Books"]` |
| 3 | `["Electronics", "Accessories", "Computers"]` |
| 4 | `[]` |

The following query counts the number of products that belong to more than one category:

```json
GET /products/_search
{
  "size": 0,
  "aggs": {
    "products_with_multiple_categories": {
      "multivalue_doc_count": {
        "field": "categories"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response shows that two documents contain multiple categories:

```json
{
  ...
  "hits": {
    "total": {
      "value": 4,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  },
  "aggregations": {
    "products_with_multiple_categories": {
      "value": 2
    }
  }
}
```

The aggregation name (`products_with_multiple_categories`) also serves as the key for retrieving the aggregation result from the response.

### Using a script

You can use a script to generate values for each document. The following example counts documents that contain two or more categories using a Painless script:

```json
GET /products/_search
{
  "size": 0,
  "aggs": {
    "products_with_multiple_categories": {
      "multivalue_doc_count": {
        "script": {
          "source": "return doc['categories'];"
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The aggregation returns the same result as the field-based example:

```json
{
  ...
  "aggregations": {
    "products_with_multiple_categories": {
      "value": 2
    }
  }
}
```

### Using a stored script

To reuse a script across multiple queries, you can store it and reference it by ID. The following example uses a stored script that accepts a field name as a parameter:

```json
GET /products/_search
{
  "size": 0,
  "aggs": {
    "products_with_multiple_categories": {
      "multivalue_doc_count": {
        "script": {
          "id": "my_multivalue_doc_count_script",
          "params": {
            "field": "categories"
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}