---
layout: default
title: Index aliases
nav_order: 20
redirect_from:
  - /opensearch/index-alias/
---

# Index aliases

An alias is a virtual index name that points to one or more indexes. Query the alias and OpenSearch resolves it to the indexes behind it, so your clients can keep using one stable name while the indexes it covers change.

For example, if you store logs in monthly indexes and you usually query the last two months, create a `last_2_months` alias and update the indexes it points to each month. The queries in your application never change.

Aliases are also how you do the following:

- Switch from one index to another with no downtime, such as when you reindex into a new mapping and cut over once the copy is complete.
- Serve different views of the same data by attaching a filter to the alias.
- Keep environment-specific names, such as `production-data` and `staging-data`, independent of the indexes they resolve to.
- Route the requests that go through the alias to specific shards, so that a search reads fewer shards. For more information, see [Manage aliases]({{site.url}}{{site.baseurl}}/api-reference/alias/aliases-api/#example-basic-routing).
- Roll over time-series indexes behind a single write target. See [Rolling over an index]({{site.url}}{{site.baseurl}}/im-plugin/index-maintenance/#rolling-over-an-index).

Aliases have the following characteristics:

- Alias changes are atomic. An alias never points to an unintended set of indexes, even for a moment.
- A wildcard pattern is resolved when the alias is created. Indexes created later that match the pattern are not added automatically.
- To write to an alias that points to more than one index, designate one of them as the write index.
- The filter on a filtered alias applies to all search, count, and delete-by-query operations through that alias.

## Creating an alias

The examples in this section use two indexes, which you can create with the following requests:

```json
PUT /logs-2024-01
```
{% include copy-curl.html %}

```json
PUT /logs-2024-02
```
{% include copy-curl.html %}

The most basic alias points to a single index:

```json
POST /_aliases
{
  "actions": [
    {
      "add": {
        "index": "logs-2024-01",
        "alias": "current-logs"
      }
    }
  ]
}
```
{% include copy-curl.html %}

You can also attach aliases when you create the index:

```json
PUT /logs-2024-03
{
  "aliases": {
    "current-logs": {},
    "all-logs": {}
  }
}
```
{% include copy-curl.html %}

## Switching an alias to a different index

Combine `remove` and `add` in one request so that the alias moves between indexes in a single atomic step:

```json
POST /_aliases
{
  "actions": [
    {
      "remove": {
        "index": "logs-2024-01",
        "alias": "current-logs"
      }
    },
    {
      "add": {
        "index": "logs-2024-02",
        "alias": "current-logs"
      }
    }
  ]
}
```
{% include copy-curl.html %}

## Pointing an alias to multiple indexes

Use the `indices` field to cover several indexes with one alias:

```json
POST /_aliases
{
  "actions": [
    {
      "add": {
        "indices": ["logs-2024-01", "logs-2024-02"],
        "alias": "recent-logs"
      }
    }
  ]
}
```
{% include copy-curl.html %}

## Designating a write index

An alias that points to multiple indexes rejects indexing requests until one of those indexes is marked as the write index:

```json
POST /_aliases
{
  "actions": [
    {
      "add": {
        "index": "logs-2024-02",
        "alias": "active-logs",
        "is_write_index": true
      }
    },
    {
      "add": {
        "index": "logs-2024-01",
        "alias": "active-logs"
      }
    }
  ]
}
```
{% include copy-curl.html %}

## Filtering an alias

Attach a filter to an alias to expose a subset of an index under its own name. Create an index with a `level` field to filter on:

```json
PUT /application-logs
{
  "mappings": {
    "properties": {
      "level": {
        "type": "keyword"
      }
    }
  }
}
```
{% include copy-curl.html %}

The following alias returns only the documents in `application-logs` whose `level` field is `ERROR`:

```json
POST /_aliases
{
  "actions": [
    {
      "add": {
        "index": "application-logs",
        "alias": "error-logs",
        "filter": {
          "term": {
            "level": "ERROR"
          }
        }
      }
    }
  ]
}
```
{% include copy-curl.html %}

## Scoring through a filtered alias
**Introduced 3.11**
{: .label .label-purple }

By default, a search through a filtered alias returns only the documents that the filter admits, but it scores them with corpus statistics from the whole shard. These statistics include the documents that the filter excludes. For example, a term that occurs often in excluded documents has a higher document frequency, so it contributes less to the scores of the documents that the alias returns.

To choose which statistics a filtered alias uses, set `scoring_mode` on the alias. The filter applies in every mode. The following table lists the valid values.

Value | Description
:--- | :---
`unfiltered_stats` | Scores with statistics from the whole shard, including documents that the filter excludes. This is the default.
`no_stats` | Scores without corpus statistics. Every matching document receives the same constant score.
`filtered_stats` | Scores with BM25 statistics computed only over the documents that the filter admits, so documents that the filter excludes do not change the scores. Experimental. For more information, see [Filtered statistics](#filtered-statistics).

You can set `scoring_mode` wherever you define an alias: the Manage Aliases API, the Create or Update Alias API, create index requests, and index templates and component templates. The mode is retained when an index is rolled over or restored. An alias without a `filter` cannot set `scoring_mode`, and OpenSearch rejects an unknown value.

The following request creates an alias that returns only the `ERROR` documents of `application-logs` and scores them without corpus statistics:

```json
POST /_aliases
{
  "actions": [
    {
      "add": {
        "index": "application-logs",
        "alias": "error-logs-constant",
        "filter": {
          "term": {
            "level": "ERROR"
          }
        },
        "scoring_mode": "no_stats"
      }
    }
  ]
}
```
{% include copy-curl.html %}

When a search reaches one index through several aliases, the strictest mode applies: `filtered_stats` takes precedence over `no_stats`, and `no_stats` takes precedence over `unfiltered_stats`.

A cluster accepts `scoring_mode` only when all nodes run version 3.11 or later. During a rolling upgrade, send requests that set a scoring mode to an upgraded node. A node on an earlier version cannot join a cluster in which an alias or a template sets a scoring mode.

### Filtered statistics

This is an experimental feature and is not recommended for use in a production environment. For updates on the progress of the feature or if you want to leave feedback, see the associated [GitHub pull request](https://github.com/opensearch-project/OpenSearch/pull/23413).
{: .warning}

The `filtered_stats` mode requires the `opensearch.experimental.feature.visible_subset_statistics.enabled` feature flag, which is disabled by default. To enable it, add the following line to `opensearch.yml` on every node:

```yaml
opensearch.experimental.feature.visible_subset_statistics.enabled: true
```
{% include copy.html %}

For other ways to enable a feature flag, see [Experimental feature flags]({{site.url}}{{site.baseurl}}/install-and-configure/configuring-opensearch/experimental/).

When the feature flag is disabled, OpenSearch behaves as follows:

- A request that sets `filtered_stats` on an alias fails with an error that names the feature flag. This applies to the Manage Aliases API, create index requests, and templates.
- An alias that already uses `filtered_stats`, because it was created while the flag was enabled, scores as `no_stats`. Searches through the alias continue to work.

With `filtered_stats`, the statistics cover the documents that the alias filter admits. They apply under both `query_then_fetch` and `dfs_query_then_fetch`. Note the following behavior:

- Only fields that score with BM25 use the filtered statistics. A field that uses another similarity retains statistics from the whole shard. The filter still limits which documents the search returns.
- A plugin can also restrict the documents that a search reads, for example with a document-level rule. When a search through a `filtered_stats` alias carries such a restriction, the statistics cover only the documents that both the alias filter and the restriction admit. This also applies to a Point in Time created through the alias.
- Queries that combine statistics across terms before scoring, such as `multi_match` with `cross_fields` and `fuzzy` queries with the default rewrite, can still use statistics from the whole shard.
- The `_termvectors` API with `term_statistics` and the `significant_terms` aggregation report statistics from the whole shard because they do not use the scoring path. The term selection of `more_like_this` and the `cutoff_frequency` option also read statistics from the whole shard.
- A shard computes the filtered statistics for each request. The cost increases with the number of documents that the alias admits.

## Inspecting and querying aliases

The following table lists common alias requests.

| Task | Request |
| :--- | :--- |
| List all aliases | `GET /_cat/aliases?v` |
| Get one alias | `GET /_alias/current-logs` |
| Check whether an alias exists | `HEAD /_alias/current-logs` |
| Search through an alias | `GET /current-logs/_search` |

For all alias operations and their parameters, see [Alias APIs]({{site.url}}{{site.baseurl}}/api-reference/alias/).

## Index aliases in OpenSearch Dashboards

To navigate to the **Index Management** page, go to **Management > Index Management** on the top menu. Select **Aliases** to list the aliases in your cluster, with the write index and the indexes of each one.

The following image shows the **Aliases** page.

![Aliases page]({{site.url}}{{site.baseurl}}/images/admin-ui-index/aliases-list.png)

### Creating an alias

An alias covers at least one index, so create the indexes before the alias. To create an index, see [Creating an index]({{site.url}}{{site.baseurl}}/im-plugin/index-operations/#creating-an-index-1).

1. In **Index Management**, select **Aliases**, and then select **Create alias**.
1. Enter a name for the alias.
1. In **Indexes or index patterns**, select or enter the indexes and index patterns that the alias covers.
1. Select **Create alias**.

### Editing an alias

1. In **Index Management**, select **Aliases**.
1. Select the alias name in the **Alias name** column.
1. In **Indexes or index patterns**, add or remove indexes and index patterns. You cannot rename an existing alias.
1. Select **Save changes**.

### Deleting an alias

1. In **Index Management**, select **Aliases**.
1. Select the checkbox next to each alias that you want to delete.
1. Select **Actions**, and then select **Delete**.
1. Enter `delete` in the confirmation dialog, and then select **Delete**.

Deleting an alias does not delete the indexes behind it.

### Rolling over an alias

1. In **Index Management**, select **Aliases**.
1. Select **Actions**, and then select **Roll over**.
1. In **Configure source**, select the alias to roll over. Its current write index is displayed as **Assigned source index**.
1. In **Configure new rollover index**, enter a name for the new write index, then enter its definition, settings, and mappings. To reuse the configuration of the current write index, select **Import from old write index**.
1. Select **Roll over**.

The **Write index** column shows the new write index, and the **Index name** column lists all of the indexes in the alias.

Refresh, flush, clear cache, and force merge are also available from the **Aliases** page and apply to the open backing indexes of the selected aliases. For those procedures, see [Index maintenance in OpenSearch Dashboards]({{site.url}}{{site.baseurl}}/im-plugin/index-maintenance/#index-maintenance-in-opensearch-dashboards).

## Related documentation

- [Alias APIs]({{site.url}}{{site.baseurl}}/api-reference/alias/)
- [Data streams]({{site.url}}{{site.baseurl}}/im-plugin/data-streams/)
- [Index maintenance]({{site.url}}{{site.baseurl}}/im-plugin/index-maintenance/)
