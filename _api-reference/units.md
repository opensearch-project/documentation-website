---
layout: default
title: Supported units
nav_order: 160
redirect_from:
  - /opensearch/units/
---

# Supported units

OpenSearch accepts values containing units in request parameters, request bodies, and settings. Specify a value as a number followed by a unit, for example, `30s` or `10mb`.

The `m` unit indicates minutes in a time value, mebibytes in a byte size, and meters in a distance. OpenSearch determines the meaning from the parameter or setting in which you specify the value.
{: .note}

## Time units

The following table lists all supported time units.

Units | Specify as
:--- | :---
Days | `d`
Hours | `h`
Minutes | `m`
Seconds | `s`
Milliseconds | `ms`
Microseconds | `micros`
Nanoseconds | `nanos`

Time values must be whole numbers, so specify `1500ms` instead of `1.5s`. Specify time units in lowercase. 

For example, the following request waits up to 30 seconds for the cluster health status to become `green`:

```json
GET /_cluster/health?wait_for_status=green&timeout=30s
```
{% include copy-curl.html %}

Date math expressions, such as `now-1d/d`, use a different set of units. For more information, see [Date math]({{site.url}}{{site.baseurl}}/mappings/supported-field-types/date/#date-math).

## Byte size units

The following table lists all supported byte size units. Units are case insensitive. Byte size units are base 2, so `1kb` is equal to 1,024 bytes and `1mb` is equal to 1,048,576 bytes.

Units | Specify as
:--- | :---
Bytes | `b`
Kibibytes | `kb` or `k`
Mebibytes | `mb` or `m`
Gibibytes | `gb` or `g`
Tebibytes | `tb` or `t`
Pebibytes | `pb` or `p`

Byte size values must be whole numbers, so specify `1536mb` instead of `1.5gb`.

For example, the following request sets the translog flush threshold for the `products` index to 1 GB:

```json
PUT /products/_settings
{
  "index.translog.flush_threshold_size": "1gb"
}
```
{% include copy-curl.html %}

## Distance units

The following table lists all supported distance units.

Units | Specify as
:--- | :---
Miles | `mi` or `miles`
Yards | `yd` or `yards`
Feet | `ft` or `feet`
Inches | `in` or `inch`
Kilometers | `km` or `kilometers`
Meters | `m` or `meters`
Centimeters | `cm` or `centimeters`
Millimeters | `mm` or `millimeters`
Nautical miles | `NM`, `nmi`, or `nauticalmiles`

Distance units are case sensitive. If you specify a distance without a unit, OpenSearch uses meters. 

For example, the following request searches the `stores` index for documents in which the `location` field is within 12 kilometers of the specified point:

```json
GET /stores/_search
{
  "query": {
    "geo_distance": {
      "distance": "12km",
      "location": {
        "lat": 40.71,
        "lon": -74.0
      }
    }
  }
}
```
{% include copy-curl.html %}

## Quantities without units

For large values that don't have a unit, such as document counts, use the following suffixes. For example, `5k` is equal to 5,000.

Suffix | Multiplier
:--- | :---
`k` | Kilo (1,000)
`m` | Mega (1,000,000)
`g` | Giga (1,000,000,000)
`t` | Tera (1,000,000,000,000)
`p` | Peta (1,000,000,000,000,000)

## Related documentation

- [Common REST parameters]({{site.url}}{{site.baseurl}}/api-reference/common-parameters/)
- [Index name syntax]({{site.url}}{{site.baseurl}}/api-reference/index-name-syntax/)
- [Cron expressions]({{site.url}}{{site.baseurl}}/api-reference/cron-expressions/)
