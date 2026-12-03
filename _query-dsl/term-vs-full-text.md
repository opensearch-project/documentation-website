---
layout: default
title: Term-level and full-text queries compared
nav_order: 10
redirect_from:
  - /query-dsl/query-dsl/term-vs-full-text/
  - /opensearch/query-dsl/term-vs-full-text/
---

# Term-level and full-text queries compared

You can use both term-level and full-text queries to search text. Term-level queries are usually used to search structured data, and full-text queries are used for full-text search. The main difference between them is that term-level queries search for the exact term you specify, while full-text queries [analyze]({{site.url}}{{site.baseurl}}/analyzers/) the query string. The following table summarizes the differences between term-level and full-text queries.

| | Term-level queries | Full-text queries
:--- | :--- | :---
*Description* | Term-level queries answer which documents match a query. | Full-text queries answer how well the documents match a query.
*Analyzer* | The search term isn't analyzed. The query searches for the term exactly as you specify it. | The search term is analyzed using the search analyzer of the field, which by default is the same analyzer that was used to index the field. Your search term goes through the same analysis process as the field values.
*Relevance* | Most term-level queries assign the same relevance score to every matching document, so the order of results doesn't reflect how closely each document matches. | Full-text queries calculate a relevance score for each match and sort the results by decreasing order of relevance.
*Use case* | Use term-level queries when you want to match exact values such as numbers, dates, or tags and don't need the matches to be sorted by relevance. | Use full-text queries to match text fields and sort by relevance after taking into account factors like casing and stemming variants.

OpenSearch uses the BM25 ranking algorithm to calculate relevance scores. To learn more, see [Okapi BM25](https://en.wikipedia.org/wiki/Okapi_BM25).
{: .note }

## Choosing between term-level and full-text queries

To clarify the difference between full-text and term-level queries, consider the following two examples that search the `shakespeare` index, which contains the complete works of Shakespeare. In this index, `text_entry` is a `text` field and `speaker` is a `keyword` field.

### Example: Phrase search

In this example, you'll search the complete works of Shakespeare for the phrase "To be, or not to be" in the `text_entry` field.

First, use a term-level query for this search:

```json
GET shakespeare/_search
{
  "query": {
    "term": {
      "text_entry": "To be, or not to be"
    }
  }
}
```
{% include copy-curl.html %}

The response contains no matches, indicated by zero `hits`:

```json
{
  "took": 5,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 0,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  }
}
```

This is because the term "To be, or not to be" is searched literally in the inverted index, where only the analyzed values of the text fields are stored. Term-level queries aren't suited for searching analyzed text fields because they often yield unexpected results. When working with text data, use term-level queries only for fields mapped as `keyword`.

Now search for the same phrase using a full-text query:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "text_entry": "To be, or not to be"
    }
  }
}
```
{% include copy-curl.html %}

The search query "To be, or not to be" is analyzed into tokens in the same way as the `text_entry` field of the documents. The full-text query matches documents that contain any of the tokens and sorts the results by relevance score:

```json
{
  "took": 49,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 10000,
      "relation": "gte"
    },
    "max_score": 7.9178953,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "34229",
        "_score": 7.9178953,
        "_source": {
          "type": "line",
          "line_id": 34230,
          "play_name": "Hamlet",
          "speech_number": 19,
          "line_number": "3.1.64",
          "speaker": "HAMLET",
          "text_entry": "To be, or not to be: that is the question:"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "109930",
        "_score": 6.765011,
        "_source": {
          "type": "line",
          "line_id": 109931,
          "play_name": "A Winters Tale",
          "speech_number": 23,
          "line_number": "4.4.153",
          "speaker": "PERDITA",
          "text_entry": "Not like a corse; or if, not to be buried,"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "103117",
        "_score": 6.7194295,
        "_source": {
          "type": "line",
          "line_id": 103118,
          "play_name": "Twelfth Night",
          "speech_number": 53,
          "line_number": "1.3.95",
          "speaker": "SIR ANDREW",
          "text_entry": "will not be seen; or if she be, its four to one"
        }
      }
    ]
  }
}
```

For a list of all full-text queries, see [Full-text queries]({{site.url}}{{site.baseurl}}/query-dsl/full-text/index/).

### Example: Exact term search

If you want to search for an exact term like "HAMLET" in the `speaker` field and don't need the results to be sorted by relevance score, a term-level query is more efficient:

```json
GET shakespeare/_search
{
  "query": {
    "term": {
      "speaker": "HAMLET"
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents. All matches have the same relevance score:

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
      "value": 1582,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "32700",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 32701,
          "play_name": "Hamlet",
          "speech_number": 9,
          "line_number": "1.2.66",
          "speaker": "HAMLET",
          "text_entry": "[Aside]  A little more than kin, and less than kind."
        }
      },
      {
        "_index": "shakespeare",
        "_id": "32702",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 32703,
          "play_name": "Hamlet",
          "speech_number": 11,
          "line_number": "1.2.68",
          "speaker": "HAMLET",
          "text_entry": "Not so, my lord; I am too much i the sun."
        }
      },
      {
        "_index": "shakespeare",
        "_id": "32709",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 32710,
          "play_name": "Hamlet",
          "speech_number": 13,
          "line_number": "1.2.75",
          "speaker": "HAMLET",
          "text_entry": "Ay, madam, it is common."
        }
      }
    ]
  }
}
```

Term-level queries provide exact matches. If you search for "Hamlet", you don't receive any matches because `speaker` is a `keyword` field, which stores values exactly as they were indexed and does not analyze them. The search term "Hamlet" is also searched literally, so to get a match, you must enter exactly the same characters as the indexed value.
