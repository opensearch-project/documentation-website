---
layout: default
title: Katakana uppercase
parent: Token filters
nav_order: 179
---

# Katakana uppercase token filter
**Introduced 3.11**
{: .label .label-purple }

The `katakana_uppercase` token filter converts small katakana characters (sutegana) to their normal-sized forms. For example, `ウォッチ` becomes `ウオツチ`. Use this filter to match loanwords regardless of whether they were written with small kana.

The filter converts the full-width small katakana characters ァ, ィ, ゥ, ェ, ォ, ッ, ャ, ュ, ョ, ヮ, ヵ, and ヶ, as well as the small katakana in the Katakana Phonetic Extensions block (for example, ㇰ becomes ク). Half-width small katakana, such as `ｫ`, is not converted. To normalize half-width katakana as well, add the [`cjk_width` character filter]({{site.url}}{{site.baseurl}}/analyzers/character-filters/cjk-width/) to the analyzer.

## Installation

The `katakana_uppercase` token filter requires the `analysis-kuromoji` plugin. For installation instructions, see [Kuromoji analyzer]({{site.url}}{{site.baseurl}}/analyzers/language-analyzers/kuromoji/).

## Parameters

The `katakana_uppercase` token filter has no configurable parameters.

## Example

The following example creates an index with a custom analyzer that uses the `cjk_width` character filter and the `katakana_uppercase` token filter:

```json
PUT /katakana-uppercase-index
{
  "settings": {
    "analysis": {
      "analyzer": {
        "katakana_uppercase_analyzer": {
          "type": "custom",
          "char_filter": ["cjk_width"],
          "tokenizer": "kuromoji_tokenizer",
          "filter": ["katakana_uppercase"]
        }
      }
    }
  }
}
```
{% include copy-curl.html %}

Test the analyzer with text containing small katakana (meaning "bought a watch"):

```json
POST /katakana-uppercase-index/_analyze
{
  "analyzer": "katakana_uppercase_analyzer",
  "text": "ウォッチを買った"
}
```
{% include copy-curl.html %}

The small `ォ` and `ッ` are converted to `オ` and `ツ`:

```json
{
  "tokens": [
    {
      "token": "ウオツチ",
      "start_offset": 0,
      "end_offset": 4,
      "type": "word",
      "position": 0
    },
    {
      "token": "を",
      "start_offset": 4,
      "end_offset": 5,
      "type": "word",
      "position": 1
    },
    {
      "token": "買っ",
      "start_offset": 5,
      "end_offset": 7,
      "type": "word",
      "position": 2
    },
    {
      "token": "た",
      "start_offset": 7,
      "end_offset": 8,
      "type": "word",
      "position": 3
    }
  ]
}
```

Because the analyzer also uses the `cjk_width` character filter, the half-width text `ｳｫｯﾁ` produces the same `ウオツチ` token.

## Related documentation

- [Hiragana uppercase token filter]({{site.url}}{{site.baseurl}}/analyzers/token-filters/hiragana-uppercase/)
- [CJK width character filter]({{site.url}}{{site.baseurl}}/analyzers/character-filters/cjk-width/)
- [Kuromoji analyzer]({{site.url}}{{site.baseurl}}/analyzers/language-analyzers/kuromoji/)
