---
layout: default
title: Keyword search
has_children: false
nav_order: 10
---

# Keyword search

By default, OpenSearch calculates document scores using the [Okapi BM25](https://en.wikipedia.org/wiki/Okapi_BM25) algorithm. BM25 is a keyword-based algorithm that performs lexical search for words that appear in the query.

When determining a document's relevance, BM25 considers the following factors, based on [term frequency/inverse document frequency (TF/IDF)](https://en.wikipedia.org/wiki/Tf%E2%80%93idf):

- _Term frequency_ stipulates that documents in which the search term appears more frequently are more relevant.

- _Inverse document frequency_ gives less weight to the words that commonly appear in all documents in the corpus (for example, articles like "the").

- _Field length normalization_ gives more weight to matches in shorter fields. A term that appears in a short title is more significant than the same term in a long description.

## Example

The following example query searches for the words `long live king` in the `shakespeare` index:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "text_entry": "long live king"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents, each with a relevance score in the `_score` field. The following response is shortened to two documents:

```json
{
  "took": 7,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 2352,
      "relation": "eq"
    },
    "max_score": 8.537016,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "32437",
        "_score": 8.537016,
        "_source": {
          "type": "line",
          "line_id": 32438,
          "play_name": "Hamlet",
          "speech_number": 3,
          "line_number": "1.1.3",
          "speaker": "BERNARDO",
          "text_entry": "Long live the king!"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "83798",
        "_score": 7.510594,
        "_source": {
          "type": "line",
          "line_id": 83799,
          "play_name": "Richard III",
          "speech_number": 42,
          "line_number": "3.7.242",
          "speaker": "BUCKINGHAM",
          "text_entry": "Long live Richard, Englands royal king!"
        }
      }
    ]
  }
}
```

## Similarity algorithms

A similarity algorithm determines how OpenSearch scores matching documents. The following table lists the built-in similarity algorithms that you can specify by name in a field mapping.

Algorithm | Description
:--- | :---
`BM25` | The default [Okapi BM25](https://en.wikipedia.org/wiki/Okapi_BM25) similarity algorithm, implemented by Lucene's `BM25Similarity`.
`boolean` | Assigns terms a score equal to their boost value. Use `boolean` similarity when you want document scores to be based only on whether the terms match.

You can also configure a custom similarity in the index settings using the `BM25`, `LegacyBM25`, `DFR`, `DFI`, `IB`, `LMDirichlet`, `LMJelinekMercer`, or `scripted` type. For more information, see [Similarity]({{site.url}}{{site.baseurl}}/im-plugin/similarity/).

Starting with OpenSearch 3.0, the `BM25` similarity uses Lucene's `BM25Similarity`. This implementation omits the constant factor of `k1 + 1` from the numerator of the BM25 formula (see the corresponding [Lucene GitHub issue](https://github.com/apache/lucene/issues/9609)). As a result, scores are lower than in earlier versions, by a factor of about 2.2 when `k1` has the default value of `1.2`. The order of the results doesn't change because the constant factor applies to every document. If your application compares scores to fixed thresholds, such as `min_score` values, adjust the thresholds when you upgrade. To keep the scores from earlier versions, use the `LegacyBM25` similarity. For more information, see [Configuring legacy BM25 similarity](#configuring-legacy-bm25-similarity).
{: .note}

## Specifying similarity

You can specify the similarity algorithm in the `similarity` parameter when configuring mappings at the field level.

For example, the following request specifies the `boolean` similarity for the `boolean_field`. The `bm25_field` uses the default `BM25` similarity:

```json
PUT /sample-index
{
  "mappings": {
    "properties": {
      "bm25_field": {
        "type": "text"
      },
      "boolean_field": {
        "type": "text",
        "similarity": "boolean"
      }
    }
  }
}
```
{% include copy-curl.html %}

Index a document containing the same text in both fields:

```json
PUT /sample-index/_doc/1
{
  "bm25_field": "Wireless noise-canceling headphones with wireless charging case",
  "boolean_field": "Wireless noise-canceling headphones with wireless charging case"
}
```
{% include copy-curl.html %}

Search the `boolean_field` for two words:

```json
GET /sample-index/_search
{
  "query": {
    "match": {
      "boolean_field": "wireless headphones"
    }
  }
}
```
{% include copy-curl.html %}

Each matching term contributes its boost value of `1` to the score, so the document's score is `2`. The number of times that a term appears in the field and the length of the field don't affect the score:

```json
{
  "took": 2,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 1,
      "relation": "eq"
    },
    "max_score": 2.0,
    "hits": [
      {
        "_index": "sample-index",
        "_id": "1",
        "_score": 2.0,
        "_source": {
          "bm25_field": "Wireless noise-canceling headphones with wireless charging case",
          "boolean_field": "Wireless noise-canceling headphones with wireless charging case"
        }
      }
    ]
  }
}
```

## Configuring BM25 similarity

To change the BM25 parameters, define a custom similarity of the `BM25` type in the index settings and then apply it to a field in the mappings:

```json
PUT /sample-index
{
  "settings": {
    "index": {
      "similarity": {
        "custom_similarity": {
          "type": "BM25",
          "k1": 1.2,
          "b": 0.75,
          "discount_overlaps": true
        }
      }
    }
  },
  "mappings": {
    "properties": {
      "title": {
        "type": "text",
        "similarity": "custom_similarity"
      }
    }
  }
}
```
{% include copy-curl.html %}

The `BM25` similarity supports the following parameters.

Parameter | Data type | Description
:--- | :--- | :---
`k1` | Float | Determines nonlinear term frequency normalization (saturation) properties. Must be `0` or greater. Default is `1.2`.
`b` | Float | Determines the degree to which document length normalizes term frequency values. Valid values are between `0` and `1`. Default is `0.75`.
`discount_overlaps` | Boolean | Determines whether overlap tokens (tokens with zero position increment) are ignored when computing the norm. Default is `true` (overlap tokens do not count when computing the norm).

To apply a similarity to all fields in an index, name it `default`. For more information, see [Similarity]({{site.url}}{{site.baseurl}}/im-plugin/similarity/).

## Configuring legacy BM25 similarity

The `LegacyBM25` similarity is deprecated and will be removed in a future version.
{: .warning}

The `LegacyBM25` similarity uses the BM25 implementation from OpenSearch versions earlier than 3.0, which includes the constant factor of `k1 + 1` in the scores. To keep the scores from earlier versions, define a similarity of the `LegacyBM25` type. The following request names the similarity `default` so that it applies to all fields in the index:

```json
PUT /sample-index
{
  "settings": {
    "index": {
      "similarity": {
        "default": {
          "type": "LegacyBM25",
          "k1": 1.2,
          "b": 0.75
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

## Next steps

- Learn about [query and filter context]({{site.url}}{{site.baseurl}}/query-dsl/query-filter-context/).
- Learn about the [query types]({{site.url}}{{site.baseurl}}/query-dsl/index/) that OpenSearch supports.
