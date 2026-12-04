---
layout: default
title: Autocomplete
parent: Customizing search results
nav_order: 80
redirect_from:
  - /opensearch/search/autocomplete/
---

# Autocomplete

Autocomplete shows suggestions to users while they type.

For example, if a user types "pop," OpenSearch provides suggestions like "popcorn" or "popsicles." These suggestions anticipate the user's intent and lead them to a possible search term more quickly.

OpenSearch lets you design autocomplete that updates with each keystroke, provides a few relevant suggestions, and tolerates typos.

Implement autocomplete using one of the following methods:

- [Prefix matching](#prefix-matching)
- [Edge n-gram matching](#edge-n-gram-matching)
- [Completion suggester](#completion-suggester)
- [Search as you type](#search-as-you-type)

Prefix matching happens at query time. The other three methods prepare data at index time.

The examples on this page use the `shakespeare` index, which contains the lines from Shakespeare's plays. Each line is stored in the `text_entry` field. The prefix matching examples work with the default mapping of this field. Each of the other methods requires a different mapping, so create the index using the mapping shown in the method's section before you index the data.

## Prefix matching

Prefix matching finds documents that match the last term in a query string as a prefix.

For example, assume that the user types "qui" into a search UI. To autocomplete this term, use the `match_phrase_prefix` query to search for all `text_entry` field values that contain a word beginning with the prefix "qui":

```json
GET shakespeare/_search
{
  "query": {
    "match_phrase_prefix": {
      "text_entry": {
        "query": "qui"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents. The following response is shortened to one document:

```json
{
  "took": 12,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 532,
      "relation": "eq"
    },
    "max_score": 8.97896,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "36004",
        "_score": 8.97896,
        "_source": {
          "type": "line",
          "line_id": 36005,
          "play_name": "Hamlet",
          "speech_number": 36,
          "line_number": "5.1.99",
          "speaker": "HAMLET",
          "text_entry": "lawyer? Where be his quiddities now, his quillets,"
        }
      }
    ]
  }
}
```

If the query contains several words, you can allow other words between the query terms, or terms in a different order, by setting the `slop` parameter. For more information, see [Slop]({{site.url}}{{site.baseurl}}/query-dsl/full-text/match-phrase/#slop).

Prefix matching doesn't require any special mappings. It works with your data as is. However, prefix expansion uses a lot of resources. A prefix of `a` can match hundreds of thousands of terms, and most of them aren't useful to your user. The `max_expansions` parameter sets the maximum number of terms to which OpenSearch expands the last term in the query. The default value is `50`.

The following request limits the expansion of the prefix to 10 terms:

```json
GET shakespeare/_search
{
  "query": {
    "match_phrase_prefix": {
      "text_entry": {
        "query": "qui",
        "max_expansions": 10
      }
    }
  }
}
```
{% include copy-curl.html %}

Because the prefix expands to fewer terms, fewer documents match. The following response is shortened to one document:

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
      "value": 236,
      "relation": "eq"
    },
    "max_score": 5.9494324,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "38572",
        "_score": 5.9494324,
        "_source": {
          "type": "line",
          "line_id": 38573,
          "play_name": "Henry V",
          "speech_number": 9,
          "line_number": "4.1.36",
          "speaker": "PISTOL",
          "text_entry": "Qui va la?"
        }
      }
    ]
  }
}
```

The ease of implementing query-time autocomplete comes at the cost of performance. When implementing this feature on a large scale, we recommend an index-time solution. With an index-time solution, indexing might be slower, but you pay this cost once, at indexing time. The edge n-gram, completion suggester, and search-as-you-type methods are index-time solutions.

## Edge n-gram matching

During indexing, edge n-grams split a word into a sequence of n characters to support a faster lookup of partial search terms.

If you split the word "quiet" into n-grams, the results depend on the value of n.

Value of n | Type | N-grams
:--- | :--- | :---
1 | Unigram | [ `q`, `u`, `i`, `e`, `t` ]
2 | Bigram | [ `qu`, `ui`, `ie`, `et` ]
3 | Trigram | [ `qui`, `uie`, `iet` ]
4 | Four-gram | [ `quie`, `uiet` ]
5 | Five-gram | [ `quiet` ]

Autocomplete needs only the beginning n-grams of a word, so OpenSearch uses a special type of n-gram called *edge n-gram*.

Splitting the word "quiet" into edge n-grams produces the following tokens:

- `q`
- `qu`
- `qui`
- `quie`
- `quiet`

This follows the same sequence that the user types.

To configure a field to use edge n-grams, create an index containing an `autocomplete` analyzer that uses an [`edge_ngram` token filter]({{site.url}}{{site.baseurl}}/analyzers/token-filters/edge-ngram/):

```json
PUT shakespeare
{
  "mappings": {
    "properties": {
      "text_entry": {
        "type": "text",
        "analyzer": "autocomplete"
      }
    }
  },
  "settings": {
    "analysis": {
      "filter": {
        "edge_ngram_filter": {
          "type": "edge_ngram",
          "min_gram": 1,
          "max_gram": 20
        }
      },
      "analyzer": {
        "autocomplete": {
          "type": "custom",
          "tokenizer": "standard",
          "filter": [
            "lowercase",
            "edge_ngram_filter"
          ]
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The `edge_ngram_filter` produces edge n-grams with a minimum length of 1 (a single letter) and a maximum length of 20, so it provides suggestions for words of up to 20 letters.

The `autocomplete` analyzer splits a string into individual terms, lowercases the terms, and then produces edge n-grams for each term using the `edge_ngram_filter`.

Use the `analyze` operation to test this analyzer:

```json
POST shakespeare/_analyze
{
  "analyzer": "autocomplete",
  "text": "quiet"
}
```
{% include copy-curl.html %}

The response contains the edge n-grams as tokens:

```json
{
  "tokens": [
    {
      "token": "q",
      "start_offset": 0,
      "end_offset": 5,
      "type": "<ALPHANUM>",
      "position": 0
    },
    {
      "token": "qu",
      "start_offset": 0,
      "end_offset": 5,
      "type": "<ALPHANUM>",
      "position": 0
    },
    {
      "token": "qui",
      "start_offset": 0,
      "end_offset": 5,
      "type": "<ALPHANUM>",
      "position": 0
    },
    {
      "token": "quie",
      "start_offset": 0,
      "end_offset": 5,
      "type": "<ALPHANUM>",
      "position": 0
    },
    {
      "token": "quiet",
      "start_offset": 0,
      "end_offset": 5,
      "type": "<ALPHANUM>",
      "position": 0
    }
  ]
}
```

At search time, use the `standard` analyzer. If you use the `autocomplete` analyzer at search time, OpenSearch also splits the query into edge n-grams (`q`, `qu`, and `qui`), and the results include every document containing a word that starts with `q`. This is one of the few cases in which you use different analyzers at index time and at search time:

```json
GET shakespeare/_search
{
  "query": {
    "match": {
      "text_entry": {
        "query": "qui",
        "analyzer": "standard"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the matching documents. The following response is shortened to two documents:

```json
{
  "took": 4,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 533,
      "relation": "eq"
    },
    "max_score": 4.414875,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "22006",
        "_score": 4.414875,
        "_source": {
          "type": "line",
          "line_id": 22007,
          "play_name": "Antony and Cleopatra",
          "speech_number": 12,
          "line_number": "5.2.44",
          "speaker": "CLEOPATRA",
          "text_entry": "Quick, quick, good hands."
        }
      },
      {
        "_index": "shakespeare",
        "_id": "54665",
        "_score": 4.414875,
        "_source": {
          "type": "line",
          "line_id": 54666,
          "play_name": "Loves Labours Lost",
          "speech_number": 21,
          "line_number": "5.1.52",
          "speaker": "HOLOFERNES",
          "text_entry": "Quis, quis, thou consonant?"
        }
      }
    ]
  }
}
```

Alternatively, set the `search_analyzer` mapping parameter for the field so that you don't need to specify the analyzer in each query:

```json
"mappings": {
  "properties": {
    "text_entry": {
      "type": "text",
      "analyzer": "autocomplete",
      "search_analyzer": "standard"
    }
  }
}
```

For more information, see [Search analyzers]({{site.url}}{{site.baseurl}}/analyzers/search-analyzers/).

## Completion suggester

The completion suggester accepts a list of suggestions and builds them into a finite-state transducer (FST), an optimized data structure that is essentially a graph. This data structure is stored in memory and is optimized for fast prefix lookups. To learn more about FSTs, see [Wikipedia](https://en.wikipedia.org/wiki/Finite-state_transducer).

As the user types, the completion suggester moves through the FST graph one character at a time along a matching path. After it runs out of user input, it examines the remaining endings to produce a list of suggestions.

The completion suggester is optimized for speed and lets you explicitly control its suggestions.

The completion suggester requires a dedicated field type called [`completion`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/completion/), which stores the FST data structures in the index. Create an index in which the `text_entry` field is mapped as `completion`:

```json
PUT shakespeare
{
  "mappings": {
    "properties": {
      "text_entry": {
        "type": "completion"
      }
    }
  }
}
```
{% include copy-curl.html %}

To get suggestions, use the `_search` endpoint with the `suggest` parameter:

```json
GET shakespeare/_search
{
  "suggest": {
    "autocomplete": {
      "prefix": "To be",
      "completion": {
        "field": "text_entry"
      }
    }
  }
}
```
{% include copy-curl.html %}

The completion suggester matches the phrase "To be" as a prefix against the FST of the `text_entry` field. By default, it returns five suggestions:

```json
{
  "took": 12,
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
  },
  "suggest": {
    "autocomplete": [
      {
        "text": "To be",
        "offset": 0,
        "length": 5,
        "options": [
          {
            "text": "To be a comrade with the wolf and owl,--",
            "_index": "shakespeare",
            "_id": "50652",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 50653,
              "play_name": "King Lear",
              "speech_number": 68,
              "line_number": "2.4.230",
              "speaker": "KING LEAR",
              "text_entry": "To be a comrade with the wolf and owl,--"
            }
          },
          {
            "text": "To be a make-peace shall become my age:",
            "_index": "shakespeare",
            "_id": "78566",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 78567,
              "play_name": "Richard II",
              "speech_number": 20,
              "line_number": "1.1.160",
              "speaker": "JOHN OF GAUNT",
              "text_entry": "To be a make-peace shall become my age:"
            }
          },
          {
            "text": "To be a party in this injury.",
            "_index": "shakespeare",
            "_id": "75259",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 75260,
              "play_name": "Othello",
              "speech_number": 57,
              "line_number": "5.1.93",
              "speaker": "IAGO",
              "text_entry": "To be a party in this injury."
            }
          },
          {
            "text": "To be a preparation gainst the Polack;",
            "_index": "shakespeare",
            "_id": "33591",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 33592,
              "play_name": "Hamlet",
              "speech_number": 17,
              "line_number": "2.2.67",
              "speaker": "VOLTIMAND",
              "text_entry": "To be a preparation gainst the Polack;"
            }
          },
          {
            "text": "To be a public spectacle to all:",
            "_index": "shakespeare",
            "_id": "3709",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 3710,
              "play_name": "Henry VI Part 1",
              "speech_number": 6,
              "line_number": "1.4.41",
              "speaker": "TALBOT",
              "text_entry": "To be a public spectacle to all:"
            }
          }
        ]
      }
    ]
  }
}
```

To specify the number of suggestions that you want to return, use the `size` parameter:

```json
GET shakespeare/_search
{
  "suggest": {
    "autocomplete": {
      "prefix": "To n",
      "completion": {
        "field": "text_entry",
        "size": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains a maximum of three suggestions:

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
      "value": 0,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  },
  "suggest": {
    "autocomplete": [
      {
        "text": "To n",
        "offset": 0,
        "length": 4,
        "options": [
          {
            "text": "To NESTOR",
            "_index": "shakespeare",
            "_id": "99707",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 99708,
              "play_name": "Troilus and Cressida",
              "speech_number": 3,
              "line_number": "",
              "speaker": "ULYSSES",
              "text_entry": "To NESTOR"
            }
          },
          {
            "text": "To North",
            "_index": "shakespeare",
            "_id": "349",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 350,
              "play_name": "Henry IV",
              "speech_number": 4,
              "line_number": "",
              "speaker": "KING HENRY IV",
              "text_entry": "To North"
            }
          },
          {
            "text": "To Northumberland",
            "_index": "shakespeare",
            "_id": "604",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 605,
              "play_name": "Henry IV",
              "speech_number": 42,
              "line_number": "",
              "speaker": "EARL OF WORCESTER",
              "text_entry": "To Northumberland"
            }
          }
        ]
      }
    ]
  }
}
```

The completion suggester matches only the beginning of each input. For example, a user who types "that is the" doesn't receive the line "To be, or not to be: that is the question:" as a suggestion. To return a specific document for additional prefixes, you can index the document with several inputs. To rank your curated suggestions above the others, assign them a weight.

Index a document containing two inputs and a weight of `10`:

```json
PUT shakespeare/_doc/hamlet-soliloquy?refresh=true
{
  "text_entry": {
    "input": [
      "To be, or not to be: that is the question:",
      "That is the question"
    ],
    "weight": 10
  }
}
```
{% include copy-curl.html %}

Then search for the prefix "that is the":

```json
GET shakespeare/_search
{
  "suggest": {
    "autocomplete": {
      "prefix": "that is the",
      "completion": {
        "field": "text_entry",
        "size": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

The curated document is the first suggestion because of its weight. The `text` field of each suggestion contains the input that matched the prefix:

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
      "value": 0,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  },
  "suggest": {
    "autocomplete": [
      {
        "text": "that is the",
        "offset": 0,
        "length": 11,
        "options": [
          {
            "text": "That is the question",
            "_index": "shakespeare",
            "_id": "hamlet-soliloquy",
            "_score": 10.0,
            "_source": {
              "text_entry": {
                "input": [
                  "To be, or not to be: that is the question:",
                  "That is the question"
                ],
                "weight": 10
              }
            }
          },
          {
            "text": "That is the best news: that the Earl of Richmond",
            "_index": "shakespeare",
            "_id": "84713",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 84714,
              "play_name": "Richard III",
              "speech_number": 176,
              "line_number": "4.4.554",
              "speaker": "CATESBY",
              "text_entry": "That is the best news: that the Earl of Richmond"
            }
          },
          {
            "text": "That is the butt-end of a mothers blessing:",
            "_index": "shakespeare",
            "_id": "82726",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 82727,
              "play_name": "Richard III",
              "speech_number": 33,
              "line_number": "2.2.110",
              "speaker": "GLOUCESTER",
              "text_entry": "That is the butt-end of a mothers blessing:"
            }
          }
        ]
      }
    ]
  }
}
```

To allow for misspellings in queries, specify the `fuzzy` parameter:

```json
GET shakespeare/_search
{
  "suggest": {
    "autocomplete": {
      "prefix": "rosenkrantz",
      "completion": {
        "field": "text_entry",
        "size": 3,
        "fuzzy": {
          "fuzziness": "AUTO"
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the correctly spelled name:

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
      "value": 0,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  },
  "suggest": {
    "autocomplete": [
      {
        "text": "rosenkrantz",
        "offset": 0,
        "length": 11,
        "options": [
          {
            "text": "ROSENCRANTZ:",
            "_index": "shakespeare",
            "_id": "35196",
            "_score": 5.0,
            "_source": {
              "type": "line",
              "line_id": 35197,
              "play_name": "Hamlet",
              "speech_number": 2,
              "line_number": "4.2.1",
              "speaker": "HAMLET",
              "text_entry": "ROSENCRANTZ:"
            }
          }
        ]
      }
    ]
  }
}
```

To match suggestions against a regular expression, specify the `regex` parameter in place of the `prefix` parameter. The regular expression must match the beginning of the input. The following request returns suggestions that start with either "rosencrantz" or "guildenstern":

```json
GET shakespeare/_search
{
  "suggest": {
    "autocomplete": {
      "regex": "(rosencrantz|guildenstern).*",
      "completion": {
        "field": "text_entry",
        "size": 3
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains suggestions that match the regular expression. By default, OpenSearch indexes at most 50 characters of each input, so the `text` of a longer suggestion is truncated:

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
      "value": 0,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  },
  "suggest": {
    "autocomplete": [
      {
        "text": "(rosencrantz|guildenstern).*",
        "offset": 0,
        "length": 28,
        "options": [
          {
            "text": "GUILDENSTERN:",
            "_index": "shakespeare",
            "_id": "35197",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 35198,
              "play_name": "Hamlet",
              "speech_number": 3,
              "line_number": "4.2.1",
              "speaker": "HAMLET",
              "text_entry": "GUILDENSTERN:"
            }
          },
          {
            "text": "Guildenstern? Ah, Rosencrantz! Good lads, how do y",
            "_index": "shakespeare",
            "_id": "33775",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 33776,
              "play_name": "Hamlet",
              "speech_number": 67,
              "line_number": "2.2.241",
              "speaker": "HAMLET",
              "text_entry": "Guildenstern? Ah, Rosencrantz! Good lads, how do ye both?"
            }
          },
          {
            "text": "ROSENCRANTZ:",
            "_index": "shakespeare",
            "_id": "35196",
            "_score": 1.0,
            "_source": {
              "type": "line",
              "line_id": 35197,
              "play_name": "Hamlet",
              "speech_number": 2,
              "line_number": "4.2.1",
              "speaker": "HAMLET",
              "text_entry": "ROSENCRANTZ:"
            }
          }
        ]
      }
    ]
  }
}
```

For more information, see [Completion field type]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/completion/).

## Search as you type

The [`search_as_you_type`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/search-as-you-type/) field type matches terms using both prefix and infix completion. A `search_as_you_type` field doesn't require you to configure a custom analyzer or index suggestions beforehand.

First, create an index in which the `text_entry` field is mapped as `search_as_you_type`:

```json
PUT shakespeare
{
  "mappings": {
    "properties": {
      "text_entry": {
        "type": "search_as_you_type"
      }
    }
  }
}
```
{% include copy-curl.html %}

When you index a document, OpenSearch automatically creates and stores n-grams and edge n-grams of the field value in subfields. For example, consider the string `that is the question`. First, it is split into terms using the standard analyzer, and the terms are stored in the `text_entry` field:

```json
[
  "that",
  "is",
  "the",
  "question"
]
```

In addition to storing these terms, OpenSearch stores the following 2-grams in the `text_entry._2gram` field:

```json
[
  "that is",
  "is the",
  "the question"
]
```

OpenSearch stores the following 3-grams in the `text_entry._3gram` field:

```json
[
  "that is the",
  "is the question"
]
```

Finally, OpenSearch applies an edge n-gram token filter to the 3-grams and stores the resulting terms in the `text_entry._index_prefix` field:

```json
[
  "t",
  "th",
  "tha",
  "that",
  "that ",
  "that i",
  "that is",
  ...
]
```

You can then match terms in any order using the `bool_prefix` type of a `multi_match` query:

```json
GET shakespeare/_search
{
  "query": {
    "multi_match": {
      "query": "uncle what",
      "type": "bool_prefix",
      "fields": [
        "text_entry",
        "text_entry._2gram",
        "text_entry._3gram"
      ]
    }
  },
  "size": 3
}
```
{% include copy-curl.html %}

Documents in which the words appear in the same order as in the query are ranked higher in the results:

```json
{
  "took": 10,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 4759,
      "relation": "eq"
    },
    "max_score": 5.8353033,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "2817",
        "_score": 5.8353033,
        "_source": {
          "type": "line",
          "line_id": 2818,
          "play_name": "Henry IV",
          "speech_number": 5,
          "line_number": "5.2.31",
          "speaker": "HOTSPUR",
          "text_entry": "Uncle, what news?"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "79274",
        "_score": 5.3446827,
        "_source": {
          "type": "line",
          "line_id": 79275,
          "play_name": "Richard II",
          "speech_number": 29,
          "line_number": "2.1.187",
          "speaker": "KING RICHARD II",
          "text_entry": "Why, uncle, whats the matter?"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "101583",
        "_score": 4.965349,
        "_source": {
          "type": "line",
          "line_id": 101584,
          "play_name": "Troilus and Cressida",
          "speech_number": 39,
          "line_number": "4.2.87",
          "speaker": "CRESSIDA",
          "text_entry": "Tell me, sweet uncle, whats the matter?"
        }
      }
    ]
  }
}
```

To match terms in order, use a `match_phrase_prefix` query:

```json
GET shakespeare/_search
{
  "query": {
    "match_phrase_prefix": {
      "text_entry": "uncle wha"
    }
  },
  "size": 3
}
```
{% include copy-curl.html %}

The response contains documents that match the prefix:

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
      "value": 6,
      "relation": "eq"
    },
    "max_score": 7.443927,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "2817",
        "_score": 7.443927,
        "_source": {
          "type": "line",
          "line_id": 2818,
          "play_name": "Henry IV",
          "speech_number": 5,
          "line_number": "5.2.31",
          "speaker": "HOTSPUR",
          "text_entry": "Uncle, what news?"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "6789",
        "_score": 7.443927,
        "_source": {
          "type": "line",
          "line_id": 6790,
          "play_name": "Henry VI Part 2",
          "speech_number": 60,
          "line_number": "1.3.202",
          "speaker": "KING HENRY VI",
          "text_entry": "Uncle, what shall we say to this in law?"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "7877",
        "_score": 7.443927,
        "_source": {
          "type": "line",
          "line_id": 7878,
          "play_name": "Henry VI Part 2",
          "speech_number": 13,
          "line_number": "3.2.28",
          "speaker": "KING HENRY VI",
          "text_entry": "Where is our uncle? whats the matter, Suffolk?"
        }
      }
    ]
  }
}
```

To match the last term as a whole word, use a `match_phrase` query:

```json
GET shakespeare/_search
{
  "query": {
    "match_phrase": {
      "text_entry": "uncle what"
    }
  },
  "size": 5
}
```
{% include copy-curl.html %}

The response contains exact matches:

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
      "value": 3,
      "relation": "eq"
    },
    "max_score": 6.5624785,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "2817",
        "_score": 6.5624785,
        "_source": {
          "type": "line",
          "line_id": 2818,
          "play_name": "Henry IV",
          "speech_number": 5,
          "line_number": "5.2.31",
          "speaker": "HOTSPUR",
          "text_entry": "Uncle, what news?"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "6789",
        "_score": 4.3008714,
        "_source": {
          "type": "line",
          "line_id": 6790,
          "play_name": "Henry VI Part 2",
          "speech_number": 60,
          "line_number": "1.3.202",
          "speaker": "KING HENRY VI",
          "text_entry": "Uncle, what shall we say to this in law?"
        }
      },
      {
        "_index": "shakespeare",
        "_id": "100955",
        "_score": 4.067258,
        "_source": {
          "type": "line",
          "line_id": 100956,
          "play_name": "Troilus and Cressida",
          "speech_number": 28,
          "line_number": "3.2.98",
          "speaker": "CRESSIDA",
          "text_entry": "Well, uncle, what folly I commit, I dedicate to you."
        }
      }
    ]
  }
}
```

If you remove the last letter from the query in the previous `match_phrase` query, none of the documents in the previous response are returned:

```json
GET shakespeare/_search
{
  "query": {
    "match_phrase": {
      "text_entry": "uncle wha"
    }
  }
}
```
{% include copy-curl.html %}

The response contains no documents:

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
      "value": 0,
      "relation": "eq"
    },
    "max_score": null,
    "hits": []
  }
}
```

For more information, see [Search-as-you-type field type]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/search-as-you-type/).
