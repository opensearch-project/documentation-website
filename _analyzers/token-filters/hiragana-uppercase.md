---
layout: default
title: Hiragana uppercase
parent: Token filters
nav_order: 165
---

# Hiragana uppercase token filter
**Introduced 3.11**
{: .label .label-purple }

The `hiragana_uppercase` token filter converts small hiragana characters (sutegana) to their normal-sized forms. For example, `ちょっと` becomes `ちよつと`. Use this filter to match words regardless of whether they were written with small kana, for example, in older texts or in user input that omits them.

The filter converts the following characters: ぁ, ぃ, ぅ, ぇ, ぉ, っ, ゃ, ゅ, ょ, ゎ, ゕ, and ゖ.

## Installation

The `hiragana_uppercase` token filter requires the `analysis-kuromoji` plugin. For installation instructions, see [Kuromoji analyzer]({{site.url}}{{site.baseurl}}/analyzers/language-analyzers/kuromoji/).

## Parameters

The `hiragana_uppercase` token filter has no configurable parameters.

## Example

The following example creates an index with a custom analyzer that uses the `hiragana_uppercase` token filter:

```json
PUT /hiragana-uppercase-index
{
  "settings": {
    "analysis": {
      "analyzer": {
        "hiragana_uppercase_analyzer": {
          "type": "custom",
          "tokenizer": "kuromoji_tokenizer",
          "filter": ["hiragana_uppercase"]
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

Test the analyzer with text containing small hiragana (meaning "wait a moment"):

```json
POST /hiragana-uppercase-index/_analyze
{
  "analyzer": "hiragana_uppercase_analyzer",
  "text": "ちょっと待って"
}
```
{% include copy-curl.html %}

The small `ょ` and `っ` are converted to `よ` and `つ`:

```json
{
  "tokens": [
    {
      "token": "ちよつと",
      "start_offset": 0,
      "end_offset": 4,
      "type": "word",
      "position": 0
    },
    {
      "token": "待つ",
      "start_offset": 4,
      "end_offset": 6,
      "type": "word",
      "position": 1
    },
    {
      "token": "て",
      "start_offset": 6,
      "end_offset": 7,
      "type": "word",
      "position": 2
    }
  ]
}
```

## Related documentation

- [Katakana uppercase token filter]({{site.url}}{{site.baseurl}}/analyzers/token-filters/katakana-uppercase/)
- [Kuromoji analyzer]({{site.url}}{{site.baseurl}}/analyzers/language-analyzers/kuromoji/)
- [Kuromoji tokenizer]({{site.url}}{{site.baseurl}}/analyzers/tokenizers/kuromoji/)
