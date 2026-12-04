---
layout: default
parent: Customizing search results
title: Retrieve specific fields
nav_order: 50
---

# Retrieve specific fields

By default, each hit in a search response contains the `_source` field, which holds the original JSON document provided at index time. Returning entire documents increases the amount of data transferred over the network, which adds latency and cost. To return only the fields that you need, use the following search request options.

| Option | Where the values come from | Use it to |
| :--- | :--- | :--- |
| [`_source`](#using-source-filtering) | The `_source` field | Return the whole document, a part of it, or no source at all. |
| [`fields`](#specifying-the-fields-to-retrieve) | The `_source` field, interpreted using the index mappings | Return values in a consistent format, including values of multi-fields and field aliases. |
| [`docvalue_fields`](#searching-with-doc-value-fields) | [Doc values]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/doc-values/) | Return values of fields such as `keyword`, numeric, `date`, and `knn_vector` without reading the `_source`. |
| [`stored_fields`](#searching-with-stored-fields) | Fields mapped with [`store: true`]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/store/) | Return values that are stored separately from the `_source`. |
| [`script_fields`](#using-scripted-fields) | A script | Return values computed for each hit. |

You can combine these options in one request. Values returned by `fields`, `docvalue_fields`, `stored_fields`, and `script_fields` appear in the `fields` object of each hit and are always returned as arrays.

## Example data

The examples on this page use a `products` index. Create the index with the following mappings. The `name` and `brand` fields are stored separately from the `_source`, and the `name` field has a `name.raw` [multi-field]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/fields/):

```json
PUT /products
{
  "mappings": {
    "properties": {
      "name": {
        "type": "text",
        "store": true,
        "fields": {
          "raw": { "type": "keyword" }
        }
      },
      "brand": { "type": "keyword", "store": true },
      "category": { "type": "keyword" },
      "price": { "type": "double" },
      "discount_percentage": { "type": "integer" },
      "release_date": { "type": "date" },
      "restock_date": { "type": "date" },
      "description": { "type": "text" },
      "reviews": {
        "type": "nested",
        "properties": {
          "user": { "type": "keyword", "store": true },
          "rating": { "type": "integer", "store": true },
          "comment": { "type": "text" },
          "date": { "type": "date" }
        }
      },
      "supplier": {
        "properties": {
          "name": { "type": "keyword" },
          "contact_email": { "type": "keyword" },
          "city": { "type": "keyword" }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

Index two products:

```json
POST /_bulk
{ "index": { "_index": "products", "_id": "1" } }
{ "name": "Trail running shoes", "brand": "Northpeak", "category": "Footwear", "price": 129.99, "discount_percentage": 20, "release_date": "2026-03-15", "restock_date": "2026-11-02T08:30:00Z", "description": "Lightweight shoes with a grippy outsole for rocky trails.", "reviews": [ { "user": "hiker42", "rating": 5, "comment": "Comfortable from the first run.", "date": "2026-04-02" }, { "user": "trailmix", "rating": 4, "comment": "Runs half a size small.", "date": "2026-05-10" } ], "supplier": { "name": "Summit Supply", "contact_email": "orders@summitsupply.example.com", "city": "Denver" } }
{ "index": { "_index": "products", "_id": "2" } }
{ "name": "Insulated water bottle", "brand": "Coldline", "category": "Accessories", "price": 34.5, "discount_percentage": 10, "release_date": "2025-09-01", "restock_date": "2026-10-20T14:00:00Z", "description": "Double-walled steel bottle that keeps drinks cold for 24 hours.", "reviews": [ { "user": "commuter7", "rating": 5, "comment": "No leaks in my bag.", "date": "2025-10-12" } ], "supplier": { "name": "Harbor Goods", "contact_email": "sales@harborgoods.example.com", "city": "Portland" } }
```
{% include copy-curl.html %}

<!-- vale off -->
## Disabling _source
<!-- vale on -->

To exclude the `_source` field from the response, set `_source` to `false` in the search request:

```json
GET /products/_search
{
  "_source": false,
  "query": {
    "match_all": {}
  }
}
```
{% include copy-curl.html %}

Because the request does not select any fields, each hit contains only the `_index`, `_id`, and `_score` metadata fields:

```json
{
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0
      }
    ]
  }
}
```

You can also disable the `_source` field in the index mappings so that OpenSearch does not store it at all. In this case, you can retrieve field values only by using `docvalue_fields` or `stored_fields`. If the `_source` field is disabled in the mappings, OpenSearch rejects requests that use the `fields` parameter. For more information, see [Source metadata field]({{site.url}}{{site.baseurl}}/mappings/metadata-fields/source/).

## Using source filtering

Source filtering controls which parts of the `_source` field are included in each hit. To return only some fields, set `_source` to a field name, a wildcard pattern, or an array of field names and patterns. The following request returns only the `name` and `price` fields:

```json
GET /products/_search
{
  "_source": ["name", "price"],
  "query": {
    "match_all": {}
  }
}
```
{% include copy-curl.html %}

The response contains the filtered source of each product:

```json
{
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "price": 129.99,
          "name": "Trail running shoes"
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "price": 34.5,
          "name": "Insulated water bottle"
        }
      }
    ]
  }
}
```

Specifying an object field, such as `supplier`, returns the object and all of its subfields. The `supplier.*` pattern returns the same result.

You can also filter the source in the request URL using the `_source`, `_source_includes`, and `_source_excludes` query parameters. For example, `GET /products/_search?_source=name,price` returns the same fields as the preceding request. For more information, see [Search API]({{site.url}}{{site.baseurl}}/api-reference/search-apis/search/).

### Excluding fields with source filtering

To return the whole source except for some fields, specify an object containing an `excludes` array. The following request returns all fields except `description` and `reviews`:

```json
GET /products/_search
{
  "_source": {
    "excludes": ["description", "reviews"]
  },
  "query": {
    "term": {
      "brand": "Coldline"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the remaining fields:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "release_date": "2025-09-01",
          "price": 34.5,
          "supplier": {
            "city": "Portland",
            "name": "Harbor Goods",
            "contact_email": "sales@harborgoods.example.com"
          },
          "name": "Insulated water bottle",
          "discount_percentage": 10,
          "restock_date": "2026-10-20T14:00:00Z",
          "category": "Accessories",
          "brand": "Coldline"
        }
      }
    ]
  }
}
```

### Including and excluding fields in the same search

To return a subset of fields and then remove some fields from that subset, specify both an `includes` and an `excludes` array. If a field matches patterns in both arrays, OpenSearch excludes the field. OpenSearch rejects requests in which the same entry appears in both arrays.

The following request returns the `name`, `price`, `reviews`, and `supplier` fields but removes the review comments and the supplier's contact email:

```json
GET /products/_search
{
  "_source": {
    "includes": ["name", "price", "reviews.*", "supplier.*"],
    "excludes": ["reviews.comment", "supplier.contact_email"]
  },
  "query": {
    "term": {
      "category": "Footwear"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the included fields without the excluded subfields:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "reviews": [
            {
              "date": "2026-04-02",
              "rating": 5,
              "user": "hiker42"
            },
            {
              "date": "2026-05-10",
              "rating": 4,
              "user": "trailmix"
            }
          ],
          "price": 129.99,
          "supplier": {
            "city": "Denver",
            "name": "Summit Supply"
          },
          "name": "Trail running shoes"
        }
      }
    ]
  }
}
```

### Source filtering limitations

Source filtering matches the field names in the original JSON document, so it cannot return values that OpenSearch derives during indexing. Multi-fields, [field aliases]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/alias/), and fields populated by [`copy_to`]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/copy-to/) are not part of the source. For example, a request for `"_source": ["name.raw"]` returns an empty `_source` object for each hit. To retrieve these values, use the [`fields`](#specifying-the-fields-to-retrieve) parameter.

OpenSearch loads and parses the entire source document even when the request asks for only a few fields, so source filtering reduces network transfer but not disk reads. To read individual fields directly from the index, use [`docvalue_fields`](#searching-with-doc-value-fields) or [`stored_fields`](#searching-with-stored-fields).

## Specifying the fields to retrieve

The `fields` parameter returns field values based on the index mappings. OpenSearch reads the values from the `_source` field and returns them in the `fields` object of each hit. Because the values are interpreted using the mappings, the `fields` parameter can return values of multi-fields and [field aliases]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/alias/), which source filtering cannot return.

Specify an array of field names or wildcard patterns. The following request retrieves the `brand` and `price` fields and all fields that match the `name*` pattern:

```json
GET /products/_search
{
  "_source": false,
  "fields": ["brand", "name*", "price"],
  "query": {
    "term": {
      "brand": "Northpeak"
    }
  }
}
```
{% include copy-curl.html %}

The `name*` pattern matches both the `name` field and its `name.raw` multi-field:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "fields": {
          "name.raw": [
            "Trail running shoes"
          ],
          "price": [
            129.99
          ],
          "name": [
            "Trail running shoes"
          ],
          "brand": [
            "Northpeak"
          ]
        }
      }
    ]
  }
}
```

The `fields` parameter does not return metadata fields, such as `_id`, or fields that are not mapped. If a field has no value in a document, the field is omitted from that hit.

You can also use the `fields` parameter to retrieve the values of derived fields. For more information, see [Retrieving fields]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/derived/#retrieving-fields).

### Extracting fields with a custom format

To change the format of a returned value, specify an object containing the `field` name and a `format`. For `date` fields, the format is a [date format]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/#formats). Numeric fields do not accept a format in the `fields` parameter. To format numeric values, use [`docvalue_fields`](#using-wildcards-and-custom-formats-with-doc-value-fields).

The following request returns the `restock_date` field in the `yyyy-MM-dd` format:

```json
GET /products/_search
{
  "_source": false,
  "fields": [
    {
      "field": "restock_date",
      "format": "yyyy-MM-dd"
    }
  ],
  "query": {
    "term": {
      "brand": "Northpeak"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the formatted date:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "fields": {
          "restock_date": [
            "2026-11-02"
          ]
        }
      }
    ]
  }
}
```

## Searching with doc value fields

The `docvalue_fields` parameter returns field values from [doc values]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/doc-values/), a columnar on-disk structure that OpenSearch uses for sorting and aggregations. Reading doc values does not require loading and parsing the `_source`, so this parameter is efficient for returning a small number of fields that have doc values, such as `keyword`, numeric, and `date` fields. The values are returned as they are stored in doc values. For example, `date` values are returned in the full date-time format even if the original document contained only a date.

Because `text` fields do not have doc values, OpenSearch rejects a `docvalue_fields` request for a `text` field unless [field data]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/field-data/) is enabled for that field. If field data is enabled, OpenSearch loads the field's terms into the field data cache in heap memory to return them, which increases memory use. The returned values are the analyzed terms, such as `["great", "tent"]`. To return the original text of a `text` field, use the `fields` parameter or `_source`.
{: .warning}

The following request retrieves the `brand` and `release_date` fields from doc values:

```json
GET /products/_search
{
  "_source": false,
  "docvalue_fields": ["brand", "release_date"],
  "query": {
    "match_all": {}
  }
}
```
{% include copy-curl.html %}

The response contains the doc values of each product:

```json
{
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "fields": {
          "release_date": [
            "2026-03-15T00:00:00.000Z"
          ],
          "brand": [
            "Northpeak"
          ]
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "fields": {
          "release_date": [
            "2025-09-01T00:00:00.000Z"
          ],
          "brand": [
            "Coldline"
          ]
        }
      }
    ]
  }
}
```

A request can specify up to 100 `docvalue_fields` by default. To change this limit, update the `index.max_docvalue_fields_search` index setting. For more information, see [Index settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/index-settings/).

### Using wildcards and custom formats with doc value fields

The `docvalue_fields` parameter accepts wildcard patterns, such as `*_date`, that match several fields. To format the returned values, specify an object containing the `field` and a `format`. For `date` fields, the format is a [date format]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/#formats). For numeric fields, the format is a [Java `DecimalFormat`](https://docs.oracle.com/javase/8/docs/api/java/text/DecimalFormat.html) pattern, such as `#.00`.

The following request returns both date fields formatted as `yyyy-MM-dd` and the price with two decimal places:

```json
GET /products/_search
{
  "_source": false,
  "docvalue_fields": [
    {
      "field": "*_date",
      "format": "yyyy-MM-dd"
    },
    {
      "field": "price",
      "format": "#.00"
    }
  ],
  "query": {
    "term": {
      "brand": "Coldline"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the formatted values. Formatted numeric values are returned as strings:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "fields": {
          "release_date": [
            "2025-09-01"
          ],
          "price": [
            "34.50"
          ],
          "restock_date": [
            "2026-10-20"
          ]
        }
      }
    ]
  }
}
```

<!-- vale off -->
### Using docvalue_fields with nested objects
<!-- vale on -->

A top-level `docvalue_fields` parameter returns no values for fields inside [`nested`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/nested/) objects. To retrieve doc values of nested fields, specify `docvalue_fields` in the [`inner_hits`]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/inner-hits/) object of a `nested` query. Specify the full path of each field, such as `reviews.user`.

The following request searches for reviews by the user `commuter7` and returns the `user` and `date` of each matching review:

```json
GET /products/_search
{
  "_source": false,
  "query": {
    "nested": {
      "path": "reviews",
      "query": {
        "term": {
          "reviews.user": "commuter7"
        }
      },
      "inner_hits": {
        "_source": false,
        "docvalue_fields": ["reviews.user", "reviews.date"]
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the doc values of the matching review in the `inner_hits` object:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "inner_hits": {
          "reviews": {
            "hits": {
              "total": {
                "value": 1,
                "relation": "eq"
              },
              "max_score": 1.0,
              "hits": [
                {
                  "_index": "products",
                  "_id": "2",
                  "_nested": {
                    "field": "reviews",
                    "offset": 0
                  },
                  "_score": 1.0,
                  "fields": {
                    "reviews.date": [
                      "2025-10-12T00:00:00.000Z"
                    ],
                    "reviews.user": [
                      "commuter7"
                    ]
                  }
                }
              ]
            }
          }
        }
      }
    ]
  }
}
```

<!-- vale off -->
### Retrieving vector fields using docvalue_fields
<!-- vale on -->
**Introduced 3.7**
{: .label .label-purple }

You can retrieve `knn_vector` fields from doc values using the `docvalue_fields` parameter. Reading vectors from doc values is faster than reading them from the `_source` because OpenSearch does not parse the full `_source` document.

Retrieving `knn_vector` fields from doc values supports all vector data types (`float`, `byte`, and `binary`), all compression levels, and all k-NN engines (Lucene, Faiss, and NMSLIB). You can use it on existing indexes without reindexing.

For performance tuning guidance, see [Retrieve vectors using doc values]({{site.url}}{{site.baseurl}}/vector-search/performance-tuning-search/#retrieve-vectors-using-doc-values).

The following table lists the supported output formats.

| Format | Description |
| :--- | :--- |
| `binary` (Default) | Returns vectors as Base64-encoded little-endian byte strings. Provides approximately 2x throughput improvement over the `array` format for JSON transport and reduces response payload size by 30--40%. |
| `array` | Returns vectors as JSON numeric arrays. |

To retrieve a vector field using `docvalue_fields`, follow these steps:

1. Create an index containing a `knn_vector` field:

    ```json
    PUT /my-vector-index
    {
      "settings": {
        "index.knn": true
      },
      "mappings": {
        "properties": {
          "my_vector": {
            "type": "knn_vector",
            "dimension": 4
          },
          "title": {
            "type": "text"
          }
        }
      }
    }
    ```
    {% include copy-curl.html %}

2. Index a document:

    ```json
    POST /my-vector-index/_doc/1
    {
      "my_vector": [1.0, 2.0, 3.0, 4.0],
      "title": "Sample document"
    }
    ```
    {% include copy-curl.html %}

3. Retrieve the vector in the default `binary` format:

    ```json
    GET /my-vector-index/_search
    {
      "_source": false,
      "docvalue_fields": ["my_vector"],
      "query": {
        "knn": {
          "my_vector": {
            "vector": [1.0, 2.0, 3.0, 4.0],
            "k": 5
          }
        }
      }
    }
    ```
    {% include copy-curl.html %}

    The response contains the vector as a Base64-encoded string:

    ```json
    {
      "hits": {
        "total": {
          "value": 1,
          "relation": "eq"
        },
        "max_score": 1.0,
        "hits": [
          {
            "_index": "my-vector-index",
            "_id": "1",
            "_score": 1.0,
            "fields": {
              "my_vector": [
                "AACAPwAAAEAAAEBAAACAQA=="
              ]
            }
          }
        ]
      }
    }
    ```

4. To retrieve the vector as a JSON numeric array, specify the `array` format:

    ```json
    GET /my-vector-index/_search
    {
      "_source": false,
      "docvalue_fields": [
        {
          "field": "my_vector",
          "format": "array"
        }
      ],
      "query": {
        "knn": {
          "my_vector": {
            "vector": [1.0, 2.0, 3.0, 4.0],
            "k": 5
          }
        }
      }
    }
    ```
    {% include copy-curl.html %}

    The response contains the vector as a numeric array:

    ```json
    {
      "hits": {
        "total": {
          "value": 1,
          "relation": "eq"
        },
        "max_score": 1.0,
        "hits": [
          {
            "_index": "my-vector-index",
            "_id": "1",
            "_score": 1.0,
            "fields": {
              "my_vector": [
                [1.0, 2.0, 3.0, 4.0]
              ]
            }
          }
        ]
      }
    }
    ```

To retrieve other document fields from the `_source` while retrieving vectors from doc values, exclude the vector field from the `_source`:

```json
GET /my-vector-index/_search
{
  "_source": {
    "excludes": ["my_vector"]
  },
  "docvalue_fields": [
    {
      "field": "my_vector",
      "format": "array"
    }
  ],
  "query": {
    "knn": {
      "my_vector": {
        "vector": [1.0, 2.0, 3.0, 4.0],
        "k": 5
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the `title` field in the `_source` and the vector in the `fields` object:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "my-vector-index",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "title": "Sample document"
        },
        "fields": {
          "my_vector": [
            [1.0, 2.0, 3.0, 4.0]
          ]
        }
      }
    ]
  }
}
```

## Searching with stored fields

OpenSearch stores the original document in the `_source` field. You can also store individual fields separately by setting [`store`]({{site.url}}{{site.baseurl}}/mappings/mapping-parameters/store/) to `true` in the field mapping. The `stored_fields` parameter returns the values of these stored fields without loading the `_source`. Storing fields separately is useful when documents are large and you often need only a few small fields. Each stored field uses additional disk space, so for most use cases, source filtering is sufficient.

In the [example data](#example-data), the `name` and `brand` fields are stored. The following request retrieves them:

```json
GET /products/_search
{
  "_source": false,
  "stored_fields": ["name", "brand"],
  "query": {
    "match_all": {}
  }
}
```
{% include copy-curl.html %}

The response contains the stored values of each product:

```json
{
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "fields": {
          "name": [
            "Trail running shoes"
          ],
          "brand": [
            "Northpeak"
          ]
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "fields": {
          "name": [
            "Insulated water bottle"
          ],
          "brand": [
            "Coldline"
          ]
        }
      }
    ]
  }
}
```

Note the following about the `stored_fields` parameter:

- When a request specifies `stored_fields`, the response does not contain the `_source` unless the request also specifies the `_source` parameter.
- To return all stored fields, set `stored_fields` to `"*"`.
- To return only the hit metadata, such as `_index` and `_id`, without `_source` or any stored fields, set `stored_fields` to an empty array (`[]`).
- If you request a field that is not stored, OpenSearch omits it from the response without an error.
- Stored field values are returned as arrays. Metadata fields, such as `_routing`, are returned as single values at the hit level.
- You can request only leaf fields, such as `supplier.city`. OpenSearch rejects a request that specifies an object field, such as `supplier`.

To disable stored fields completely, set `stored_fields` to `_none_`. Each hit then contains no stored fields, no `_source`, and no `_id`. OpenSearch rejects requests that set `stored_fields` to `_none_` and also request `_source`.
{: .note}

### Searching stored fields with nested objects

A top-level `stored_fields` parameter returns no values for fields inside `nested` objects. To retrieve stored nested fields, specify `stored_fields` in the [`inner_hits`]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/inner-hits/) object of a `nested` query. Specify the full path of each field, such as `reviews.user`.

The following request searches for reviews with a rating of `4` and returns the stored `user` and `rating` fields of each matching review:

```json
GET /products/_search
{
  "_source": false,
  "query": {
    "nested": {
      "path": "reviews",
      "query": {
        "term": {
          "reviews.rating": 4
        }
      },
      "inner_hits": {
        "stored_fields": ["reviews.user", "reviews.rating"]
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the stored fields of the matching review in the `inner_hits` object:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "inner_hits": {
          "reviews": {
            "hits": {
              "total": {
                "value": 1,
                "relation": "eq"
              },
              "max_score": 1.0,
              "hits": [
                {
                  "_index": "products",
                  "_id": "1",
                  "_nested": {
                    "field": "reviews",
                    "offset": 1
                  },
                  "_score": 1.0,
                  "fields": {
                    "reviews.user": [
                      "trailmix"
                    ],
                    "reviews.rating": [
                      4
                    ]
                  }
                }
              ]
            }
          }
        }
      }
    ]
  }
}
```

## Using scripted fields

The `script_fields` parameter returns values that a script computes for each hit. Each entry in `script_fields` specifies the name of the returned field and an object containing the following fields.

| Field | Data type | Description |
| :--- | :--- | :--- |
| `script` | Object | Required. The script that computes the value. Use the `params` object to pass variables to the script. For more information, see [Scripting]({{site.url}}{{site.baseurl}}/scripting/). |
| `ignore_failure` | Boolean | If `true`, a hit for which the script fails is returned without the scripted field. If `false`, a script failure causes the request to fail. Default is `false`. |

A request can specify up to 32 `script_fields` by default. To change this limit, update the `index.max_script_fields` index setting. For more information, see [Index settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/index-settings/).

The following request returns two scripted fields. The `discounted_price` field applies the product's discount to its price. The `price_with_tax` field uses the `tax_rate` parameter to calculate the price including tax, rounded to two decimal places:

```json
GET /products/_search
{
  "_source": ["name", "price", "discount_percentage"],
  "query": {
    "term": {
      "category": "Footwear"
    }
  },
  "script_fields": {
    "discounted_price": {
      "script": {
        "lang": "painless",
        "source": "doc['price'].value * (100 - doc['discount_percentage'].value) / 100"
      }
    },
    "price_with_tax": {
      "script": {
        "lang": "painless",
        "source": "Math.round(doc['price'].value * (1 + params.tax_rate) * 100) / 100.0",
        "params": {
          "tax_rate": 0.08
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the scripted fields in the `fields` object:

```json
{
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "price": 129.99,
          "name": "Trail running shoes",
          "discount_percentage": 20
        },
        "fields": {
          "price_with_tax": [
            140.39
          ],
          "discounted_price": [
            103.992
          ]
        }
      }
    ]
  }
}
```

Scripts can access field values in two ways:

- `doc['<field>'].value` reads the value from doc values. This is fast but works only for fields that have doc values, such as `keyword`, numeric, and `date` fields, or for `text` fields that have field data enabled.
- `params['_source']['<field>']` reads the value from the document `_source`. This works for any field, including `text` fields, but is slower because OpenSearch must load and parse the source of each document.

For example, the `name` field is mapped as `text`, so `doc['name']` is not available. The following request calculates the length of each product name using `params['_source']`:

```json
GET /products/_search
{
  "_source": false,
  "script_fields": {
    "name_length": {
      "script": {
        "source": "params['_source']['name'].length()"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the length of each product name:

```json
{
  "hits": {
    "total": {
      "value": 2,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "fields": {
          "name_length": [
            19
          ]
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "fields": {
          "name_length": [
            22
          ]
        }
      }
    ]
  }
}
```
