---
layout: default
title: Range
parent: Term-level queries
nav_order: 50
---

# Range query

Use the `range` query to search for documents in which a field value falls within a specified range.

For example, the following query searches for documents in which the `line_id` value is greater than or equal to 10 and less than or equal to 20:

```json
GET shakespeare/_search
{
  "query": {
    "range": {
      "line_id": {
        "gte": 10,
        "lte": 20
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the 11 matching documents:

```json
{
  "took": 14,
  "timed_out": false,
  "_shards": {
    "total": 1,
    "successful": 1,
    "skipped": 0,
    "failed": 0
  },
  "hits": {
    "total": {
      "value": 11,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "shakespeare",
        "_id": "9",
        "_score": 1.0,
        "_source": {
          "type": "line",
          "line_id": 10,
          "play_name": "Henry IV",
          "speech_number": 1,
          "line_number": "1.1.7",
          "speaker": "KING HENRY IV",
          "text_entry": "Nor more shall trenching war channel her fields,"
        }
      }
    ]
  }
}
```

## Operators

The `<field>` object accepts the following operators. Each operator is optional, but you can specify at most one lower bound (`gt` or `gte`) and one upper bound (`lt` or `lte`):

- `gt`: Greater than
- `gte`: Greater than or equal to
- `lt`: Less than
- `lte`: Less than or equal to

If you omit a bound, the range is unbounded on that side.

## Date fields

You can run range queries on [`date`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/) fields. The examples in this section use a `products` index that contains a `created` date field.

Create the index:

```json
PUT products
{
  "mappings": {
    "properties": {
      "name": { "type": "text" },
      "price": { "type": "float" },
      "created": { "type": "date" }
    }
  }
}
```
{% include copy-curl.html %}

Index the example documents:

```json
POST products/_bulk
{ "index": { "_id": "1" } }
{ "name": "Ceramic mug", "price": 12.5, "created": "2019-03-14T09:30:00Z" }
{ "index": { "_id": "2" } }
{ "name": "Wool blanket", "price": 64.0, "created": "2019-12-31T22:15:00Z" }
{ "index": { "_id": "3" } }
{ "name": "Desk lamp", "price": 38.99, "created": "2022-01-01T00:00:00Z" }
{ "index": { "_id": "4" } }
{ "name": "Water bottle", "price": 19.0, "created": "2022-04-17T08:00:00Z" }
{ "index": { "_id": "5" } }
{ "name": "Notebook set", "price": 9.75, "created": "2022-12-31T18:45:00Z" }
{ "index": { "_id": "6" } }
{ "name": "Travel pillow", "price": 24.0, "created": "2018-12-30T12:00:00Z" }
```
{% include copy-curl.html %}

The following query searches for products added in 2019:

```json
GET products/_search
{
  "query": {
    "range": {
      "created": {
        "gte": "2019-01-01",
        "lte": "2019-12-31"
      }
    }
  }
}
```
{% include copy-curl.html %}

Product 2 matches even though it was added late on December 31 because OpenSearch sets the missing time of the `lte` date to the end of the day. For more information, see [Missing date components](#missing-date-components). The response contains the two products added in 2019:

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
          "name": "Ceramic mug",
          "price": 12.5,
          "created": "2019-03-14T09:30:00Z"
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "name": "Wool blanket",
          "price": 64.0,
          "created": "2019-12-31T22:15:00Z"
        }
      }
    ]
  }
}
```

### Format

By default, OpenSearch parses the dates in a range query using the format of the field mapping. To use a different format, specify it in the `format` parameter. For more information about supported date formats, see [Formats]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/#formats).

For example, the `created` field uses the default `strict_date_optional_time||epoch_millis` format. The following query specifies the dates in the `dd/MM/yyyy` format:

```json
GET /products/_search
{
  "query": {
    "range": {
      "created": {
        "gte": "01/01/2022",
        "lte": "31/12/2022",
        "format": "dd/MM/yyyy"
      }
    }
  }
}
```
{% include copy-curl.html %}

The response contains the products added in 2022:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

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
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "name": "Desk lamp",
          "price": 38.99,
          "created": "2022-01-01T00:00:00Z"
        }
      },
      {
        "_index": "products",
        "_id": "4",
        "_score": 1.0,
        "_source": {
          "name": "Water bottle",
          "price": 19.0,
          "created": "2022-04-17T08:00:00Z"
        }
      },
      {
        "_index": "products",
        "_id": "5",
        "_score": 1.0,
        "_source": {
          "name": "Notebook set",
          "price": 9.75,
          "created": "2022-12-31T18:45:00Z"
        }
      }
    ]
  }
}
```
</details>

### Missing date components

If a date in the query omits some components, OpenSearch populates them depending on the operator. For `gte` and `lt`, OpenSearch uses the earliest possible value: month and day are set to `01` and time components are set to `0`. For `gt` and `lte`, OpenSearch uses the following values:

- `MONTH_OF_YEAR`: `01`
- `DAY_OF_MONTH`: `01`
- `HOUR_OF_DAY`: `23`
- `MINUTE_OF_HOUR`: `59`
- `SECOND_OF_MINUTE`: `59`
- `NANO_OF_SECOND`: `999_999_999`

For example, `lte` set to `2022-12-31` is interpreted as `2022-12-31T23:59:59.999999999Z`, so the range includes the whole day. However, `lte` set to `2022-12` is interpreted as `2022-12-01T23:59:59.999999999Z`, so the range ends with December 1. To include a whole month or year, use [date math rounding](#rounding-relative-dates), for example, `2022-12||/M`.

If a date omits the year, OpenSearch sets the year to 1970. For example, with the `MM-dd` format, the value `03-14` is interpreted as March 14, 1970. Always include the year in range query dates.
{: .note}

The following request specifies only the year in the start date:

```json
GET /products/_search
{
  "query": {
    "range": {
      "created": {
        "gte": "2022",
        "lte": "2022-12-31"
      }
    }
  }
}
```
{% include copy-curl.html %}

OpenSearch interprets `gte` as `2022-01-01T00:00:00.000Z` and `lte` as the end of December 31, 2022. The response contains all products added in 2022:

<details markdown="block">
  <summary>
    Response
  </summary>
  {: .text-delta}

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
      "value": 3,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "3",
        "_score": 1.0,
        "_source": {
          "name": "Desk lamp",
          "price": 38.99,
          "created": "2022-01-01T00:00:00Z"
        }
      },
      {
        "_index": "products",
        "_id": "4",
        "_score": 1.0,
        "_source": {
          "name": "Water bottle",
          "price": 19.0,
          "created": "2022-04-17T08:00:00Z"
        }
      },
      {
        "_index": "products",
        "_id": "5",
        "_score": 1.0,
        "_source": {
          "name": "Notebook set",
          "price": 9.75,
          "created": "2022-12-31T18:45:00Z"
        }
      }
    ]
  }
}
```
</details>

### Relative dates

You can specify relative dates by using [date math]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/#date-math).

To subtract 1 year and 1 day from the specified date, use the following query:

```json
GET products/_search
{
  "query": {
    "range": {
      "created": {
        "gte": "2020-01-01||-1y-1d"
      }
    }
  }
}
```
{% include copy-curl.html %}

In the preceding example, `2020-01-01` is the anchor date (the starting point) for the date math. After the two pipe characters (`||`), you specify a mathematical expression relative to the anchor date. In this example, you subtract 1 year (`-1y`) and 1 day (`-1d`), so the query matches products added on or after December 31, 2018. The response contains five of the six products (product 6 was added on December 30, 2018):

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
      "value": 5,
      "relation": "eq"
    },
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "1",
        "_score": 1.0,
        "_source": {
          "name": "Ceramic mug",
          "price": 12.5,
          "created": "2019-03-14T09:30:00Z"
        }
      },
      {
        "_index": "products",
        "_id": "2",
        "_score": 1.0,
        "_source": {
          "name": "Wool blanket",
          "price": 64.0,
          "created": "2019-12-31T22:15:00Z"
        }
      }
    ]
  }
}
```

You can also round dates by adding a forward slash and a date or time unit to the expression.

To find products added within the last year, rounded to the month, use the following query:

```json
GET products/_search
{
  "query": {
    "range": {
      "created": {
        "gte": "now-1y/M"
      }
    }
  }
}
```
{% include copy-curl.html %}

The keyword `now` refers to the current date and time.
{: .tip}

### Rounding relative dates

The following table specifies how relative dates are rounded.

Parameter | Rounding rule | Example: The value `2022-05-18||/M` is rounded to
:--- | :--- | :---
`gt` | Rounds up to the first millisecond that is not in the rounding interval. | `2022-06-01T00:00:00.000`
`gte` | Rounds down to the first millisecond. | `2022-05-01T00:00:00.000`
`lt` | Rounds down to the last millisecond before the rounded date. | `2022-04-30T23:59:59.999`
`lte` | Rounds up to the last millisecond in the rounding interval. | `2022-05-31T23:59:59.999`

### Time zone

By default, dates are assumed to be in [Coordinated Universal Time (UTC)](https://en.wikipedia.org/wiki/Coordinated_Universal_Time). If you specify a `time_zone` parameter in the query, the provided date values are converted to UTC. You can specify the `time_zone` parameter as a [UTC offset](https://en.wikipedia.org/wiki/UTC_offset), such as `-04:00`, or an [IANA time zone ID](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones), such as `America/New_York`. For example, the following query specifies that the `gte` date provided in the query is in the `-04:00` time zone:

```json
GET /products/_search
{
  "query": {
    "range": {
      "created": {
        "time_zone": "-04:00",
        "gte": "2022-04-17T06:00:00"
      }
    }
  }
}
```
{% include copy-curl.html %}

The `gte` parameter in the preceding query is converted to `2022-04-17T10:00:00 UTC`, which is the UTC equivalent of `2022-04-17T06:00:00-04:00`. Product 4, added at `2022-04-17T08:00:00Z`, is earlier than this time, so the response contains only product 5:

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
    "max_score": 1.0,
    "hits": [
      {
        "_index": "products",
        "_id": "5",
        "_score": 1.0,
        "_source": {
          "name": "Notebook set",
          "price": 9.75,
          "created": "2022-12-31T18:45:00Z"
        }
      }
    ]
  }
}
```

The `time_zone` parameter does not affect the `now` value because `now` always corresponds to the current system time in UTC. However, the `time_zone` parameter affects date math rounding. For example, with `time_zone` set to `-04:00`, `now/d` is rounded to midnight in the `-04:00` time zone, which is `04:00:00` UTC.
{: .note}

## Parameters

The query accepts the name of the field (`<field>`) as a top-level parameter:

```json
GET _search
{
  "query": {
    "range": {
      "<field>": {
        "gt": 10,
        ...
      }
    }
  }
}
```
{% include copy-curl.html %}

In addition to [operators](#operators), you can specify the following optional parameters for the `<field>`.

Parameter | Data type | Description
:--- | :--- | :---
`format` | String | A [format]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/#formats) for dates in this query. Default is the field's mapped format.
`relation` | String | Indicates how the range query matches values for [range]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/range/) fields. Valid values are:<br> - `INTERSECTS` (default): Matches documents in which the `range` field value intersects the range provided in the query. <br> - `CONTAINS`: Matches documents in which the `range` field value contains the entire range provided in the query. <br> - `WITHIN`: Matches documents in which the `range` field value is entirely within the range provided in the query.
`boost` | Floating-point | A floating-point value that specifies the weight of this field toward the relevance score. Values above 1.0 increase the field's relevance. Values between 0.0 and 1.0 decrease the field's relevance. Default is 1.0.
`time_zone` | String | The time zone used to convert [`date`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/) values in the query to UTC. Valid values are ISO 8601 [UTC offsets](https://en.wikipedia.org/wiki/List_of_UTC_offsets) and [IANA time zone IDs](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones). For more information, see [Time zone](#time-zone).
`_name` | String | The name of the query for query tagging. For more information, see [Named queries]({{site.url}}{{site.baseurl}}/query-dsl/named-queries/).

If [`search.allow_expensive_queries`]({{site.url}}{{site.baseurl}}/query-dsl/index/#expensive-queries) is set to `false`, then range queries on [`text`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/text/) and [`keyword`]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/keyword/) fields are not executed.
{: .important}
