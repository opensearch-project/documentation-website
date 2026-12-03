---
layout: default
title: Terms
parent: Term-level queries
nav_order: 20
---

# Terms query

Use the `terms` query to search for multiple terms in the same field. A document matches if its field value exactly matches any of the terms in the array.

For example, the following query searches for lines with the IDs `61809` and `61810`:

```json
GET shakespeare/_search
{
  "query": {
    "terms": {
      "line_id": [
        "61809",
        "61810"
      ]
    }
  }
}
```
{% include copy-curl.html %}

The response contains both matching documents:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 19,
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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "61808",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 61809,
          "play_name": "Merchant of Venice",
          "speech_number": 33,
          "line_number": "1.3.115",
          "speaker": "SHYLOCK",
          "text_entry": "Go to, then; you come to me, and you say"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "61809",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 61810,
          "play_name": "Merchant of Venice",
          "speech_number": 33,
          "line_number": "1.3.116",
          "speaker": "SHYLOCK",
          "text_entry": "Shylock, we would have moneys: you say so;"
        }
      }
    ]
  }
}
```
</details>

By default, a `terms` query can contain at most 65,536 terms. To change the maximum number of terms, update the `index.max_terms_count` index setting. For more information, see [Dynamic index settings]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/index-settings/#dynamic-index-settings).

For better query performance, pass long arrays containing terms in sorted order (ordered by UTF-8 byte values, ascending).
{: .tip}

[Highlighting]({{site.url}}{{site.baseurl}}/search-plugins/searching-data/highlight/) results for `terms` queries is not guaranteed and depends on the highlighter type and the number of terms in the query.
{: .note}

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter. The `<field>` is required and accepts either an array of terms or a [terms lookup](#terms-lookup) object:

```json
GET _search
{
  "query": {
    "terms": {
      "<field>": [ "<term1>", "<term2>", ... ],
      "boost": 1.0
    }
  }
}
```
{% include copy-curl.html %}

The query accepts the following parameters.

Parameter | Data type | Description
:--- | :--- | :---
`<field>` | Array or object | Required. The field in which to search, specified as an array of terms or a terms lookup object. A document is returned in the results only if its field value exactly matches at least one term, with the correct spacing and capitalization. A `terms` query accepts only one field.
`boost` | Floating-point | A floating-point value that specifies the weight of this field toward the relevance score. Values above 1.0 increase the field's relevance. Values between 0.0 and 1.0 decrease the field's relevance. Default is 1.0.
`_name` | String | The name of the query for query tagging. For more information, see [Named queries]({{site.url}}{{site.baseurl}}/query-dsl/named-queries/).
`value_type` | String | The type of the values used for filtering. Valid values are `default` and `bitmap`. Default is `default`. For more information, see [Bitmap filtering](#bitmap-filtering).

## Terms lookup

Terms lookup retrieves field values from documents in another index (or the same index) and uses them as search terms. You can use terms lookup to search for a large number of terms without listing them in the query. You can select the documents from which to retrieve values either by [document ID](#example-looking-up-terms-by-document-id) or by [query](#terms-lookup-by-query).

Unless you set `store` to `true`, terms lookup reads the field values from the `_source` of the lookup documents, so the `_source` field must be enabled in the lookup index. The `_source` field is enabled by default.

When looking up terms by document ID, OpenSearch tries to fetch the document from a shard on the local data node. Using a lookup index with a single primary shard and replicas on all applicable data nodes reduces network traffic.

### Terms lookup parameters

The following table lists the terms lookup parameters.

Parameter | Data type | Description
:--- | :--- | :---
`index` | String | Required. The name of the index from which to fetch field values.
`path` | String | Required. The name of the field from which to fetch field values. Specify nested fields using dot path notation.
`id` | String | The ID of the document from which to fetch field values. Either `id` or `query` is required, but you cannot specify both.
`query` | Object | A query that selects the documents from which to fetch field values. Either `id` or `query` is required, but you cannot specify both. For more information, see [Terms lookup by query](#terms-lookup-by-query).
`routing` | String | The custom routing value of the document from which to fetch field values. Required if a custom routing value was provided when the document was indexed. Applies only when you specify `id`.
`store` | Boolean | If `true`, fetches the values from the stored field instead of `_source`. The field must be mapped with `store` set to `true`. Default is `false`.

### Example: Looking up terms by document ID

Create an index that contains student data, mapping `student_id` as a `keyword`:

```json
PUT students
{
  "mappings": {
    "properties": {
      "student_id": { "type": "keyword" }
    }
  }
}
```
{% include copy-curl.html %}

Next, index three documents that correspond to students:

```json
PUT students/_doc/1
{
  "name": "Jane Doe",
  "student_id" : "111"
}
```
{% include copy-curl.html %}

```json
PUT students/_doc/2
{
  "name": "Mary Major",
  "student_id" : "222"
}
```
{% include copy-curl.html %}

```json
PUT students/_doc/3
{
  "name": "John Doe",
  "student_id" : "333"
}
```
{% include copy-curl.html %}

Create a separate index that contains class information, including the class name and an array of student IDs corresponding to the students enrolled in the class:

```json
PUT classes/_doc/101
{
  "name": "CS101",
  "enrolled" : ["111" , "222"]
}
```
{% include copy-curl.html %}

To search for students enrolled in the `CS101` class, specify the index and ID of the class document and the field that contains the terms:

```json
GET students/_search
{
  "query": {
    "terms": {
      "student_id": {
        "index": "classes",
        "id": "101",
        "path": "enrolled"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the documents in the `students` index for every student whose ID matches one of the values in the `enrolled` array:

```json
{
  "took": 19,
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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "students",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "name": "Jane Doe",
          "student_id": "111"
        }
      },
      {
        "_index": "students",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "name": "Mary Major",
          "student_id": "222"
        }
      }
    ]
  }
}
```

### Example: Looking up terms in an object field

To look up terms stored in a field inside an object, specify the full path to the field using dot notation. Index the following document into the `classes` index:

```json
PUT classes/_doc/102
{
  "name": "CS102",
  "enrolled_students" : {
    "id_list" : ["111" , "333"]
  }
}
```
{% include copy-curl.html %}

To search for students enrolled in `CS102`, specify `enrolled_students.id_list` in the `path` parameter:

```json
GET students/_search
{
  "query": {
    "terms": {
      "student_id": {
        "index": "classes",
        "id": "102",
        "path": "enrolled_students.id_list"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents:

```json
{
  "took": 8,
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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "students",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "name": "Jane Doe",
          "student_id": "111"
        }
      },
      {
        "_index": "students",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "name": "John Doe",
          "student_id": "333"
        }
      }
    ]
  }
}
```

## Terms lookup by query
**Introduced 3.2**
{: .label .label-purple}

To collect terms from multiple documents, provide a `query` in the terms lookup object in place of `id`. OpenSearch runs the query on the lookup index, collects the values of the `path` field from all matching documents, and uses them as the search terms. For a list of parameters, see [Terms lookup parameters](#terms-lookup-parameters).

OpenSearch collects all values of the field from every matching document, whether the field contains a single value or an array. The values are combined into one list, and duplicates are removed. Documents in which the field is missing, `null`, or an empty array contribute no values. If the lookup query matches no documents, or none of the matching documents contain the field, the `terms` query matches no documents.

The lookup query can match at most 1,024 documents by default. This limit is the smallest of three settings: the `index.max_terms_count` and `index.max_result_window` settings of the lookup index and the `indices.query.bool.max_clause_count` cluster setting. If the lookup query matches more documents than the limit, the request fails so that the query does not run on an incomplete list of terms.
{: .important}

### Example: Looking up terms by query

First, create an index named `users`, which contains user information:

```json
PUT /users
{
  "mappings": {
    "properties": {
      "username": { "type": "keyword" }
    }
  }
}
```
{% include copy-curl.html %}

Add user data to the index:

```json
PUT users/_doc/u1
{ "username": "alice" }
```
{% include copy-curl.html %}

```json
PUT users/_doc/u2
{ "username": "bob" }
```
{% include copy-curl.html %}

```json
PUT users/_doc/u3
{ "username": "carol" }
```
{% include copy-curl.html %}

```json
PUT users/_doc/u4
{ "username": "dave" }
```
{% include copy-curl.html %}

Next, create an index containing group memberships:

```json
PUT groups
{
  "mappings": {
    "properties": {
      "group": { "type": "keyword" },
      "members": { "type": "keyword" }
    }
  }
}
```
{% include copy-curl.html %}

Add group membership data to the index:

```json
PUT groups/_doc/1
{
  "group": "g1",
  "members": ["alice", "bob"]
}
```
{% include copy-curl.html %}

```json
PUT groups/_doc/2
{
  "group": "g1",
  "members": "carol"
}
```
{% include copy-curl.html %}

```json
PUT groups/_doc/3
{
  "group": "g1"
}
```
{% include copy-curl.html %}

```json
PUT groups/_doc/4
{
  "group": "g1",
  "members": []
}
```
{% include copy-curl.html %}

```json
PUT groups/_doc/5
{
  "group": "g1",
  "members": null
}
```
{% include copy-curl.html %}

```json
PUT groups/_doc/6
{
  "group": "g2",
  "members": "carol"
}
```
{% include copy-curl.html %}

To search the `users` index for all users who are members of the `g1` group, use the following request:

```json
GET /users/_search
{
  "query": {
    "terms": {
      "username": {
        "index": "groups",
        "path": "members",
        "query": {
          "term": { "group": "g1" }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The lookup query matches documents 1--5 in the `groups` index. Document 1 contributes `alice` and `bob`, document 2 contributes `carol`, and documents 3--5 contribute no values because their `members` field is missing, empty, or `null`. Document 6 belongs to the `g2` group, so it is not used. The resulting terms are `alice`, `bob`, and `carol`, and the response contains the matching users:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 9,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "users",
        "_id": "u1",
        "_score": 1.0,
        "_source": {
          "username": "alice"
        }
      },
      {
        "_index": "users",
        "_id": "u2",
        "_score": 1.0,
        "_source": {
          "username": "bob"
        }
      },
      {
        "_index": "users",
        "_id": "u3",
        "_score": 1.0,
        "_source": {
          "username": "carol"
        }
      }
    ]
  }
}
```
</details>

## Bitmap filtering
**Introduced 2.17**
{: .label .label-purple }

When a `terms` query contains a very large number of terms (around 10,000 or more), the network and memory overhead of sending and processing the terms can make the query inefficient. In this case, you can encode the terms as a [roaring bitmap](https://github.com/RoaringBitmap/RoaringBitmap) and filter using the bitmap. Bitmap filtering works on `integer` and `long` fields.

The following example assumes that you have two indexes: a `products` index, which contains all the products sold by a company, and a `customers` index, which stores filters representing customers who own specific products.

First, create a `products` index and map `product_id` as an `integer`:

```json
PUT /products
{
  "mappings": {
    "properties": {
      "product_id": { "type": "integer" }
    }
  }
}
```
{% include copy-curl.html %}

Next, index four documents that correspond to products:

```json
PUT /products/_doc/1
{
  "name": "Product 1",
  "product_id" : 111
}
```
{% include copy-curl.html %}

```json
PUT /products/_doc/2
{
  "name": "Product 2",
  "product_id" : 222
}
```
{% include copy-curl.html %}

```json
PUT /products/_doc/3
{
  "name": "Product 3",
  "product_id" : 333
}
```
{% include copy-curl.html %}

```json
PUT /products/_doc/4
{
  "name": "Product 4",
  "product_id" : 444
}
```
{% include copy-curl.html %}

To store customer bitmap filters, you'll create a `customer_filter` [binary field]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/binary/) in the `customers` index. Specify `store` as `true` to store the field:

```json
PUT /customers
{
  "mappings": {
    "properties": {
      "customer_filter": {
        "type": "binary",
        "store": true
      }
    }
  }
}
```
{% include copy-curl.html %}

For each customer, generate a bitmap that represents the IDs of the products the customer owns. This bitmap encodes the filter criteria for that customer. In this example, the customer `customer123` owns products `111`, `222`, and `333`.

The following Python script creates the bitmap using the [PyRoaringBitMap](https://github.com/Ezibenroc/PyRoaringBitMap) library (install it by running `pip install pyroaring`), serializes it, and encodes it using [Base64](https://en.wikipedia.org/wiki/Base64):

```python
from pyroaring import BitMap
import base64

# Create a bitmap, serialize it into a byte string, and encode into Base64
bm = BitMap([111, 222, 333]) # product ids owned by a customer
encoded = base64.b64encode(BitMap.serialize(bm))

# Convert the Base64-encoded bytes to a string for storage or transmission
encoded_bm_str = encoded.decode('utf-8')

# Print the encoded bitmap
print(f"Encoded Bitmap: {encoded_bm_str}")
```
{% include copy.html %}

The script prints the following output:

```text
Encoded Bitmap: OjAAAAEAAAAAAAIAEAAAAG8A3gBNAQ==
```

For a `long` field, serialize the bitmap in the portable 64-bit Roaring format, for example, using the `BitMap64` class of PyRoaringBitMap.
{: .note}

Next, index the customer filter into the `customers` index. The document ID for the filter is the same as the ID for the corresponding customer (in this example, `customer123`). The `customer_filter` field contains the bitmap you generated for this customer:

```json
POST customers/_doc/customer123
{
  "customer_filter": "OjAAAAEAAAAAAAIAEAAAAG8A3gBNAQ=="
}
```
{% include copy-curl.html %}

Now you can run a `terms` query on the `products` index to look up a specific customer in the `customers` index. Because you're looking up a stored field instead of `_source`, set `store` to `true`. Set `value_type` to `bitmap` to specify that the looked-up value is a bitmap:

```json
GET /products/_search
{
  "query": {
    "terms": {
      "product_id": {
        "index": "customers",
        "id": "customer123",
        "path": "customer_filter",
        "store": true
      },
      "value_type": "bitmap"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the three products that the customer owns:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 120,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "name": "Product 1",
          "product_id": 111
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "name": "Product 2",
          "product_id": 222
        }
      },
      {
        "_index": "products",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "name": "Product 3",
          "product_id": 333
        }
      }
    ]
  }
}
```
</details>

You can also pass the bitmap directly in the `terms` query as a single-element array. For example, the following query passes the bitmap for `customer123`:

```json
GET /products/_search
{
  "query": {
    "terms": {
      "product_id": [
        "OjAAAAEAAAAAAAIAEAAAAG8A3gBNAQ=="
      ],
      "value_type": "bitmap"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the same three products:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

```json
{
  "took": 3,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "name": "Product 1",
          "product_id": 111
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "name": "Product 2",
          "product_id": 222
        }
      },
      {
        "_index": "products",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "name": "Product 3",
          "product_id": 333
        }
      }
    ]
  }
}
```
</details>
