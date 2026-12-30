---
layout: default
title: CJK width
parent: Character filters
nav_order: 95
---

# CJK width character filter
**Introduced 3.11**
{: .label .label-purple }

The `cjk_width` character filter normalizes the width of characters before tokenization:

- Full-width ASCII characters become basic Latin characters, so `ＯｐｅｎＳｅａｒｃｈ` becomes `OpenSearch`.
- Half-width katakana becomes full-width katakana, so `ﾃﾞｼﾞﾀﾙ` becomes `デジタル`.

It applies the same rules as the [`cjk_width` token filter]({{site.url}}{{site.baseurl}}/analyzers/token-filters/cjk-width/), but before the tokenizer runs. This matters for dictionary-based tokenizers such as `kuromoji_tokenizer`, which recognize words in their full-width form only. When half-width katakana reaches the tokenizer unchanged, it is often split differently from the same text written in full-width katakana. The token filter cannot correct this because it runs after the text is already split.

## Parameters

The `cjk_width` character filter has no configurable parameters.

## Example

The following example creates an index with two analyzers that both use `kuromoji_tokenizer`. The first applies `cjk_width` as a character filter, and the second applies it as a token filter:

```json
PUT /cjk-width-index
{
  "settings": {
    "analysis": {
      "analyzer": {
        "width_char_filter_analyzer": {
          "type": "custom",
          "char_filter": ["cjk_width"],
          "tokenizer": "kuromoji_tokenizer"
        },
        "width_token_filter_analyzer": {
          "type": "custom",
          "tokenizer": "kuromoji_tokenizer",
          "filter": ["cjk_width"]
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

The `kuromoji_tokenizer` requires the `analysis-kuromoji` plugin. For installation instructions, see [Kuromoji analyzer]({{site.url}}{{site.baseurl}}/analyzers/language-analyzers/kuromoji/).
{: .note}

Analyze text written in half-width katakana (meaning "bought a digital camera") using the character filter:

```json
POST /cjk-width-index/_analyze
{
  "analyzer": "width_char_filter_analyzer",
  "text": "ﾃﾞｼﾞﾀﾙｶﾒﾗを買った"
}
```
{% include copy-curl.html %}

The text is converted to full-width katakana before tokenization, so `デジタル` and `カメラ` are produced as separate tokens, the same as for the full-width input `デジタルカメラを買った`. The offsets refer to the original half-width text:

```json
{
  "tokens": [
    {
      "token": "デジタル",
      "start_offset": 0,
      "end_offset": 6,
      "type": "word",
      "position": 0
    },
    {
      "token": "カメラ",
      "start_offset": 6,
      "end_offset": 9,
      "type": "word",
      "position": 1
    },
    {
      "token": "を",
      "start_offset": 9,
      "end_offset": 10,
      "type": "word",
      "position": 2
    },
    {
      "token": "買っ",
      "start_offset": 10,
      "end_offset": 12,
      "type": "word",
      "position": 3
    },
    {
      "token": "た",
      "start_offset": 12,
      "end_offset": 13,
      "type": "word",
      "position": 4
    }
  ]
}
```

With `width_token_filter_analyzer`, the tokenizer receives the half-width text and returns `ﾃﾞｼﾞﾀﾙｶﾒﾗ` as one token, which the token filter then converts to the single token `デジタルカメラ`. A search for `カメラ` therefore matches documents analyzed with the character filter but not documents analyzed with the token filter.

## Related documentation

- [CJK width token filter]({{site.url}}{{site.baseurl}}/analyzers/token-filters/cjk-width/)
- [Kuromoji tokenizer]({{site.url}}{{site.baseurl}}/analyzers/tokenizers/kuromoji/)
