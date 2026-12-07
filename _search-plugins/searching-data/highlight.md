---
layout: default
title: Highlight query matches
parent: Customizing search results
nav_order: 70
redirect_from:
  - /opensearch/search/highlight/
---

# Highlight query matches

Highlighting marks the parts of a field that match the search query so that you can show users where the query matched. When you request highlighting, each hit in the response contains a `highlight` object that lists the matching fragments of each highlighted field.

To highlight query matches, add a `highlight` object to the request body at the same level as `query` and list the fields to highlight in its `fields` object:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "text_entry": "life"
    }
  },
  "size": 3,
  "highlight": {
    "fields": {
      "text_entry": {}
    }
  }
}
```
{% include copy-curl.html %}

In the response, each hit contains a `highlight` object in which the matching terms are enclosed in `<em>` tags:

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
      "value": 805,
      "relation": "eq"
    },
    "max_score": 3.3864758,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "33765",
        "_score": 3.3864758,
        "_source": {
          "type": "line",
          "line_id": 33766,
          "play_name": "Hamlet",
          "speech_number": 60,
          "line_number": "2.2.233",
          "speaker": "HAMLET",
          "text_entry": "my life, except my life."
        },
        "highlight": {
          "text_entry": [
            "my <em>life</em>, except my <em>life</em>."
          ]
        }
      },
      {
        "_index": "shakespeare",
        "_id": "51877",
        "_score": 3.1241102,
        "_source": {
          "type": "line",
          "line_id": 51878,
          "play_name": "King Lear",
          "speech_number": 18,
          "line_number": "4.6.52",
          "speaker": "EDGAR",
          "text_entry": "The treasury of life, when life itself"
        },
        "highlight": {
          "text_entry": [
            "The treasury of <em>life</em>, when <em>life</em> itself"
          ]
        }
      },
      {
        "_index": "shakespeare",
        "_id": "39245",
        "_score": 3.0076036,
        "_source": {
          "type": "line",
          "line_id": 39246,
          "play_name": "Henry V",
          "speech_number": 7,
          "line_number": "4.7.31",
          "speaker": "FLUELLEN",
          "text_entry": "mark Alexanders life well, Harry of Monmouths life"
        },
        "highlight": {
          "text_entry": [
            "mark Alexanders <em>life</em> well, Harry of Monmouths <em>life</em>"
          ]
        }
      }
    ]
  }
}
```

The highlighter works on the original field text. OpenSearch loads the text from the stored field if the field mapping sets `store` to `true`. If the field is not stored, OpenSearch loads the text from the `_source` field. To always load the text from `_source`, set the `force_source` parameter to `true`.

Highlighting marks the original terms even when the search uses synonyms or stemming.
{: .note}

## Methods of obtaining offsets

To highlight a term, the highlighter needs the start and end character offsets of the term in the original text. The highlighter can obtain the offsets from the following sources:

- Postings: When documents are indexed, OpenSearch builds an inverted index that maps each analyzed term to the documents that contain it. These mappings are called _postings_. If you set the `index_options` parameter to `offsets` when mapping a [text field]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/), OpenSearch also stores the start and end character offsets of each term in the postings. During highlighting, the highlighter reruns the original query directly on the postings to locate each term, so it does not need to reanalyze the text. Storing offsets makes highlighting more efficient for large fields. Offsets require additional disk space but less than term vectors.

- Term vectors: If you set the [`term_vector` parameter]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/#term-vector-parameter) to `with_positions_offsets` when mapping a text field, the highlighter uses the term vectors to highlight the field. Term vectors require the most disk space. However, they make highlighting faster for fields larger than 1 MB and for multi-term queries such as `prefix` or `wildcard` because term vectors provide access to the dictionary of terms for each document.

- Text reanalysis: If neither postings with offsets nor term vectors are available, the highlighter reanalyzes the text. For each document and each field to highlight, the highlighter creates a small in-memory index and reruns the original query through the Lucene query execution planner to access low-level match information for the current document. Reanalyzing text works well in most use cases but requires more memory and time for large fields.

## Fragmenting and scoring text

To build a highlight, a highlighter splits the field text into fragments, scores the fragments against the query, and returns the best-scoring fragments with the matching terms enclosed in the highlighting tags. The highlighter types differ in the following ways:

- Splitting text into fragments: The `plain` highlighter splits the text purely by length: it starts a new fragment each time the text exceeds the next multiple of `fragment_size`. As a result, a fragment can start or end in the middle of a sentence or with a punctuation mark. The `unified` and `fvh` highlighters use sentence boundaries, so a fragment contains whole sentences when `fragment_size` allows.
- Scoring fragments: The `plain` highlighter scores a fragment by the number of unique query terms it contains, where each term contributes its boost (by default, 1). The `fvh` highlighter counts every occurrence of a query term. The `unified` highlighter scores fragments using the BM25 algorithm. Use the `number_of_fragments` parameter to specify how many of the best fragments to return.
- Highlighting terms: Highlighters extract the individual terms, phrases, and prefixes from the query and highlight them in the selected fragments. They do not evaluate the Boolean logic of the query. For more information, see [Query limitations](#query-limitations).

For example, create an index for product reviews:

```json
PUT /product-reviews
{
  "mappings": {
    "properties": {
      "product": {
        "type": "text",
        "analyzer": "english"
      },
      "review": {
        "type": "text",
        "analyzer": "english"
      }
    }
  }
}
```
{% include copy-curl.html %}

Add a review to the index:

```json
PUT /product-reviews/_doc/1?refresh=true
{
  "product": "Ridgeline two-person tent",
  "review": "The tent kept us dry during two nights of heavy rain. Setting it up took ten minutes. The only problem was the zipper on the tent door, which jammed twice. Overall, a great tent for the price."
}
```
{% include copy-curl.html %}

The following request highlights `tent` using the `plain` highlighter with a `fragment_size` of 40 characters:

```json
GET /product-reviews/_search
{
  "query": {
    "match": {
      "review": "tent"
    }
  },
  "highlight": {
    "number_of_fragments": 3,
    "fields": {
      "review": {
        "type": "plain",
        "fragment_size": 40
      }
    }
  }
}
```
{% include copy-curl.html %}

The `plain` highlighter splits the text by length, so the third fragment starts with the period that ends the preceding sentence:

```json
"highlight": {
  "review": [
    "The <em>tent</em> kept us dry during two nights",
    " on the <em>tent</em> door, which jammed twice",
    ". Overall, a great <em>tent</em> for the price."
  ]
}
```

If you run the same request using the `unified` highlighter, each fragment starts at the beginning of a sentence:

```json
"highlight": {
  "review": [
    "The <em>tent</em> kept us dry during two nights of",
    "The only problem was the zipper on the <em>tent</em>",
    "Overall, a great <em>tent</em> for the price."
  ]
}
```

## Highlighter types

OpenSearch supports four highlighter types: `unified`, `fvh` (fast vector highlighter), `plain`, and `semantic`.

The following table lists the method of obtaining offsets for each highlighter type.

Highlighter | Method of obtaining offsets
:--- | :---
[`unified`](#the-unified-highlighter) | Term vectors if `term_vector` is set to `with_positions_offsets`,<br> postings if `index_options` is set to `offsets`, <br> text reanalysis if neither is set.
[`fvh`](#the-fvh-highlighter) | Term vectors.
[`plain`](#the-plain-highlighter) | Text reanalysis.
[`semantic`](#the-semantic-highlighter) | Model inference.

### Setting the highlighter type

To set the highlighter type, specify it in the `type` field:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "text_entry": "life"
    }
  },
  "highlight": {
    "fields": {
      "text_entry": { "type": "plain" }
    }
  }
}
```
{% include copy-curl.html %}

### The `unified` highlighter

The `unified` highlighter is based on the Lucene Unified Highlighter and is the default highlighter in OpenSearch. It divides the text into sentences and treats those sentences as individual documents, scoring them in terms of similarity using the BM25 algorithm. The `unified` highlighter supports exact phrase and multi-term highlighting, including fuzzy, prefix, and regex. If you use complex queries to highlight multiple fields in multiple documents, we recommend using the `unified` highlighter on fields indexed with postings offsets or term vectors.

### The `fvh` highlighter

The `fvh` highlighter is based on the Lucene Fast Vector Highlighter. To use this highlighter, set the `term_vector` mapping parameter to `with_positions_offsets` for the highlighted field, which increases the index size. The `fvh` highlighter can combine matched terms from multiple fields into one result. It can also assign weights to matches depending on their positions, so you can sort phrase matches higher than term matches when highlighting a query that boosts phrase matches over term matches. Additionally, you can configure the boundaries of the returned text fragments using the `boundary_scanner` parameter and highlight different terms using different tags.

### The `plain` highlighter

The `plain` highlighter is based on the standard Lucene highlighter. It requires the highlighted fields to be stored either individually or in the `_source` field. The `plain` highlighter mirrors the query matching logic, in particular word importance and positions in phrase queries. It works for most use cases but may be slow for large fields because it has to reanalyze the text to be highlighted.

### The `semantic` highlighter
**Introduced 3.0**
{: .label .label-purple }

The `semantic` highlighter uses a machine learning (ML) model to identify and highlight the sentences in a text field that are most semantically relevant to the query. The highlighter sends the field content to a deployed ML model for inference, so it can highlight contextually relevant sentences even when they don't contain the query terms. The `semantic` highlighter highlights whole sentences.

The `semantic` highlighter supports two processing modes:

- Single inference mode (default): Sends one inference request to the model for each document. Supports both local and externally hosted models.
- [Batch inference mode](#batch-inference-mode): Sends the content of all documents to the model in a single inference request, which reduces latency when the response contains many documents. Requires an externally hosted model.

For production environments, we recommend using externally hosted models with batch inference mode enabled.
{: .tip}

For examples, see [Using semantic highlighting](#using-semantic-highlighting).

## Highlighting parameters

You can specify most highlighting parameters at the global level, in the `highlight` object, or at the field level, in a field object within `fields`. Field-level settings override global settings. For an example, see [Overriding global settings](#overriding-global-settings).

The following table describes the highlighting parameters.

Parameter | Description
:--- | :---
`type` | The highlighter to use. Valid values are `unified`, `fvh`, `plain`, and `semantic`. Default is `unified`.
`fields` | The fields to highlight. Can be specified only at the global level. Field names support wildcard expressions. For example, set `fields` to `my_field*` to highlight all fields whose names start with `my_field`. When you use a wildcard expression, only `text`, `match_only_text`, and `keyword` fields are highlighted. To highlight a field of another type, specify the field name explicitly.
`force_source` | If `true`, the highlighter loads the field text from the `_source` field even if the field is stored separately. Default is `false`.
`require_field_match` | If `true`, only fields that contain a query match are highlighted. To highlight all fields listed in `fields`, set this parameter to `false`. Default is `true`.
`pre_tags` | The tags to insert before each highlighted term, specified as an array of strings. Default is `["<em>"]`. Only the `fvh` highlighter uses more than one tag. The other highlighters use the first tag in the array.
`post_tags` | The tags to insert after each highlighted term, specified as an array of strings. Default is `["</em>"]`. Only the `fvh` highlighter uses more than one tag. The other highlighters use the first tag in the array.
`tags_schema` | Set this parameter to `styled` to use the built-in tag schema. Can be specified only at the global level. In the `styled` schema, the `pre_tags` are `<em class="hlt1">`, `<em class="hlt2">`, `<em class="hlt3">`, `<em class="hlt4">`, `<em class="hlt5">`, `<em class="hlt6">`, `<em class="hlt7">`, `<em class="hlt8">`, `<em class="hlt9">`, and `<em class="hlt10">`, and the `post_tags` are `</em>`.
`boundary_chars` | A string containing all boundary characters used when `boundary_scanner` is set to `chars`. Default is `".,!? \t\n"`.
`boundary_scanner` | Specifies how to split the highlighted fragments. Valid only for the `unified` and `fvh` highlighters. Valid values are the following:<br>- `sentence`: Split highlighted fragments at sentence boundaries, as defined by the [BreakIterator](https://docs.oracle.com/javase/8/docs/api/java/text/BreakIterator.html). You can specify the BreakIterator's locale in the `boundary_scanner_locale` parameter. Default for the `unified` highlighter. <br>- `word`: Split highlighted fragments at word boundaries, as defined by the [BreakIterator](https://docs.oracle.com/javase/8/docs/api/java/text/BreakIterator.html). You can specify the BreakIterator's locale in the `boundary_scanner_locale` parameter.<br>- `chars`: Split highlighted fragments at any character listed in `boundary_chars`. Valid only for the `fvh` highlighter. Default for the `fvh` highlighter.
`boundary_scanner_locale` | The [locale](https://docs.oracle.com/javase/8/docs/api/java/util/Locale.html) that the `boundary_scanner` uses to find sentence and word boundaries. Valid values are language tags (for example, `"en-US"`). Default is [Locale.ROOT](https://docs.oracle.com/javase/8/docs/api/java/util/Locale.html#ROOT).
`boundary_max_scan` | How far to scan for boundary characters when `boundary_scanner` is set to `chars`. Valid only for the `fvh` highlighter. Default is `20`.
`encoder` | Specifies whether to HTML-encode the highlighted fragment before returning it. Can be specified only at the global level. Valid values are `default` (no encoding) or `html` (escape the HTML in the text, and then insert the highlighting tags). For example, if the field text is `<h3>Great tent</h3>` and `encoder` is set to `html`, the highlighted text is `"&lt;h3&gt;Great <em>tent</em>&lt;&#x2F;h3&gt;"`. Default is `default`.
`fragmenter` | Specifies how to split text into highlighted fragments. Valid only for the `plain` highlighter. Valid values are the following:<br>- `span` (default): Splits text into fragments of the same size but tries not to split text between highlighted terms. <br>- `simple`: Splits text into fragments of the same size.
`fragment_offset` | The character offset from which to start highlighting. Can be specified only at the field level. Valid only for the `fvh` highlighter.
`fragment_size` | The size of a highlighted fragment, specified as the number of characters. If `number_of_fragments` is set to `0`, `fragment_size` is ignored. Default is `100`.
`number_of_fragments` | The maximum number of fragments to return. If `number_of_fragments` is set to `0`, OpenSearch returns the entire field content with the matches highlighted. Default is `5`.
`order` | The sort order for the highlighted fragments. Valid values are `none` (return the fragments in the order in which they appear in the field) and `score` (sort the fragments by relevance). Each highlighter uses a different algorithm to calculate relevance scores. Default is `none`.
`highlight_query` | A query whose matches are highlighted in place of the search query matches. For more information, see [Specifying a highlight query](#specifying-a-highlight-query).
`matched_fields` | Combines matches from multiple fields to highlight one field. Can be specified only at the field level. Valid only for the `unified` and `fvh` highlighters. For more information, see [Combining matches from different fields to highlight one field](#combining-matches-from-different-fields-to-highlight-one-field).
`no_match_size` | The number of characters, starting from the beginning of the field, to return if the field contains no matching fragments to highlight. Default is `0`.
`phrase_limit` | The maximum number of matching phrases in a document to analyze. Limits the memory that the `fvh` highlighter consumes. If you use `matched_fields`, `phrase_limit` applies to each matched field separately. A higher `phrase_limit` increases query time and memory consumption. Valid only for the `fvh` highlighter. Default is `256`.
`max_analyzer_offset` | The maximum number of characters to analyze for highlighting. The highlighter highlights only the matches within the first `max_analyzer_offset` characters of the field. Must not exceed the value of the `index.highlight.max_analyzed_offset` index setting (default `1000000`). For more information, see [Highlighting long fields](#highlighting-long-fields).
`options` | An object containing highlighter-specific options. Used by the `semantic` highlighter. For more information, see [Semantic highlighter options](#semantic-highlighter-options).

The `unified` highlighter's sentence scanner splits sentences larger than `fragment_size` at the first word boundary after `fragment_size` is reached. To return whole sentences without splitting them, set `fragment_size` to `0`.
{: .note}

### Highlighting long fields

When a highlighter needs to reanalyze the text of a field, OpenSearch limits the number of characters it analyzes to the value of the `index.highlight.max_analyzed_offset` index setting (default `1000000`). If a field that must be reanalyzed is longer than this limit, the entire search request fails. The `plain` highlighter always reanalyzes text. The `unified` highlighter reanalyzes text only for fields indexed without offsets or term vectors, and the `fvh` highlighter never reanalyzes text.

To highlight long fields without failing the request, set `max_analyzer_offset` to a value lower than `index.highlight.max_analyzed_offset`. The highlighter then analyzes only the first `max_analyzer_offset` characters of the field and highlights the matches within them.

### Semantic highlighter options

The `semantic` highlighter supports the following fields in the `options` object. You can specify the `options` object at the global or field level.

Field | Data type | Description
:--- | :--- | :---
`model_id` | String | The ID of the deployed ML model to use for highlighting. Required. In batch inference mode, the model must be an externally hosted model. For more information, see [Connecting to externally hosted models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/).
`max_inference_batch_size` | Integer | The maximum number of documents to include in each inference request in batch inference mode. If the number of documents to highlight exceeds this value, OpenSearch sends the documents in batches of this size. Default is `100`.
`encoder` | String | Specifies whether to HTML-encode the highlighted fragment before returning it. The `semantic` highlighter does not use the `encoder` highlighting parameter, so specify this field in the `options` object. Valid values are `default` (no encoding) and `html`. Default is `default`.
`no_match_size` | Integer | The number of characters, starting from the beginning of the field, to return if the model finds no relevant sentence in the field. The `semantic` highlighter does not use the `no_match_size` highlighting parameter, so specify this field in the `options` object. Default is `0`.

## Changing the highlighting tags

Design your application code to parse the results from the `highlight` object and perform an action on the search terms, such as changing their color or applying bold or italic formatting.

To change the default `em` tags, specify the new tags in the `pre_tags` and `post_tags` parameters:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "play_name": "Henry IV"
    }
  },
  "size": 3,
  "highlight": {
    "pre_tags": [
      "<strong>"
    ],
    "post_tags": [
      "</strong>"
    ],
    "fields": {
      "play_name": {}
    }
  }
}
```
{% include copy-curl.html %}

In the response, the play name is enclosed in the new tags:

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
      "value": 3205,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "0",
        "_score": 1.0,
        "_source": {
          "type": "act",
          "line_id": 1,
          "play_name": "Henry IV",
          "speech_number": "",
          "line_number": "",
          "speaker": "",
          "text_entry": "ACT I"
        },
        "highlight": {
          "play_name": [
            "<strong>Henry IV</strong>"
          ]
        }
      },
      {
        "_index": "shakespeare",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "type": "scene",
          "line_id": 2,
          "play_name": "Henry IV",
          "speech_number": "",
          "line_number": "",
          "speaker": "",
          "text_entry": "SCENE I. London. The palace."
        },
        "highlight": {
          "play_name": [
            "<strong>Henry IV</strong>"
          ]
        }
      },
      {
        "_index": "shakespeare",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 3,
          "play_name": "Henry IV",
          "speech_number": "",
          "line_number": "",
          "speaker": "",
          "text_entry": "Enter KING HENRY, LORD JOHN OF LANCASTER, the EARL of WESTMORELAND, SIR WALTER BLUNT, and others"
        },
        "highlight": {
          "play_name": [
            "<strong>Henry IV</strong>"
          ]
        }
      }
    ]
  }
}
```

## Overriding global settings

You can specify highlighting parameters globally and override them for individual fields. The following request sets `number_of_fragments` and `fragment_size` globally. For the `product` field, it returns the entire field content by setting `number_of_fragments` to `0`. For the `review` field, it sorts the fragments by relevance and uses `<strong>` tags:

```json
GET /product-reviews/_search
{
  "_source": false,
  "query": {
    "multi_match": {
      "query": "tent",
      "fields": ["product", "review"]
    }
  },
  "highlight": {
    "number_of_fragments": 2,
    "fragment_size": 60,
    "fields": {
      "product": {
        "number_of_fragments": 0
      },
      "review": {
        "order": "score",
        "pre_tags": ["<strong>"],
        "post_tags": ["</strong>"]
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the entire `product` field and the two best-scoring fragments of the `review` field:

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
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.2054872,
    "hits": [
      {
        "_index": "product-reviews",
        "_id": "1",
        "_score": 0.2054872,
        "highlight": {
          "product": [
            "Ridgeline two-person <em>tent</em>"
          ],
          "review": [
            "Overall, a great <strong>tent</strong> for the price.",
            "The <strong>tent</strong> kept us dry during two nights of heavy rain."
          ]
        }
      }
    ]
  }
}
```

## Controlling highlighted fragments

To return the entire field content with the matches highlighted, set `number_of_fragments` to `0`. This is useful for short fields, such as titles. To return the beginning of a field that contains no matches, set `no_match_size` to the number of characters to return.

The following request searches the `review` field and returns the entire review with the matches highlighted. It also returns the first 20 characters of the `product` field, which contains no matches:

```json
GET /product-reviews/_search
{
  "_source": false,
  "query": {
    "match": {
      "review": "zipper"
    }
  },
  "highlight": {
    "fields": {
      "review": {
        "number_of_fragments": 0
      },
      "product": {
        "no_match_size": 20
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the entire `review` field and the beginning of the `product` field:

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
      "value": 1,
      "relation": "eq"
    },
    "max_score": 0.13076457,
    "hits": [
      {
        "_index": "product-reviews",
        "_id": "1",
        "_score": 0.13076457,
        "highlight": {
          "product": [
            "Ridgeline two-person"
          ],
          "review": [
            "The tent kept us dry during two nights of heavy rain. Setting it up took ten minutes. The only problem was the <em>zipper</em> on the tent door, which jammed twice. Overall, a great tent for the price."
          ]
        }
      }
    ]
  }
}
```

## Specifying a highlight query

By default, OpenSearch highlights only the matches of the search query. If you use a fast query to get document matches and a slower query, such as a `rescore_query`, to refine the results, you can highlight the matches of the refined query by specifying a `highlight_query`. OpenSearch highlights only the matches of the `highlight_query` and does not check whether the `highlight_query` matches the search query. If the `highlight_query` doesn't include the search query, terms that matched the document may not be highlighted, and terms that didn't match may be highlighted. Therefore, include the search query in the `highlight_query`, as in the following example:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "text_entry": {
        "query": "thats my name"
      }
    }
  },
  "rescore": {
    "window_size": 20,
    "query": {
      "rescore_query": {
        "match_phrase": {
          "text_entry": {
            "query": "thats my name",
            "slop": 1
          }
        }
      },
      "rescore_query_weight": 5
    }
  },
  "_source": false,
  "size": 3,
  "highlight": {
    "order": "score",
    "fields": {
      "text_entry": {
        "highlight_query": {
          "bool": {
            "must": {
              "match": {
                "text_entry": {
                  "query": "thats my name"
                }
              }
            },
            "should": {
              "match_phrase": {
                "text_entry": {
                  "query": "that is my name",
                  "slop": 1,
                  "boost": 10.0
                }
              }
            },
            "minimum_should_match": 0
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the highlighted matches of the `highlight_query`:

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
      "value": 10000,
      "relation": "gte"
    },
    "max_score": 44.01722,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "23454",
        "_score": 44.01722,
        "highlight": {
          "text_entry": [
            "Ay, <em>thats</em> <em>my</em> <em>name</em>."
          ]
        }
      },
      {
        "_index": "shakespeare",
        "_id": "9221",
        "_score": 41.201828,
        "highlight": {
          "text_entry": [
            "Alexander Iden, <em>thats</em> <em>my</em> <em>name</em>;"
          ]
        }
      },
      {
        "_index": "shakespeare",
        "_id": "23329",
        "_score": 4.7640457,
        "highlight": {
          "text_entry": [
            "<em>Thats</em> <em>my</em> sister."
          ]
        }
      }
    ]
  }
}
```

## Combining matches from different fields to highlight one field

Using the `unified` or `fvh` highlighter, you can combine matches from different fields to highlight one field. The most common use case for this functionality is highlighting text that is analyzed in different ways and kept in multi-fields. If you use the `fvh` highlighter, all fields in the `matched_fields` list must have the `term_vector` mapping parameter set to `with_positions_offsets`. Only the field in which the matches are combined is loaded, so only that field benefits from having its `store` mapping parameter set to `true`.

### Example

Create an index in which the `text_entry` field is analyzed using the `standard` analyzer and has an `english` subfield that is analyzed using the `english` analyzer:

```json
PUT shakespeare-multifield
{
  "mappings": {
    "properties": {
      "text_entry": {
        "type": "text",
        "term_vector": "with_positions_offsets",
        "fields": {
          "english": {
            "type": "text",
            "analyzer": "english",
            "term_vector": "with_positions_offsets"
          }
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

Copy the documents from the `shakespeare` index into the new index:

```json
POST _reindex
{
  "source": {
    "index": "shakespeare"
  },
  "dest": {
    "index": "shakespeare-multifield"
  }
}
```
{% include copy-curl.html %}

The `standard` analyzer splits the `text_entry` field into individual words. You can confirm this by using the Analyze API:

```json
GET shakespeare-multifield/_analyze
{
  "text": "bragging of thine",
  "field": "text_entry"
}
```
{% include copy-curl.html %}

The response contains the original string split on white space:

```json
{
  "tokens": [
    {
      "token": "bragging",
      "start_offset": 0,
      "end_offset": 8,
      "type": "<ALPHANUM>",
      "position": 0
    },
    {
      "token": "of",
      "start_offset": 9,
      "end_offset": 11,
      "type": "<ALPHANUM>",
      "position": 1
    },
    {
      "token": "thine",
      "start_offset": 12,
      "end_offset": 17,
      "type": "<ALPHANUM>",
      "position": 2
    }
  ]
}
```

The `english` analyzer not only splits the string into words but also stems the tokens and removes stopwords. You can confirm this by using the Analyze API with the `text_entry.english` field:

```json
GET shakespeare-multifield/_analyze
{
  "text": "bragging of thine",
  "field": "text_entry.english"
}
```
{% include copy-curl.html %}

The response contains the stemmed words:

```json
{
  "tokens": [
    {
      "token": "brag",
      "start_offset": 0,
      "end_offset": 8,
      "type": "<ALPHANUM>",
      "position": 0
    },
    {
      "token": "thine",
      "start_offset": 12,
      "end_offset": 17,
      "type": "<ALPHANUM>",
      "position": 2
    }
  ]
}
```

To search for all forms of the word `bragging`, use the following query:

```json
GET shakespeare-multifield/_search
{
  "_source": false,
  "query": {
    "query_string": {
      "query": "text_entry.english:bragging",
      "fields": [
        "text_entry"
      ]
    }
  },
  "highlight": {
    "order": "score",
    "fields": {
      "text_entry": {
        "matched_fields": [
          "text_entry",
          "text_entry.english"
        ],
        "type": "fvh"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response highlights all forms of the word "bragging" in the `text_entry` field:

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
      "value": 26,
      "relation": "eq"
    },
    "max_score": 4.615305,
    "hits": [
      {
        "_index": "shakespeare-multifield",
        "_id": "56666",
        "_score": 4.615305,
        "highlight": {
          "text_entry": [
            "Is left this vault to <em>brag</em> of."
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "71445",
        "_score": 4.2202396,
        "highlight": {
          "text_entry": [
            "As under privilege of age to <em>brag</em>"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "86782",
        "_score": 4.2202396,
        "highlight": {
          "text_entry": [
            "<em>Brags</em> of his substance, not of ornament:"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "44531",
        "_score": 3.8874764,
        "highlight": {
          "text_entry": [
            "A ramping fool, to <em>brag</em> and stamp and swear"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "63208",
        "_score": 3.8874764,
        "highlight": {
          "text_entry": [
            "A thousand raw tricks of these <em>bragging</em> Jacks,"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "73026",
        "_score": 3.8874764,
        "highlight": {
          "text_entry": [
            "but for <em>bragging</em> and telling her fantastical lies:"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "85974",
        "_score": 3.8874764,
        "highlight": {
          "text_entry": [
            "And, to say truth, Verona <em>brags</em> of him"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "96800",
        "_score": 3.8874764,
        "highlight": {
          "text_entry": [
            "Agree these deeds with that proud <em>brag</em> of thine,"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "18189",
        "_score": 3.603354,
        "highlight": {
          "text_entry": [
            "and Caesars thrasonical <em>brag</em> of I came, saw, and"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "32054",
        "_score": 3.603354,
        "highlight": {
          "text_entry": [
            "And then a mind put int, either our <em>brags</em>"
          ]
        }
      }
    ]
  }
}
```

To score the original form of the word "bragging" higher, you can boost the `text_entry` field:

```json
GET shakespeare-multifield/_search
{
  "_source": false,
  "query": {
    "query_string": {
      "query": "bragging",
      "fields": [
        "text_entry^5",
        "text_entry.english"
      ]
    }
  },
  "highlight": {
    "order": "score",
    "fields": {
      "text_entry": {
        "matched_fields": [
          "text_entry",
          "text_entry.english"
        ],
        "type": "fvh"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response lists documents that contain the word "bragging" first:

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
      "value": 26,
      "relation": "eq"
    },
    "max_score": 22.612207,
    "hits": [
      {
        "_index": "shakespeare-multifield",
        "_id": "45739",
        "_score": 22.612207,
        "highlight": {
          "text_entry": [
            "Of <em>bragging</em> horror: so shall inferior eyes,"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "63208",
        "_score": 21.398748,
        "highlight": {
          "text_entry": [
            "A thousand raw tricks of these <em>bragging</em> Jacks,"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "68474",
        "_score": 21.398748,
        "highlight": {
          "text_entry": [
            "Thou coward, art thou <em>bragging</em> to the stars,"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "73026",
        "_score": 21.398748,
        "highlight": {
          "text_entry": [
            "but for <em>bragging</em> and telling her fantastical lies:"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "39816",
        "_score": 20.308895,
        "highlight": {
          "text_entry": [
            "armour on my back, under the correction of <em>bragging</em>"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "63200",
        "_score": 20.308895,
        "highlight": {
          "text_entry": [
            "Like a fine <em>bragging</em> youth, and tell quaint lies,"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "56666",
        "_score": 4.615305,
        "highlight": {
          "text_entry": [
            "Is left this vault to <em>brag</em> of."
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "71445",
        "_score": 4.2202396,
        "highlight": {
          "text_entry": [
            "As under privilege of age to <em>brag</em>"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "86782",
        "_score": 4.2202396,
        "highlight": {
          "text_entry": [
            "<em>Brags</em> of his substance, not of ornament:"
          ]
        }
      },
      {
        "_index": "shakespeare-multifield",
        "_id": "44531",
        "_score": 3.8874764,
        "highlight": {
          "text_entry": [
            "A ramping fool, to <em>brag</em> and stamp and swear"
          ]
        }
      }
    ]
  }
}
```

## Using semantic highlighting

Before using the `semantic` highlighter, you must configure and deploy a sentence highlighting model. For more information about using ML models in OpenSearch, see [Integrating ML models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/integrating-ml-models/). For information about OpenSearch-provided sentence highlighting models, see [Semantic sentence highlighting models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/pretrained-models/#semantic-sentence-highlighting-models). For a step-by-step guide, see [Using semantic highlighting]({{site.url}}{{site.baseurl}}/tutorials/vector-search/semantic-highlighting-tutorial/).

### Single inference mode

To use the `semantic` highlighter, set `type` to `semantic` for the field and provide the ID of the deployed sentence highlighting model in the `model_id` field of the `options` object. The following request uses a `neural` query to find documents related to `treatments for neurodegenerative diseases` and highlights the most relevant sentence in each document:

```json
GET /neural-search-index/_search
{
  "_source": {
    "excludes": ["text_embedding"]
  },
  "query": {
    "neural": {
      "text_embedding": {
        "query_text": "treatments for neurodegenerative diseases",
        "model_id": "<text-embedding-model-id>",
        "k": 5
      }
    }
  },
  "highlight": {
    "fields": {
      "text": {
        "type": "semantic"
      }
    },
    "options": {
      "model_id": "<sentence-highlighting-model-id>"
    }
  }
}
```
{% include copy-curl.html %}

In the response, each matching document contains a `highlight` object in which the most semantically relevant sentence is enclosed in `<em>` tags. The model found no relevant sentence in the third document, so that hit contains no `highlight` object:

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
    "max_score": 0.5271682,
    "hits": [
      {
        "_index": "neural-search-index",
        "_id": "1",
        "_score": 0.5271682,
        "_source": {
          "text": "Alzheimer's disease is a progressive neurodegenerative disorder characterized by accumulation of amyloid-beta plaques and neurofibrillary tangles in the brain. ..."
        },
        "highlight": {
          "text": [
            "Alzheimer's disease is a progressive neurodegenerative disorder characterized by accumulation of amyloid-beta plaques and neurofibrillary tangles in the brain. Early symptoms include short-term memory impairment, followed by language difficulties, disorientation, and behavioral changes. While traditional treatments such as cholinesterase inhibitors and memantine provide modest symptomatic relief, they do not alter disease progression. <em>Recent clinical trials investigating monoclonal antibodies targeting amyloid-beta, including aducanumab, lecanemab, and donanemab, have shown promise in reducing plaque burden and slowing cognitive decline.</em> Early diagnosis using biomarkers such as cerebrospinal fluid analysis and PET imaging may facilitate timely intervention and improved outcomes."
          ]
        }
      },
      {
        "_index": "neural-search-index",
        "_id": "2",
        "_score": 0.4364841,
        "_source": {
          "text": "Major depressive disorder is characterized by persistent feelings of sadness, anhedonia, and neurovegetative symptoms affecting sleep, appetite, and energy levels. ..."
        },
        "highlight": {
          "text": [
            "Major depressive disorder is characterized by persistent feelings of sadness, anhedonia, and neurovegetative symptoms affecting sleep, appetite, and energy levels. First-line pharmacological treatments include selective serotonin reuptake inhibitors (SSRIs) and serotonin-norepinephrine reuptake inhibitors (SNRIs), with response rates of approximately 60-70%. <em>Cognitive-behavioral therapy demonstrates comparable efficacy to medication for mild to moderate depression and may provide more durable benefits.</em> Treatment-resistant depression may respond to augmentation strategies including atypical antipsychotics, lithium, or thyroid hormone. Electroconvulsive therapy remains the most effective intervention for severe or treatment-resistant depression, while newer modalities such as transcranial magnetic stimulation and ketamine infusion offer promising alternatives with fewer side effects."
          ]
        }
      },
      {
        "_index": "neural-search-index",
        "_id": "3",
        "_score": 0.39144462,
        "_source": {
          "text": "Cardiovascular disease remains the leading cause of mortality worldwide, accounting for approximately one-third of all deaths. ..."
        }
      }
    ]
  }
}
```

### Batch inference mode
**Introduced 3.3**
{: .label .label-purple }

Batch inference mode sends the content of all matching documents to the model in a single inference request, which reduces latency and increases throughput compared to single inference mode. Batch inference mode requires an externally hosted model that supports batch inference. For more information, see [Connecting to externally hosted models]({{site.url}}{{site.baseurl}}/ml-commons-plugin/remote-models/).

Batch inference mode runs in a [system-generated search processor]({{site.url}}{{site.baseurl}}/search-plugins/search-pipelines/system-generated-search-processors/). To enable the processor, add the `semantic-highlighter` factory to the `cluster.search.enabled_system_generated_factories` cluster setting:

```json
PUT _cluster/settings
{
  "persistent": {
    "cluster.search.enabled_system_generated_factories": ["semantic-highlighter"]
  }
}
```
{% include copy-curl.html %}

To use batch inference mode in a search request, set `semantic_highlighting_batch` to `true` in the `ext` object. This enables batch inference for every field whose highlighter `type` is `semantic` in the request.

The following request uses batch inference mode to highlight a top-level field:

```json
GET /neural-search-index/_search
{
  "_source": {
    "excludes": ["text_embedding"]
  },
  "query": {
    "neural": {
      "text_embedding": {
        "query_text": "treatments for neurodegenerative diseases",
        "model_id": "<text-embedding-model-id>",
        "k": 5
      }
    }
  },
  "highlight": {
    "fields": {
      "text": {
        "type": "semantic"
      }
    },
    "options": {
      "model_id": "<remote-sentence-highlighting-model-id>"
    }
  },
  "ext": {
    "semantic_highlighting_batch": true
  }
}
```
{% include copy-curl.html %}

The following request uses batch inference mode to highlight a field in `inner_hits`:

```json
GET /neural-search-index/_search
{
  "query": {
    "nested": {
      "path": "chunks",
      "query": {
        "match": { "chunks.text": "treatments for neurodegenerative diseases" }
      },
      "inner_hits": {
        "size": 5,
        "highlight": {
          "fields": {
            "chunks.text": { "type": "semantic" }
          },
          "options": {
            "model_id": "<remote-sentence-highlighting-model-id>"
          }
        }
      }
    }
  },
  "ext": {
    "semantic_highlighting_batch": true
  }
}
```
{% include copy-curl.html %}

Batch inference mode returns responses in the same format as single inference mode.

## Query limitations

Note the following limitations:

- When extracting terms to highlight, highlighters don't reflect the Boolean logic of a query. Therefore, for some complex Boolean queries, such as nested Boolean queries and queries using `minimum_should_match`, OpenSearch may highlight terms that don't correspond to query matches.
- The `fvh` highlighter does not support span queries.
- The `semantic` highlighter requires a deployed ML model specified in the `model_id` field of the `options` object. It does not use postings or term vectors and relies solely on model inference. Batch inference mode requires an externally hosted model.
